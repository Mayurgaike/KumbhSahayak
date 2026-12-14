import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, LogIn, LogOut } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useT from '../../i18n/useT';
import Logo from '../brand/Logo';
import LanguageToggle from '../ui/LanguageToggle';
import { RangoliBorder } from '../landing/TempleMotifs';

export default function VisitorLayout() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const t = useT();

  const handleLogout = () => {
    logout();
    navigate('/login', { state: { fromLanding: true } });
  };

  const isVolunteer = user?.role === 'volunteer';
  const dashboardLink = isVolunteer ? '/volunteer' : '/visitor';

  return (
    <div className="theme-visitor min-h-screen bg-bg-base text-text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2.5 focus:rounded-md focus:bg-[#5C0F1B] focus:text-[#FFF7EA] focus:font-semibold focus:shadow-lg"
      >
        {t('a11y.skipToContent')}
      </a>
      {/* Sticky Top Navigation Bar with Gold Hairline & Rangoli Accent */}
      <header className="sticky top-0 z-30 bg-bg-panel/95 backdrop-blur border-b border-[#B8862E]/50">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <Logo
              variant="plain"
              size="sm"
              tone="dark"
              showSub={false}
              wordmarkClassName="text-brand-maroon font-bold"
              className="group-hover:opacity-85 transition-opacity"
            />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LanguageToggle theme="light" layoutSuffix="visitor-header" />

            <Link
              to="/"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-bg-base transition-colors text-xs font-medium text-text-muted hover:text-brand-maroon"
              title={t('header.home')}
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">{t('header.home')}</span>
            </Link>

            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardLink}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-bg-base transition-colors text-xs font-medium text-text-muted hover:text-brand-maroon"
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
                  className="p-2 rounded-lg hover:bg-red-50 text-text-muted hover:text-status-sos transition-colors"
                  title={t('header.logout')}
                  aria-label={t('header.logout')}
                >
                  <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                state={{ fromLanding: true }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-maroon text-white hover:opacity-90 transition-opacity"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('header.login')}</span>
              </Link>
            )}
          </div>
        </div>
        <RangoliBorder className="block w-full h-2 opacity-80" />
      </header>

      {/* Responsive Main Content */}
      <main id="main-content" tabIndex={-1} className="max-w-6xl mx-auto px-4 sm:px-6 py-6 focus:outline-none">
        <Outlet />
      </main>
    </div>
  );
}
