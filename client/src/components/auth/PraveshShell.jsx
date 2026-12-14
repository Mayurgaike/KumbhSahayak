import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Shield } from 'lucide-react';
import useT from '../../i18n/useT';
import useReducedMotion from '../../hooks/useReducedMotion';
import Logo from '../brand/Logo';
import LanguageToggle from '../ui/LanguageToggle';
import { RangoliBorder } from '../landing/TempleMotifs';

/**
 * Shared "Pravesh" (sacred entry) split layout for Login & Register:
 * - Desktop: left tall arch "temple door" panel + right parchment (or dark admin command) form card
 * - Mobile: compact arch banner on top, form card below
 * - 0.7s non-blocking carved door-opening transition when arriving from landing
 */
export default function PraveshShell({ isAdmin = false, title, children }) {
  const t = useT();
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();

  const [showDoor, setShowDoor] = useState(
    () => Boolean(location.state?.fromLanding) && !prefersReducedMotion
  );

  // Clear fromLanding state after entry so page reload never replays the door animation
  useEffect(() => {
    if (!location.state?.fromLanding) return undefined;
    const clearTimer = window.setTimeout(() => {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }, 80);
    return () => window.clearTimeout(clearTimer);
  }, [location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    if (!showDoor) return undefined;
    const doneTimer = window.setTimeout(() => setShowDoor(false), 750);
    return () => window.clearTimeout(doneTimer);
  }, [showDoor]);

  return (
    <div
      className={`theme-temple min-h-screen flex flex-col lg:grid lg:grid-cols-12 relative overflow-x-hidden ${
        isAdmin ? 'bg-[#120608] text-[#FFF7EA]' : 'bg-[#F8F3EB] text-[#2A1810]'
      }`}
    >
      {/* Non-blocking 0.7s carved temple door-opening transition */}
      {showDoor && !prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex overflow-hidden"
        >
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: '-102%' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="w-1/2 h-full bg-[#5C0F1B] border-r-2 border-[#E9AE45] shadow-2xl flex items-center justify-end pr-4"
            style={{
              backgroundImage:
                'radial-gradient(circle at 80% 50%, rgba(233,174,69,0.16), rgba(26,10,13,0.92))',
            }}
          >
            <div className="w-2.5 h-24 rounded-full bg-[#E9AE45]/75 border border-[#FFF7EA]/50" />
          </motion.div>

          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: '102%' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="w-1/2 h-full bg-[#5C0F1B] border-l-2 border-[#E9AE45] shadow-2xl flex items-center justify-start pl-4"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 50%, rgba(233,174,69,0.16), rgba(26,10,13,0.92))',
            }}
          >
            <div className="w-2.5 h-24 rounded-full bg-[#E9AE45]/75 border border-[#FFF7EA]/50" />
          </motion.div>
        </div>
      )}

      {/* Left (Desktop) / Top (Mobile): Tall Arch Temple Door Panel */}
      <aside
        className={`lg:col-span-5 relative flex flex-col justify-between p-5 sm:p-8 lg:p-10 overflow-hidden ${
          isAdmin ? 'bg-[#0F0507]' : 'bg-[#1A0A0D]'
        } text-[#FFF7EA]`}
        style={{
          backgroundImage: isAdmin
            ? 'radial-gradient(circle at 50% 25%, rgba(27, 59, 58, 0.35) 0%, rgba(92, 15, 27, 0.4) 38%, rgba(15, 5, 7, 0.99) 80%)'
            : 'radial-gradient(circle at 50% 26%, rgba(233, 174, 69, 0.2) 0%, rgba(92, 15, 27, 0.78) 42%, rgba(26, 10, 13, 0.99) 82%)',
        }}
      >
        <div className="relative z-10 flex items-center justify-between lg:justify-start">
          <Link
            to="/"
            className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] rounded-md"
          >
            <Logo variant="badge" size="sm" tone="light" />
          </Link>

          <div className="lg:hidden">
            <LanguageToggle theme="dark" layoutSuffix="pravesh-mobile" />
          </div>
        </div>

        {/* Carved Tall Arch Door Frame */}
        <div className="relative z-10 my-5 lg:my-auto py-6 px-5 sm:px-7 rounded-t-[130px] rounded-b-2xl border-2 border-[#B8862E]/70 bg-[#14070A]/65 text-center shadow-[inset_0_0_32px_rgba(233,174,69,0.12)]">
          {/* Slow Diya Flame + Wave Motion */}
          <div className="mx-auto w-14 h-14 rounded-full bg-[#5C0F1B]/75 border border-[#E9AE45]/50 flex items-center justify-center mb-4">
            {isAdmin ? (
              <Shield className="w-6 h-6 text-[#E9AE45]" />
            ) : (
              <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none" aria-hidden="true">
                <g className={prefersReducedMotion ? '' : 'temple-diya-flicker'}>
                  <path
                    d="M18 4C18 4 23 10.5 23 14C23 16.8 20.8 19 18 19C15.2 19 13 16.8 13 14C13 10.5 18 4 18 4Z"
                    fill="#E9AE45"
                  />
                  <path
                    d="M18 8.5C18 8.5 20.5 12 20.5 14.3C20.5 15.8 19.4 17 18 17C16.6 17 15.5 15.8 15.5 14.3C15.5 12 18 8.5 18 8.5Z"
                    fill="#FFF7EA"
                  />
                </g>
                <path
                  d="M6 21.5H30C28.4 26.8 24 29.5 18 29.5C12 29.5 7.6 26.8 6 21.5Z"
                  fill="#B8862E"
                />
              </svg>
            )}
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9AE45]">
            {isAdmin ? t('auth.adminDoorEyebrow') : t('auth.doorEyebrow')}
          </p>

          <h2 className="font-temple-display text-2xl sm:text-3xl text-[#FFF7EA] mt-2">
            {isAdmin ? t('auth.adminDoorWelcome') : t('auth.doorWelcome')}
          </h2>

          <p className="mt-2.5 text-xs sm:text-sm text-[#F3E6CC]/85 max-w-xs mx-auto leading-relaxed">
            {isAdmin ? t('auth.adminDoorSub') : t('auth.doorSub')}
          </p>

          {/* Slow looping Godavari wave lines inside the door */}
          <div className="mt-5 overflow-hidden" aria-hidden="true">
            <svg
              viewBox="0 0 260 28"
              fill="none"
              className={`w-48 mx-auto h-6 ${prefersReducedMotion ? '' : 'temple-wave-flow'}`}
            >
              <path
                d="M6 10 Q36 2 66 10 T126 10 T186 10 T246 10"
                stroke="#C65F23"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeOpacity="0.8"
              />
              <path
                d="M22 20 Q48 12 74 20 T126 20 T178 20 T230 20"
                stroke="#E9AE45"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.65"
              />
            </svg>
          </div>
        </div>

        <p className="relative z-10 hidden lg:block text-xs text-[#F3E6CC]/65 text-center">
          {t('footer.tagline')}
        </p>
      </aside>

      {/* Right (Desktop) / Bottom (Mobile): Form Area */}
      <main className="lg:col-span-7 flex flex-col justify-between px-4 sm:px-8 py-6 sm:py-8">
        {/* Top bar: Back to home + Desktop LanguageToggle */}
        <div className="flex items-center justify-between gap-3 max-w-lg w-full mx-auto">
          <Link
            to="/"
            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] rounded px-1.5 py-1 ${
              isAdmin
                ? 'text-[#F3E6CC]/85 hover:text-[#E9AE45]'
                : 'text-[#5C0F1B] hover:text-[#9E1B2E]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('auth.backToHome')}</span>
          </Link>

          <div className="hidden lg:block">
            <LanguageToggle
              theme={isAdmin ? 'dark' : 'light'}
              layoutSuffix="pravesh-desktop"
            />
          </div>
        </div>

        {/* Gold Double-Bordered Form Card */}
        <div className="my-auto py-6 w-full max-w-md mx-auto">
          <div
            className={`rounded-2xl border-2 p-6 sm:p-8 shadow-xl ${
              isAdmin
                ? 'bg-[#1D0C10] border-[#B8862E]/80 ring-1 ring-[#E9AE45]/30 ring-offset-4 ring-offset-[#120608] text-[#FFF7EA]'
                : 'temple-parchment border-[#B8862E] ring-1 ring-[#B8862E]/45 ring-offset-4 ring-offset-[#F8F3EB] text-[#2A1810]'
            }`}
          >
            <h1
              className={`font-temple-display text-2xl sm:text-3xl text-center ${
                isAdmin ? 'text-[#E9AE45]' : 'text-[#5C0F1B]'
              }`}
            >
              {title}
            </h1>

            <div className="my-4">
              <RangoliBorder className="block w-full h-3" />
            </div>

            {children}
          </div>
        </div>

        <div className="h-4" aria-hidden="true" />
      </main>
    </div>
  );
}
