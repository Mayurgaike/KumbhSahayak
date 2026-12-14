import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { LayoutDashboard, LogIn, LogOut, Menu, ShieldAlert, X } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useLangStore from '../../store/useLangStore';
import useT from '../../i18n/useT';
import useReducedMotion from '../../hooks/useReducedMotion';
import slides from '../../assets/kumbh';
import Logo from '../brand/Logo';
import LanguageToggle from '../ui/LanguageToggle';
import { RangoliBorder } from '../landing/TempleMotifs';

function getDashboardPath(role) {
  if (role === 'volunteer') return '/volunteer';
  if (role === 'admin' || role === 'superadmin') return '/admin';
  return '/visitor';
}

export default function PublicLayout() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const lang = useLangStore((state) => state.lang);
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const t = useT();
  const creditedSlides = slides.filter((s) => s.credit && s.credit.trim().length > 0);

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: t('nav.explore'), to: '/#explore', hash: '#explore' },
    { label: t('nav.services'), to: '/#services', hash: '#services' },
    { label: t('nav.safety'), to: '/#safety', hash: '#safety' },
    { label: t('nav.liveStatus'), to: '/public/status', hash: null },
  ];

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const dashboardPath = getDashboardPath(user?.role);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const handleAnchorClick = (e, item) => {
    if (!item.hash) return;
    if (location.pathname === '/') {
      const target = document.querySelector(item.hash);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
        setMobileOpen(false);
      }
    }
  };

  return (
    <div className="theme-temple min-h-screen flex flex-col bg-[#1A0A0D] text-[#F3E6CC]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2.5 focus:rounded-md focus:bg-[#E9AE45] focus:text-[#1A0A0D] focus:font-semibold focus:shadow-lg"
      >
        {t('a11y.skipToContent')}
      </a>

      {/* Sticky Temple Navbar */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'bg-[#5C0F1B]/95 backdrop-blur-md shadow-[0_6px_24px_rgba(26,10,13,0.5)]'
            : 'bg-gradient-to-b from-[#1A0A0D]/80 via-[#1A0A0D]/40 to-transparent'
        }`}
      >
        <nav
          aria-label={t('nav.primaryAria')}
          className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3"
        >
          {/* Wordmark */}
          <Link to="/" className="group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] rounded-md">
            <Logo
              variant="badge"
              size="sm"
              tone="light"
              className="transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-7 text-sm font-semibold tracking-wide">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => handleAnchorClick(e, item)}
                className="text-[#F3E6CC]/90 hover:text-[#E8A317] transition-colors relative py-1"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Desktop Language Switch & Auth Actions */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <LanguageToggle layoutSuffix="desktop" />

            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold bg-[#E8A317] text-[#1A0A0D] hover:bg-[#f2b334] transition-colors shadow-sm"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  {t('nav.openDashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold border border-[#E8A317]/40 text-[#F3E6CC] hover:bg-[#9E1B2E]/50 hover:border-[#E8A317] transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <Link
                to="/login"
                state={{ fromLanding: true }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold bg-[#E8A317] text-[#1A0A0D] hover:bg-[#f2b334] transition-colors shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                {t('nav.login')}
              </Link>
            )}
          </div>

          {/* Mobile Controls: compact language pill + hamburger */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <LanguageToggle layoutSuffix="mobile-bar" />
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t('nav.menuOpen')}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] p-2 rounded-md border border-[#E8A317]/35 text-[#F3E6CC] hover:text-[#E8A317] hover:border-[#E8A317] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </nav>

        {/* Bottom rangoli border appears once scrolled */}
        {scrolled && (
          <div className="w-full overflow-hidden">
            <RangoliBorder className="block w-full h-3" />
          </div>
        )}
      </header>

      {/* Mobile Full-Height Temple Door / Scroll Side Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#1A0A0D]/80 backdrop-blur-sm"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={t('nav.mobileMenuAria')}
              initial={prefersReducedMotion ? { x: 0 } : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { x: 0 } : { x: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 320, damping: 32 }
              }
              className="fixed inset-y-0 right-0 w-[86%] max-w-sm flex flex-col justify-between bg-[#5C0F1B] text-[#F3E6CC] border-l-2 border-[#B8862E] shadow-2xl overflow-y-auto"
            >
              <div>
                <div className="px-5 py-4 flex items-center justify-between bg-[#1A0A0D]/60 border-b border-[#B8862E]/40">
                  <Logo variant="badge" size="sm" tone="light" />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label={t('nav.menuClose')}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-md text-[#F3E6CC]/85 hover:text-[#E8A317] hover:bg-[#1A0A0D]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <RangoliBorder className="block w-full h-3" />

                {/* Language toggle inside mobile temple scroll */}
                <div className="px-4 pt-4 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F3E6CC]/75">
                    {t('nav.langSwitchLabel')}
                  </span>
                  <LanguageToggle layoutSuffix="mobile-sheet" />
                </div>

                {/* Scroll parchment navigation panel */}
                <div className="m-4 p-4 rounded-lg temple-parchment border-2 border-[#B8862E]/70 shadow-inner space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C0F1B]/70 px-2 pb-1">
                    {t('nav.pilgrimGuide')}
                  </p>
                  {navLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={(e) => {
                        handleAnchorClick(e, item);
                        setMobileOpen(false);
                      }}
                      className="flex items-center justify-between px-3 py-2.5 rounded-md text-base font-semibold text-[#2A1810] hover:bg-[#5C0F1B]/10 hover:text-[#5C0F1B] transition-colors border-b border-[#B8862E]/25 last:border-b-0"
                    >
                      <span>{item.label}</span>
                      <span className="text-[#9E1B2E] text-sm" aria-hidden="true">
                        ›
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Drawer Bottom Auth Actions */}
              <div className="p-5 bg-[#1A0A0D]/70 border-t border-[#B8862E]/40 space-y-3">
                {isAuthenticated ? (
                  <>
                    <div className="text-xs text-[#F3E6CC]/75 font-mono">
                      {t('nav.signedInAs')}{' '}
                      <span className="text-[#E8A317]">{user?.name || user?.role}</span>
                    </div>
                    <Link
                      to={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[#E8A317] text-[#1A0A0D] hover:bg-[#f2b334] transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      {t('nav.openDashboard')}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold border border-[#E8A317]/40 text-[#F3E6CC] hover:bg-[#9E1B2E]/50 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('nav.logout')}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      state={{ fromLanding: true }}
                      onClick={() => setMobileOpen(false)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[#E8A317] text-[#1A0A0D] hover:bg-[#f2b334] transition-colors"
                    >
                      <LogIn className="w-4 h-4" />
                      {t('nav.login')}
                    </Link>
                    <Link
                      to="/login"
                      state={{ fromLanding: true }}
                      onClick={() => setMobileOpen(false)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-semibold border border-[#9E1B2E] bg-[#9E1B2E]/30 text-[#F3E6CC] hover:bg-[#9E1B2E]/60 transition-colors"
                    >
                      <ShieldAlert className="w-4 h-4 text-[#E8A317]" />
                      {t('nav.emergencyAccess')}
                    </Link>
                  </>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Page Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      {/* Temple Footer */}
      <footer className="bg-[#1A0A0D] text-[#F3E6CC] border-t border-[#B8862E]/35">
        <RangoliBorder className="block w-full h-3" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            {/* Brand & Tagline */}
            <div className="space-y-2.5">
              <Logo variant="badge" size="md" tone="light" />
              <p className="font-temple-accent text-sm text-[#E8A317] tracking-wide">
                {t('footer.tagline')}
              </p>
              <p className="text-xs text-[#F3E6CC]/70">{t('footer.desc')}</p>
            </div>

            {/* Quick Links */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-widest text-[#E8A317] font-semibold">
                  {t('footer.navigate')}
                </p>
                <ul className="space-y-1.5 text-[#F3E6CC]/80">
                  <li>
                    <Link to="/#explore" className="hover:text-[#E8A317] transition-colors">
                      {t('nav.explore')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/#services" className="hover:text-[#E8A317] transition-colors">
                      {t('nav.services')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/#safety" className="hover:text-[#E8A317] transition-colors">
                      {t('nav.safety')}
                    </Link>
                  </li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-widest text-[#E8A317] font-semibold">
                  {t('footer.portals')}
                </p>
                <ul className="space-y-1.5 text-[#F3E6CC]/80">
                  <li>
                    <Link to="/public/status" className="hover:text-[#E8A317] transition-colors">
                      {t('footer.liveGhatStatus')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={isAuthenticated ? dashboardPath : '/login'}
                      state={isAuthenticated ? undefined : { fromLanding: true }}
                      className="hover:text-[#E8A317] transition-colors"
                    >
                      {isAuthenticated ? t('nav.openDashboard') : t('footer.pilgrimLogin')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      state={{ fromLanding: true }}
                      className="hover:text-[#E8A317] transition-colors"
                    >
                      {t('footer.visitorRegister')}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Simhastha & Project Credits */}
            <div className="md:text-right space-y-2">
              <p className="text-xs uppercase tracking-widest text-[#E8A317] font-semibold">
                {t('footer.event')}
              </p>
              <p className="text-xs text-[#F3E6CC]/85 leading-relaxed">
                {t('footer.corridor')}
              </p>
              <p className="text-xs font-semibold text-[#E8A317]/95 pt-1">
                {t('footer.projectTitle')}
              </p>
              <p className="text-xs text-[#F3E6CC]/80 leading-relaxed">
                {t('footer.credit')}
              </p>
            </div>
          </div>

          {creditedSlides.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[#B8862E]/20 text-xs text-[#F3E6CC]/80">
              <span className="font-semibold text-[#E8A317] mr-2">
                {t('footer.imageCreditsLabel')}
              </span>
              {creditedSlides.map((s, idx) => (
                <span key={s.id}>
                  {idx > 0 ? ' · ' : ''}
                  {s.title[lang]} ({s.credit})
                </span>
              ))}
            </div>
          )}

          <div className="mt-8 pt-4 border-t border-[#B8862E]/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#F3E6CC]/80">
            <span>{t('footer.copyright')}</span>
            <span lang="mr" className="font-temple-accent text-[#E8A317]">
              {t('footer.blessing')}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
