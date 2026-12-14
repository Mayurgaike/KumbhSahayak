import React from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { BackButton } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/Button';

export default function Unauthorized() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const handleReturn = () => {
    if (!user) {
      navigate('/login');
    } else {
      navigate(getRoleHomePath(user.role));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
      <div className="max-w-md w-full text-center bg-bg-panel p-8 rounded-xl shadow-lg border border-border-color space-y-4">
        <div className="flex justify-start">
          <BackButton />
        </div>
        <div className="w-16 h-16 bg-red-100 text-status-sos rounded-full flex items-center justify-center mx-auto">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-serif font-bold text-brand-maroon">Access Denied</h2>
        <p className="text-sm text-text-muted">
          You do not have permission to access this area. Your current role is{' '}
          <span className="font-semibold text-brand-maroon uppercase">{user?.role || 'Guest'}</span>.
        </p>
        <Button onClick={handleReturn} className="w-full py-5 font-bold">
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
}
