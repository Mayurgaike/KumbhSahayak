import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

export function BackButton({ to = null, label = 'Back', className }) {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const getFallbackPath = () => {
    if (!user) return '/login';
    if (user.role === 'superadmin') return '/superadmin';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'volunteer') return '/volunteer';
    return '/visitor';
  };

  const handleBack = () => {
    if (to) {
      navigate(to);
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(getFallbackPath());
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleBack}
      className={cn('gap-1.5 border-border-color text-brand-maroon hover:bg-amber-50 shrink-0', className)}
    >
      <ArrowLeft className="w-4 h-4" />
      <span>{label}</span>
    </Button>
  );
}

export default function PageHeader({
  title,
  subtitle,
  backTo = null,
  showBack = true,
  actions = null,
  badge = null,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-color pb-4">
      <div className="flex items-start sm:items-center gap-3">
        {showBack && <BackButton to={backTo} />}
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-brand-maroon tracking-tight">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && <p className="text-xs sm:text-sm text-text-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}
