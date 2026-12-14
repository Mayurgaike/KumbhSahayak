import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, LogOut } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useT from '../../i18n/useT';
import Logo from '../brand/Logo';
import LanguageToggle from '../ui/LanguageToggle';
import { RangoliBorder } from '../landing/TempleMotifs';

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const t = useT();

  const handleLogout = () => {
    logout();
    navigate('/login', { state: { fromLanding: true } });
  };

  return (
    <div className="min-h-screen bg-bg-base text-text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2.5 focus:rounded-md focus:bg-[#E9AE45] focus:text-[#1A0A0D] focus:font-semibold focus:shadow-lg"
      >
        {t('a11y.skipToContent')}
      </a>
      {/* Sticky Top Navigation Bar with Gold Hairline & Rangoli Accent */}
      <header className="sticky top-0 z-30 bg-bg-panel/95 backdrop-blur border-b border-[#B8862E]/45">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <Logo
              variant="badge"
              size="sm"
              tone="gold"
              showSub={false}
              wordmarkClassName="text-accent-gold font-bold"
              className="group-hover:opacity-90 transition-opacity"
            />
            <span className="text-[10px] font-mono bg-accent-gold/20 text-accent-gold px-2 py-0.5 rounded uppercase tracking-widest hidden sm:inline">
              {t('header.commandCenter')}
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LanguageToggle theme="dark" layoutSuffix="admin-header" />

            <Link
              to="/"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-border-color/30 transition-colors text-xs font-medium text-text-muted hover:text-accent-gold"
              title={t('header.home')}
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">{t('header.home')}</span>
            </Link>

            <Link
              to="/admin"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-border-color/30 transition-colors text-xs font-medium text-text-muted hover:text-accent-gold"
              title={t('header.dashboard')}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden md:inline">{t('header.dashboard')}</span>
            </Link>

            <span className="text-xs text-text-muted font-mono hidden lg:block max-w-[120px] truncate">
              {user?.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-status-sos/20 text-text-muted hover:text-status-sos transition-colors"
              title={t('header.logout')}
              aria-label={t('header.logout')}
            >
              <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
        <RangoliBorder className="block w-full h-2 opacity-70" />
      </header>

      {/* Responsive Main Content */}
      <main id="main-content" tabIndex={-1} className="max-w-7xl mx-auto px-4 sm:px-6 py-6 focus:outline-none">
        <Outlet />
      </main>
    </div>
  );
}
