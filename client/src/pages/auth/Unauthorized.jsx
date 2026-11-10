import React from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';

export default function Unauthorized() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const handleReturn = () => {
    if (!user) {
      navigate('/login');
    } else if (user.role === 'visitor') {
      navigate('/visitor');
    } else if (user.role === 'volunteer') {
      navigate('/volunteer');
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full text-center bg-white p-8 rounded-xl shadow-lg border border-red-100">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-600 mb-6">
          You do not have permission to access this area. Your current role is <span className="font-semibold text-gray-800 uppercase">{user?.role || 'Guest'}</span>.
        </p>
        <button
          onClick={handleReturn}
          className="w-full py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition duration-150"
        >
          Return to Dashboard
        </button>
      </div>
    </div>
  );
}

