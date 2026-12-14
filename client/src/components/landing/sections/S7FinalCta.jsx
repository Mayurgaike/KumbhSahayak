import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, LogIn, Radio, UserPlus } from 'lucide-react';
import useAuthStore from '../../../store/useAuthStore';
import useT from '../../../i18n/useT';

function getDashboardPath(role) {
  if (role === 'volunteer') return '/volunteer';
  if (role === 'admin' || role === 'superadmin') return '/admin';
  return '/visitor';
}

export default function S7FinalCta() {
  const { isAuthenticated, user } = useAuthStore();
  const t = useT();
  const dashboardPath = getDashboardPath(user?.role);

  return (
    <section
      className="relative py-16 sm:py-24 px-4 sm:px-6 text-center overflow-x-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, rgba(158, 27, 46, 0.55) 0%, rgba(92, 15, 27, 0.85) 45%, #1A0A0D 90%)',
      }}
    >
      <div className="max-w-3xl mx-auto">
        <p className="font-temple-display temple-gold-foil text-3xl sm:text-5xl">
          {t('s7.greeting')}
        </p>

        <h2 className="font-temple-display text-2xl sm:text-4xl text-[#FFF7EA] mt-3">
          {t('s7.title')}
        </h2>

        <p className="mt-3 text-sm sm:text-base text-[#F3E6CC]/85 max-w-xl mx-auto leading-relaxed">
          {t('s7.subtitle')}
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          {isAuthenticated ? (
            <Link
              to={dashboardPath}
              className="temple-btn-shimmer inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md text-base font-semibold bg-[#E9AE45] text-[#1A0A0D] hover:bg-[#f2bd5c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF7EA]"
            >
              <LayoutDashboard className="w-5 h-5" />
              {t('nav.openDashboard')}
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                state={{ fromLanding: true }}
                className="temple-btn-shimmer inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md text-base font-semibold bg-[#E9AE45] text-[#1A0A0D] hover:bg-[#f2bd5c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF7EA]"
              >
                <LogIn className="w-5 h-5" />
                {t('s6.loginCta')}
              </Link>
              <Link
                to="/register"
                state={{ fromLanding: true }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md text-base font-semibold bg-[#9E1B2E] text-[#FFF7EA] border border-[#E9AE45]/50 hover:bg-[#b52238] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9AE45]"
              >
                <UserPlus className="w-5 h-5 text-[#E9AE45]" />
                {t('s6.registerCta')}
              </Link>
            </>
          )}

          <Link
            to="/public/status"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md text-base font-semibold border border-[#E9AE45]/50 bg-[#1A0A0D]/70 text-[#FFF7EA] hover:bg-[#1A0A0D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9AE45]"
          >
            <Radio className="w-4 h-4 text-[#E9AE45]" />
            {t('s7.liveBtn')}
          </Link>
        </div>
      </div>
    </section>
  );
}
