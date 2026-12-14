import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { BackButton } from '../../components/common/PageHeader';
import LanguageToggle from '../../components/common/LanguageToggle';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';

export default function Login({ isAdmin = false }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.post('/api/auth/login', { phone, password });
      login(res.data.user, res.data.accessToken, res.data.refreshToken);

      const role = res.data.user.role;
      if (role === 'visitor') {
        navigate('/visitor');
      } else if (role === 'volunteer') {
        navigate('/volunteer');
      } else if (role === 'superadmin') {
        navigate('/superadmin');
      } else {
        navigate('/admin');
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen kumbh-hero-gradient flex flex-col justify-between">
      <div className="px-4 pt-4 max-w-5xl w-full mx-auto flex items-center justify-between">
        <BackButton
          to="/public/status"
          label="Live Status"
          className="bg-white/10 text-amber-100 border-white/20 hover:bg-white/20 hover:text-white"
        />
        <div className="flex items-center gap-3">
          <LanguageToggle dark />
          <Link
            to={isAdmin ? '/login' : '/admin/login'}
            className="text-xs font-mono text-amber-200 hover:text-white underline"
          >
            {isAdmin ? 'Pilgrim / Volunteer Sign In' : 'Admin / Super Admin Console →'}
          </Link>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-8 flex-1">
        <div className="mb-6 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-2xl bg-[#FAF5EB] p-2 shadow-xl border-2 border-accent-gold mb-3">
            <img src="/logo.png" alt="KumbhSahayak Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-white tracking-tight">
            KumbhSahayak
          </h1>
          <p className="text-amber-300 text-xs font-mono uppercase tracking-widest mt-1">
            नाशिक सिंहस्थ कुंभमेळा २०२७–२८
          </p>
          <p className="text-amber-100/80 mt-2 text-sm">
            {isAdmin ? 'Administrative & Super Admin Command Console' : 'Safe. Secure. Together.'}
          </p>
        </div>

        <Card className="w-full max-w-md bg-bg-panel shadow-2xl border-2 border-accent-gold/40">
          <CardHeader className="pb-4 border-b border-border-color">
            <CardTitle className="text-2xl text-center font-serif text-brand-maroon">
              {isAdmin ? 'Authority Sign In' : 'Sign In'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-white bg-status-sos rounded-lg font-medium">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-brand-maroon">
                  Phone Number
                </label>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91..."
                  className="tabular-nums bg-white"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-brand-maroon">
                  Password
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white"
                  required
                />
              </div>
              <Button type="submit" className="w-full mt-2 py-5 font-bold">
                {isAdmin ? 'Authenticate Console' : 'Sign In'}
              </Button>

              {!isAdmin && (
                <div className="text-center pt-2">
                  <Link
                    to="/register"
                    className="text-sm font-semibold text-brand-maroon hover:text-brand-saffron transition-colors"
                  >
                    New pilgrim / visitor? Register here
                  </Link>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="py-3 text-center text-[11px] text-amber-200/70 font-mono">
        Nashik Simhastha 2027–28 • Safety & Crowd Assistance Network
      </div>
    </div>
  );
}
