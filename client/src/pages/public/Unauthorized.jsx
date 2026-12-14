import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LayoutDashboard, ShieldOff } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useT from '../../i18n/useT';
import { KalashIcon, RangoliBorder } from '../../components/landing/TempleMotifs';

function getDashboardPath(role) {
  if (role === 'volunteer') return '/volunteer';
  if (role === 'admin' || role === 'superadmin') return '/admin';
  return '/visitor';
}

export default function Unauthorized() {
  const { isAuthenticated, user } = useAuthStore();
  const t = useT();
  const dashboardPath = getDashboardPath(user?.role);

  return (
    <div className="theme-temple min-h-screen flex flex-col bg-[#1A0A0D] text-[#F3E6CC]">
      <RangoliBorder className="block w-full h-3" />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-xl temple-parchment border-2 border-[#B8862E] p-7 sm:p-8 text-center shadow-2xl">
          <div className="mx-auto w-14 h-14 rounded-full bg-[#5C0F1B] flex items-center justify-center border border-[#E8A317]/60 mb-4">
            <ShieldOff className="w-7 h-7 text-[#E8A317]" />
          </div>

          <div className="flex items-center justify-center gap-2 mb-1">
            <KalashIcon className="w-5 h-5" strokeColor="#5C0F1B" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9E1B2E]">
              {t('unauth.badge')}
            </span>
          </div>

          <h1 className="font-temple-display text-3xl text-[#5C0F1B] mt-1">
            {t('unauth.title')}
          </h1>

          <p className="mt-3 text-sm text-[#2A1810]/85 leading-relaxed">
            {isAuthenticated ? t('unauth.roleDesc') : t('unauth.desc')}
          </p>

          {isAuthenticated && user?.role && (
            <p className="mt-2 inline-block px-3 py-1 rounded-full bg-[#5C0F1B]/10 border border-[#B8862E]/40 text-xs font-semibold text-[#5C0F1B]">
              {t('unauth.currentRole')}: <span className="font-mono">{user.role}</span>
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[#5C0F1B] text-[#F3E6CC] hover:bg-[#741323] transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-[#E8A317]" />
                {t('nav.openDashboard')}
              </Link>
            ) : (
              <Link
                to="/login"
                state={{ fromLanding: true }}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-md text-sm font-semibold bg-[#5C0F1B] text-[#F3E6CC] hover:bg-[#741323] transition-colors"
              >
                {t('unauth.signin')}
              </Link>
            )}

            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold border border-[#5C0F1B]/35 text-[#5C0F1B] hover:bg-[#5C0F1B]/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('unauth.home')}
            </Link>
          </div>
        </div>
      </main>

      <RangoliBorder className="block w-full h-3" />
    </div>
  );
}
