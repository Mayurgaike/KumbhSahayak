import React, { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import useT from '../../i18n/useT';
import PraveshShell from '../../components/auth/PraveshShell';

function getDashboardPath(role) {
  if (role === 'visitor') return '/visitor';
  if (role === 'volunteer') return '/volunteer';
  return '/admin';
}

export default function Login({ isAdmin = false }) {
  const { isAuthenticated, user, login } = useAuthStore();
  const t = useT();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const phoneRef = useRef(null);
  const passwordRef = useRef(null);

  if (isAuthenticated) {
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);

    const nextFieldErrors = {};
    if (!phone.trim()) nextFieldErrors.phone = t('auth.errPhoneRequired');
    if (!password) nextFieldErrors.password = t('auth.errPasswordRequired');

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      if (nextFieldErrors.phone) {
        phoneRef.current?.focus();
      } else if (nextFieldErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await api.post('/api/auth/login', { phone, password });
      login(res.data.user, res.data.accessToken);
      navigate(getDashboardPath(res.data.user.role));
    } catch (err) {
      setError(err.response?.data?.error?.message || t('auth.errLoginFailed'));
      phoneRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = `block text-xs font-semibold tracking-wide uppercase ${
    isAdmin ? 'text-[#E9AE45]' : 'text-[#5C0F1B]'
  }`;
  const inputClass = `w-full h-11 rounded-md border px-3.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] ${
    isAdmin
      ? 'bg-[#120608] border-[#B8862E]/50 text-[#FFF7EA] placeholder:text-[#F3E6CC]/40'
      : 'bg-white/85 border-[#B8862E]/55 text-[#2A1810] placeholder:text-[#7A6A57]/60'
  }`;

  return (
    <PraveshShell
      isAdmin={isAdmin}
      title={isAdmin ? t('auth.systemLoginTitle') : t('auth.signInTitle')}
    >
      <form onSubmit={handleLogin} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="p-3 text-sm text-white bg-[#E11D48] rounded-md font-medium"
          >
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-phone" className={labelClass}>
            {t('auth.phoneLabel')}
          </label>
          <input
            id="login-phone"
            ref={phoneRef}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: null }));
            }}
            placeholder={t('auth.phonePlaceholder')}
            aria-invalid={Boolean(fieldErrors.phone)}
            className={`${inputClass} tabular-nums`}
            required
          />
          {fieldErrors.phone && (
            <p className="text-xs font-medium text-[#E11D48]">{fieldErrors.phone}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className={labelClass}>
            {t('auth.passwordLabel')}
          </label>
          <div className="relative">
            <input
              id="login-password"
              ref={passwordRef}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: null }));
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              className={`${inputClass} pr-10`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              className={`absolute right-0.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] ${
                isAdmin
                  ? 'text-[#F3E6CC]/70 hover:text-[#E9AE45]'
                  : 'text-[#5C0F1B]/70 hover:text-[#5C0F1B]'
              }`}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="text-xs font-medium text-[#E11D48]">{fieldErrors.password}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={`temple-btn-shimmer w-full h-11 mt-2 rounded-md inline-flex items-center justify-center gap-2 text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317] ${
            isAdmin
              ? 'bg-[#E9AE45] text-[#1A0A0D] hover:bg-[#f2bd5c]'
              : 'bg-[#5C0F1B] text-[#FFF7EA] hover:bg-[#731423]'
          }`}
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {submitting
              ? isAdmin
                ? t('auth.authenticatingBtn')
                : t('auth.signingInBtn')
              : isAdmin
              ? t('auth.authenticateBtn')
              : t('auth.signInBtn')}
          </span>
        </button>

        {!isAdmin && (
          <div className="text-center pt-2">
            <Link
              to="/register"
              state={{ fromLanding: true }}
              className="text-sm font-semibold text-[#9E1B2E] hover:text-[#5C0F1B] transition-colors"
            >
              {t('auth.newVisitorLink')}
            </Link>
          </div>
        )}
      </form>
    </PraveshShell>
  );
}
