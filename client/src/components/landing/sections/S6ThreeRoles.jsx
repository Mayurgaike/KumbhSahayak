import React from 'react';
import { Link } from 'react-router-dom';
import { Check, LayoutDashboard, Shield, UserCheck, Users } from 'lucide-react';
import useAuthStore from '../../../store/useAuthStore';
import useT from '../../../i18n/useT';

function getDashboardPath(role) {
  if (role === 'volunteer') return '/volunteer';
  if (role === 'admin' || role === 'superadmin') return '/admin';
  return '/visitor';
}

export default function S6ThreeRoles() {
  const { isAuthenticated, user } = useAuthStore();
  const t = useT();
  const dashboardPath = getDashboardPath(user?.role);

  const roles = [
    {
      icon: Users,
      title: t('s6.r1Title'),
      bullets: [t('s6.r1B1'), t('s6.r1B2'), t('s6.r1B3')],
      loginTo: '/login',
      registerTo: '/register',
    },
    {
      icon: UserCheck,
      title: t('s6.r2Title'),
      bullets: [t('s6.r2B1'), t('s6.r2B2'), t('s6.r2B3')],
      loginTo: '/login',
      registerTo: null,
    },
    {
      icon: Shield,
      title: t('s6.r3Title'),
      bullets: [t('s6.r3B1'), t('s6.r3B2'), t('s6.r3B3')],
      loginTo: '/admin/login',
      registerTo: null,
    },
  ];

  return (
    <section className="bg-[#1A0A0D] text-[#FFF7EA] py-16 sm:py-24 px-4 sm:px-6 border-t border-[#B8862E]/25 overflow-x-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9AE45]">
            {t('s6.eyebrow')}
          </p>
          <h2 className="font-temple-display text-3xl sm:text-4xl text-[#FFF7EA] mt-1.5">
            {t('s6.title')}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#F3E6CC]/80 leading-relaxed">
            {t('s6.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.map(({ icon: Icon, title, bullets, loginTo, registerTo }) => (
            <article
              key={title}
              className="rounded-t-[96px] rounded-b-2xl border-2 border-[#B8862E]/55 bg-gradient-to-b from-[#5C0F1B]/65 to-[#14070A] px-6 pt-12 pb-7 flex flex-col justify-between shadow-xl"
            >
              <div>
                <div className="mx-auto w-14 h-14 rounded-full bg-[#FFF7EA] border-2 border-[#E9AE45] flex items-center justify-center shadow mb-4">
                  <Icon className="w-6 h-6 text-[#1B3B3A]" />
                </div>

                <h3 className="font-temple-display text-2xl text-center text-[#F7DF94]">
                  {title}
                </h3>

                <ul className="mt-5 space-y-3 text-sm text-[#F3E6CC]/90">
                  {bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#E9AE45] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-4 border-t border-[#B8862E]/30 flex flex-wrap gap-2.5 justify-center">
                {isAuthenticated ? (
                  <Link
                    to={dashboardPath}
                    className="temple-btn-shimmer w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-[#E9AE45] text-[#1A0A0D] hover:bg-[#f2bd5c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF7EA]"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    {t('nav.openDashboard')}
                  </Link>
                ) : (
                  <>
                    <Link
                      to={loginTo}
                      state={{ fromLanding: true }}
                      className="temple-btn-shimmer flex-1 min-w-[110px] inline-flex items-center justify-center px-4 py-2.5 rounded-md text-sm font-semibold bg-[#E9AE45] text-[#1A0A0D] hover:bg-[#f2bd5c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF7EA]"
                    >
                      {t('s6.loginCta')}
                    </Link>
                    {registerTo && (
                      <Link
                        to={registerTo}
                        state={{ fromLanding: true }}
                        className="flex-1 min-w-[110px] inline-flex items-center justify-center px-4 py-2.5 rounded-md text-sm font-semibold border border-[#E9AE45]/55 text-[#FFF7EA] hover:bg-[#9E1B2E]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9AE45]"
                      >
                        {t('s6.registerCta')}
                      </Link>
                    )}
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
