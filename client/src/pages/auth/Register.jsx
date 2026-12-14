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

export default function Register() {
  const { isAuthenticated, user, login } = useAuthStore();
  const t = useT();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
    address: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef(null);
  const phoneRef = useRef(null);
  const passwordRef = useRef(null);

  if (isAuthenticated) {
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);

    const nextFieldErrors = {};
    if (!formData.name.trim()) nextFieldErrors.name = t('auth.errNameRequired');
    if (!formData.phone.trim()) nextFieldErrors.phone = t('auth.errPhoneRequired');
    if (!formData.password) nextFieldErrors.password = t('auth.errPasswordRequired');

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      if (nextFieldErrors.name) {
        nameRef.current?.focus();
      } else if (nextFieldErrors.phone) {
        phoneRef.current?.focus();
      } else if (nextFieldErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await api.post('/api/auth/register', formData);
      login(res.data.user, res.data.accessToken);
      navigate('/visitor');
    } catch (err) {
      setError(err.response?.data?.error?.message || t('auth.errRegisterFailed'));
      nameRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = 'block text-xs font-semibold tracking-wide uppercase text-[#5C0F1B]';
  const inputClass =
    'w-full h-11 rounded-md border border-[#B8862E]/55 bg-white/85 px-3.5 text-sm text-[#2A1810] placeholder:text-[#7A6A57]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]';

  return (
    <PraveshShell title={t('auth.registerTitle')}>
      <form onSubmit={handleRegister} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="p-3 text-sm text-white bg-[#E11D48] rounded-md font-medium"
          >
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="reg-name" className={labelClass}>
            {t('auth.nameLabel')}
          </label>
          <input
            id="reg-name"
            ref={nameRef}
            name="name"
            type="text"
            autoComplete="name"
            value={formData.name}
            onChange={handleChange}
            placeholder={t('auth.namePlaceholder')}
            aria-invalid={Boolean(fieldErrors.name)}
            className={inputClass}
            required
          />
          {fieldErrors.name && (
            <p className="text-xs font-medium text-[#E11D48]">{fieldErrors.name}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-phone" className={labelClass}>
            {t('auth.phoneLabel')}
          </label>
          <input
            id="reg-phone"
            ref={phoneRef}
            type="tel"
            inputMode="tel"
            name="phone"
            autoComplete="tel"
            value={formData.phone}
            onChange={handleChange}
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
          <label htmlFor="reg-password" className={labelClass}>
            {t('auth.passwordLabel')}
          </label>
          <div className="relative">
            <input
              id="reg-password"
              ref={passwordRef}
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.password)}
              className={`${inputClass} pr-10`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded text-[#5C0F1B]/70 hover:text-[#5C0F1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="text-xs font-medium text-[#E11D48]">{fieldErrors.password}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-address" className={labelClass}>
            {t('auth.addressLabel')}
          </label>
          <input
            id="reg-address"
            name="address"
            type="text"
            autoComplete="street-address"
            value={formData.address}
            onChange={handleChange}
            placeholder={t('auth.addressPlaceholder')}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="temple-btn-shimmer w-full h-11 mt-2 rounded-md inline-flex items-center justify-center gap-2 text-sm font-semibold bg-[#5C0F1B] text-[#FFF7EA] hover:bg-[#731423] transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{submitting ? t('auth.registeringBtn') : t('auth.registerBtn')}</span>
        </button>

        <div className="text-center pt-2">
          <Link
            to="/login"
            state={{ fromLanding: true }}
            className="text-sm font-semibold text-[#9E1B2E] hover:text-[#5C0F1B] transition-colors"
          >
            {t('auth.existingVisitorLink')}
          </Link>
        </div>
      </form>
    </PraveshShell>
  );
}
