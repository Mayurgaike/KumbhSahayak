import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Outlet, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import useNotificationStore from '../../store/useNotificationStore';
import { BackButton } from '../common/PageHeader';
import LanguageToggle from '../common/LanguageToggle';
import { useTranslation } from '../../i18n/openSourceTranslator';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  Camera,
  ScanLine,
  ListTodo,
  MessageSquare,
  Map,
  AlertTriangle,
  Activity,
  FileText,
  Sliders,
  LogOut,
  Menu,
  X,
  Home,
  UserCog,
  Search,
  Pin,
  PinOff,
  ChevronRight,
  ClipboardList,
  Siren,
  Bell,
  UserCircle,
  CheckCheck,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Settings,
  Compass,
  Hotel,
  Landmark,
  CalendarDays,
  Bus,
  HeartHandshake,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export function getRoleHomePath(role) {
  if (role === 'superadmin') return '/superadmin';
  if (role === 'admin') return '/admin';
  if (role === 'volunteer') return '/volunteer';
  return '/visitor';
}

function getNavigationConfig(role) {
  if (role === 'superadmin') {
    return [
      { id: 'dashboard', label: 'Dashboard', to: '/superadmin', icon: LayoutDashboard, exact: true },
      {
        id: 'hierarchy',
        label: 'Admin & Team Access',
        icon: UserCog,
        children: [
          { label: 'All Admins & Work', to: '/superadmin/admins', icon: ShieldCheck },
          { label: 'Create Zone Admin', to: '/superadmin/provision-admin', icon: UserPlus },
          { label: 'All Volunteers', to: '/superadmin/volunteers', icon: Users },
          { label: 'Provision Volunteer', to: '/admin/provision-volunteer', icon: UserPlus },
          { label: 'Assign Tasks', to: '/superadmin/tasks', icon: ClipboardList },
        ],
      },
      {
        id: 'lost-found',
        label: 'Lost & Found',
        icon: Search,
        children: [
          { label: 'All Lost Cases', to: '/admin/cases', icon: Search },
          { label: 'Report Found Person', to: '/volunteer/found-person', icon: Camera },
        ],
      },
      {
        id: 'safety',
        label: 'SOS & Crowd',
        icon: Map,
        children: [
          { label: 'Global SOS Dispatch', to: '/admin/sos', icon: AlertTriangle },
          { label: 'Alert Visitors (Siren)', to: '/superadmin/broadcast', icon: Siren },
          { label: 'Live Crowd Map', to: '/navigation', icon: Map },
          { label: 'Live Crowd Status', to: '/public/status', icon: Activity },
          { label: 'Visitor Guide CMS', to: '/superadmin/visitor-guide', icon: Compass },
        ],
      },
      {
        id: 'governance',
        label: 'System Settings',
        icon: Sliders,
        children: [
          { label: 'Audit Trail', to: '/superadmin/audit-logs', icon: FileText },
          { label: 'System Config', to: '/superadmin/config', icon: Sliders },
        ],
      },
      { id: 'profile', label: 'My Profile', to: '/profile', icon: UserCircle },
    ];
  }

  if (role === 'admin') {
    return [
      { id: 'dashboard', label: 'Dashboard', to: '/admin', icon: LayoutDashboard, exact: true },
      {
        id: 'team',
        label: 'Volunteer Oversight',
        icon: Users,
        children: [
          { label: 'Volunteers & Work', to: '/admin/volunteers', icon: Users },
          { label: 'Provision Volunteer', to: '/admin/provision-volunteer', icon: UserPlus },
          { label: 'Task Management', to: '/admin/tasks', icon: ClipboardList },
        ],
      },
      {
        id: 'lost-found',
        label: 'Lost & Found',
        icon: Search,
        children: [
          { label: 'Lost Person Cases', to: '/admin/cases', icon: Search },
          { label: 'Report Found Person', to: '/volunteer/found-person', icon: Camera },
        ],
      },
      {
        id: 'sos-alerts',
        label: 'SOS & Visitor Alerts',
        icon: ShieldAlert,
        children: [
          { label: 'SOS Dispatch', to: '/admin/sos', icon: ShieldAlert },
          { label: 'Alert Visitors (Siren)', to: '/admin/broadcast', icon: Siren },
        ],
      },
      {
        id: 'crowd',
        label: 'Ghats & Crowd',
        icon: Map,
        children: [
          { label: 'Live Crowd Map', to: '/navigation', icon: Map },
          { label: 'Live Crowd Status', to: '/public/status', icon: Activity },
          { label: 'Visitor Guide CMS', to: '/admin/visitor-guide', icon: Compass },
        ],
      },
      { id: 'chat', label: 'Zone Comms', to: '/admin/chat', icon: MessageSquare },
      { id: 'profile', label: 'My Profile', to: '/profile', icon: UserCircle },
    ];
  }

  if (role === 'volunteer') {
    return [
      { id: 'dashboard', label: 'Dashboard', to: '/volunteer', icon: LayoutDashboard, exact: true },
      {
        id: 'lost-found',
        label: 'Lost & Found',
        icon: Search,
        children: [
          { label: 'Report Found Person', to: '/volunteer/found-person', icon: Camera },
          { label: 'Active Cases Board', to: '/volunteer/cases', icon: Search },
        ],
      },
      {
        id: 'qr-bands',
        label: 'QR & Wristbands',
        icon: ScanLine,
        children: [
          { label: 'Issue Wristband', to: '/volunteer/issue-band/scan', icon: ScanLine },
          { label: 'Verify Lost QR', to: '/volunteer/scan', icon: ShieldCheck },
        ],
      },
      {
        id: 'ops',
        label: 'Field Operations',
        icon: ListTodo,
        children: [
          { label: 'My Active Tasks', to: '/volunteer/tasks', icon: ListTodo },
          { label: 'SOS Dispatch', to: '/volunteer/sos', icon: ShieldAlert },
          { label: 'Raise Emergency SOS', to: '/volunteer/sos/raise', icon: AlertTriangle },
          { label: 'Alert Visitors (Siren)', to: '/volunteer/broadcast', icon: Siren },
        ],
      },
      {
        id: 'crowd',
        label: 'Ghats & Crowd',
        icon: Map,
        children: [
          { label: 'Live Crowd Map', to: '/navigation', icon: Map },
          { label: 'Live Crowd Status', to: '/public/status', icon: Activity },
        ],
      },
      { id: 'chat', label: 'Zone Comms', to: '/volunteer/chat', icon: MessageSquare },
      { id: 'profile', label: 'My Profile', to: '/profile', icon: UserCircle },
    ];
  }

  // Visitor / Pilgrim
  return [
    { id: 'dashboard', label: 'Dashboard', to: '/visitor', icon: LayoutDashboard, exact: true },
    {
      id: 'family',
      label: 'Family & QR IDs',
      icon: Users,
      children: [
        { label: 'My Family Members', to: '/visitor', icon: Users, exact: true },
        { label: 'Add Family Member', to: '/visitor/add-member', icon: UserPlus },
      ],
    },
    {
      id: 'crowd',
      label: 'Ghats & Crowd',
      icon: Map,
      children: [
        { label: 'Live Crowd Map', to: '/navigation', icon: Map },
        { label: 'Live Crowd Status', to: '/public/status', icon: Activity },
      ],
    },
    {
      id: 'guide',
      label: 'Pilgrim Guide',
      icon: Compass,
      children: [
        { label: 'Hotels & Weather', to: '/visitor/guide', icon: Hotel, exact: true },
        { label: 'Temples & Route Map', to: '/visitor/guide/temples', icon: Landmark },
        { label: 'Kumbh Dates & Parvani', to: '/visitor/guide/dates', icon: CalendarDays },
        { label: 'Citilinc Bus Guide', to: '/visitor/guide/transport', icon: Bus },
        { label: 'Facilities & Helplines', to: '/visitor/guide/facilities', icon: HeartHandshake },
      ],
    },
    { id: 'sos', label: 'Emergency SOS', to: '/visitor/sos', icon: ShieldAlert },
    { id: 'profile', label: 'My Profile', to: '/profile', icon: UserCircle },
  ];
}

function getRoleBadgeLabel(role) {
  if (role === 'superadmin') return 'superadmin';
  if (role === 'admin') return 'zone admin';
  if (role === 'volunteer') return 'volunteer';
  return 'pilgrim';
}

function isRouteMatch(pathname, item) {
  if (!item?.to) return false;
  if (item.exact) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export default function SidebarLayout() {
  const { user, logout } = useAuthStore();
  const { notifications, unreadCount, markRead, markAllRead, clearAll } = useNotificationStore();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifContainerRef = useRef(null);
  const profileContainerRef = useRef(null);

  useEffect(() => {
    if (!notifOpen && !profileOpen) return undefined;
    const handleOutsideClick = (event) => {
      if (notifOpen && notifContainerRef.current && !notifContainerRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileOpen && profileContainerRef.current && !profileContainerRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen, profileOpen]);

  const navItems = useMemo(() => getNavigationConfig(user?.role), [user?.role]);

  // Match active primary group from current route (preferring direct match or child match)
  const routeActiveItem = useMemo(() => {
    // Prefer exact standalone match first (except when another group's non-exact child matches)
    const childGroup = navItems.find(
      (item) =>
        item.children &&
        item.children.some((c) => (c.exact ? location.pathname === c.to && !item.children[0]?.exact : isRouteMatch(location.pathname, c)))
    );
    if (childGroup) return childGroup;

    const directItem = navItems.find((item) => !item.children && isRouteMatch(location.pathname, item));
    if (directItem) return directItem;

    const anyChildGroup = navItems.find(
      (item) => item.children && item.children.some((c) => isRouteMatch(location.pathname, c))
    );
    return anyChildGroup || navItems[0];
  }, [navItems, location.pathname]);

  useEffect(() => {
    if (routeActiveItem) {
      setSelectedGroupId(routeActiveItem.id);
    }
  }, [routeActiveItem]);

  const activeGroup = useMemo(() => {
    return navItems.find((item) => item.id === selectedGroupId) || routeActiveItem;
  }, [navItems, selectedGroupId, routeActiveItem]);

  const subSidebarItems = activeGroup?.children || null;

  const handlePrimaryClick = (item) => {
    setSelectedGroupId(item.id);
    if (item.to) {
      navigate(item.to);
      setMobileOpen(false);
    } else if (item.children?.length > 0) {
      navigate(item.children[0].to);
      // On mobile keep drawer open so user sees sub-sidebar choices if they want, or navigate cleanly
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const homePath = getRoleHomePath(user?.role);

  const renderPrimarySidebar = (isMobile = false) => (
    <div
      className={cn(
        'flex flex-col h-full bg-bg-panel border-r border-border-color select-none transition-all duration-200',
        isMobile ? 'w-60' : pinned ? 'w-60' : 'w-[74px]'
      )}
    >
      {/* Top Brand + Pin Toggle */}
      <div className="px-3.5 py-3.5 border-b border-border-color flex items-center justify-between gap-2">
        <Link
          to={homePath}
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="w-9 h-9 rounded-lg bg-[#FAF5EB] p-1 border border-accent-gold/50 shrink-0 flex items-center justify-center shadow-xs">
            <img src="/logo.png" alt="KumbhSahayak" className="w-full h-full object-contain" />
          </div>
          {(isMobile || pinned) && (
            <div className="min-w-0">
              <p className="font-serif font-bold text-sm text-brand-maroon leading-tight truncate">
                KumbhSahayak
              </p>
              <p className="text-[10px] font-mono text-text-muted uppercase truncate">
                {getRoleBadgeLabel(user?.role)}
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-md text-text-muted hover:bg-bg-base"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setPinned((p) => !p)}
            title={pinned ? 'Collapse sidebar' : 'Pin sidebar'}
            className="p-1.5 rounded-md text-text-muted hover:text-brand-maroon hover:bg-bg-base shrink-0 cursor-pointer"
          >
            {pinned ? <Pin className="w-4 h-4" /> : <PinOff className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Primary Sidebar Links */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeGroup?.id === item.id;

          return (
            <button
              key={item.id}
              type="button"
              title={!pinned && !isMobile ? item.label : undefined}
              onClick={() => handlePrimaryClick(item)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer text-left',
                isActive
                  ? 'bg-brand-maroon/10 text-brand-maroon font-semibold border border-brand-maroon/20 shadow-xs'
                  : 'text-text-muted hover:bg-bg-base hover:text-brand-maroon'
              )}
            >
              <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-brand-maroon' : 'text-text-muted')} />
              {(isMobile || pinned) && (
                <>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.children && (
                    <ChevronRight className={cn('w-3.5 h-3.5 shrink-0 opacity-60', isActive && 'text-brand-maroon opacity-100')} />
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Log Out */}
      <div className="p-3 border-t border-border-color">
        <button
          type="button"
          onClick={handleLogout}
          title={!pinned && !isMobile ? 'Log Out' : undefined}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-text-muted hover:bg-red-50 hover:text-status-sos transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(isMobile || pinned) && <span>Log Out</span>}
        </button>
      </div>
    </div>
  );

  const renderSubSidebar = (isMobile = false) => {
    if (!subSidebarItems || subSidebarItems.length === 0) return null;

    return (
      <div
        className={cn(
          'flex flex-col h-full bg-[#F5EDE0]/70 border-r border-border-color select-none',
          isMobile ? 'w-56' : 'w-56 shrink-0'
        )}
      >
        <div className="px-4 py-4 border-b border-border-color/70">
          <p className="text-[10px] font-mono uppercase tracking-widest text-brand-saffron font-bold">
            Section Menu
          </p>
          <p className="font-serif font-bold text-sm text-brand-maroon mt-0.5 truncate">
            {activeGroup?.label}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          {subSidebarItems.map((child) => {
            const ChildIcon = child.icon;
            return (
              <NavLink
                key={child.to}
                to={child.to}
                end={child.exact}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-[13px] font-medium transition-all',
                    isActive
                      ? 'bg-brand-maroon text-white font-semibold shadow-sm'
                      : 'text-text-primary hover:bg-white/80 hover:text-brand-maroon'
                  )
                }
              >
                <ChildIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">{child.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-bg-base text-text-primary flex flex-col">
      <div className="flex flex-1 min-h-0">
        {/* Desktop Dual Sidebar (Primary + Sub-Sidebar) */}
        <aside className="hidden lg:flex sticky top-0 h-screen z-30 shrink-0">
          {renderPrimarySidebar(false)}
          {renderSubSidebar(false)}
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
            <aside className="relative flex h-full max-w-[92vw] shadow-2xl z-10 overflow-x-auto">
              {renderPrimarySidebar(true)}
              {renderSubSidebar(true)}
            </aside>
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Utility Header */}
          <header className="sticky top-0 z-20 bg-bg-panel/95 backdrop-blur border-b border-border-color">
            <div className="px-4 sm:px-6 h-13 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="lg:hidden p-2 rounded-lg border border-border-color text-brand-maroon hover:bg-amber-50"
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <BackButton className="h-8 px-2.5 text-xs" />
                <div className="hidden sm:flex items-center gap-2 pl-1 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-status-low animate-pulse shrink-0" />
                  <span className="text-xs font-semibold text-brand-maroon truncate">
                    नाशिक सिंहस्थ कुंभमेळा २०२७–२८
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <LanguageToggle className="hidden xs:inline-flex sm:inline-flex" />

                {/* User Name + Profile Quick-View Popover Box */}
                <div className="relative" ref={profileContainerRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setProfileOpen((prev) => !prev);
                    }}
                    title={t('myProfile')}
                    className={cn(
                      'inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1.5 rounded-lg text-brand-maroon hover:bg-amber-50/80 transition-colors max-w-[160px] sm:max-w-[210px] cursor-pointer',
                      profileOpen && 'bg-amber-50'
                    )}
                  >
                    <UserCircle className="w-4 h-4 shrink-0 text-brand-saffron" />
                    <span data-no-translate="true" className="truncate font-semibold text-text-primary">
                      {user?.name || t('myProfile')}
                    </span>
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#FFFDF9] border border-[#E6D9C5] rounded-2xl shadow-2xl z-50 overflow-hidden">
                      <div className="px-4 py-3.5 bg-brand-maroon text-white flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent-gold text-brand-kumkum font-serif font-bold text-base flex items-center justify-center shrink-0">
                          {(user?.name || 'U')
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((w) => w[0].toUpperCase())
                            .join('')}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p data-no-translate="true" className="text-sm font-bold text-white truncate">
                            {user?.name || 'User'}
                          </p>
                          <p className="text-[10px] font-mono uppercase tracking-wider text-accent-gold">
                            {getRoleBadgeLabel(user?.role)}
                          </p>
                        </div>
                      </div>

                      <div className="p-4 space-y-2.5 text-xs text-text-primary">
                        <div className="flex items-center justify-between py-1 border-b border-[#E6D9C5]/60">
                          <span className="text-text-muted flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-brand-saffron" /> {t('mobile')}
                          </span>
                          <span data-no-translate="true" className="font-mono font-medium">
                            {user?.phone || '—'}
                          </span>
                        </div>

                        {user?.email && (
                          <div className="flex items-center justify-between py-1 border-b border-[#E6D9C5]/60 gap-2">
                            <span className="text-text-muted flex items-center gap-1.5 shrink-0">
                              <Mail className="w-3.5 h-3.5 text-brand-saffron" /> {t('email')}
                            </span>
                            <span data-no-translate="true" className="truncate font-medium">
                              {user.email}
                            </span>
                          </div>
                        )}

                        {user?.zoneName && (
                          <div className="flex items-center justify-between py-1 border-b border-[#E6D9C5]/60 gap-2">
                            <span className="text-text-muted flex items-center gap-1.5 shrink-0">
                              <MapPin className="w-3.5 h-3.5 text-brand-saffron" /> {t('sector')}
                            </span>
                            <span className="truncate font-medium">{user.zoneName}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between py-1">
                          <span className="text-text-muted">{t('role')}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                            {t('active')}
                          </span>
                        </div>
                      </div>

                      <div className="px-4 py-3 bg-[#FAF5EB] border-t border-[#E6D9C5] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate('/profile');
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand-maroon hover:bg-brand-kumkum text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5 text-accent-gold" />
                          {t('viewEditProfile')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            handleLogout();
                          }}
                          title={t('logout')}
                          className="p-2 rounded-xl text-status-sos hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Borderless Notifications Bell Icon + Dropdown */}
                <div className="relative" ref={notifContainerRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setNotifOpen((prev) => !prev);
                    }}
                    aria-label={t('notifications')}
                    title={t('notifications')}
                    className={cn(
                      'relative inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer',
                      notifOpen
                        ? 'bg-brand-maroon/10 text-brand-maroon'
                        : 'text-brand-maroon hover:bg-amber-50'
                    )}
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-status-sos text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FFFDF9] border border-[#E6D9C5] rounded-2xl shadow-2xl z-50 overflow-hidden">
                      <div className="px-4 py-3 bg-brand-maroon text-white flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-accent-gold" />
                          <span className="text-sm font-serif font-bold text-white">
                            {t('notifications')}
                          </span>
                          {unreadCount > 0 && (
                            <span className="text-[10px] font-mono bg-white/15 text-white px-2 py-0.5 rounded-full">
                              {unreadCount} {t('unread')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {notifications.length > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={markAllRead}
                                title={t('markAllRead')}
                                className="p-1.5 rounded-lg hover:bg-white/15 text-white transition-colors cursor-pointer"
                              >
                                <CheckCheck className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={clearAll}
                                title={t('clearNotifications')}
                                className="p-1.5 rounded-lg hover:bg-white/15 text-white transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-[#E6D9C5]/70">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-xs text-text-muted leading-relaxed">
                            {t('noNotifications')}
                          </div>
                        ) : (
                          notifications.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                markRead(item.id);
                                setNotifOpen(false);
                                if (item.link) navigate(item.link);
                              }}
                              className={cn(
                                'w-full text-left px-4 py-3 hover:bg-amber-50/70 transition-colors flex items-start gap-2.5 cursor-pointer',
                                !item.read && 'bg-amber-50/40'
                              )}
                            >
                              <span
                                className={cn(
                                  'w-2 h-2 rounded-full mt-1.5 shrink-0',
                                  item.type === 'broadcast' || item.type === 'sos'
                                    ? 'bg-status-sos'
                                    : item.type === 'task'
                                      ? 'bg-brand-saffron'
                                      : 'bg-brand-maroon',
                                  item.read && 'opacity-30'
                                )}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-brand-maroon truncate">
                                    {item.title}
                                  </p>
                                  <span data-no-translate="true" className="text-[10px] font-mono text-text-muted shrink-0">
                                    {item.timestamp
                                      ? new Date(item.timestamp).toLocaleTimeString([], {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })
                                      : ''}
                                  </span>
                                </div>
                                <p className="text-xs text-text-muted line-clamp-2 mt-0.5">
                                  {item.message}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Borderless Home Icon Link */}
                <Link
                  to={homePath}
                  title={t('home')}
                  className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-brand-maroon hover:bg-amber-50/80 transition-colors"
                >
                  <Home className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('home')}</span>
                </Link>
              </div>
            </div>
          </header>

          {/* Child Pages Render Here */}
          <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>

          {/* Subtle Footer */}
          <footer className="px-6 py-3 border-t border-border-color bg-bg-panel/60 text-[11px] text-text-muted flex flex-col sm:flex-row justify-between items-center gap-2">
            <span>© 2027–28 KumbhSahayak • Nashik Simhastha Safety Platform</span>
            <span className="font-mono uppercase text-brand-maroon">
              {getRoleBadgeLabel(user?.role)} Portal
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
