import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { BackButton } from '../../components/common/PageHeader';
import LanguageToggle from '../../components/common/LanguageToggle';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
    address: '',
  });
  const [error, setError] = useState(null);
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.post('/api/auth/register', formData);
      login(res.data.user, res.data.accessToken, res.data.refreshToken);
      navigate('/visitor');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen kumbh-hero-gradient flex flex-col justify-between">
      <div className="px-4 pt-4 max-w-5xl w-full mx-auto flex items-center justify-between">
        <BackButton
          to="/login"
          label="Back to Login"
          className="bg-white/10 text-amber-100 border-white/20 hover:bg-white/20 hover:text-white"
        />
        <LanguageToggle dark />
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-6 flex-1">
        <div className="mb-5 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF5EB] p-1.5 shadow-lg border-2 border-accent-gold mb-2">
            <img src="/logo.png" alt="KumbhSahayak Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-white tracking-tight">KumbhSahayak</h1>
          <p className="text-amber-300 text-xs font-mono uppercase tracking-widest mt-1">
            नाशिक सिंहस्थ २०२७–२८
          </p>
        </div>

        <Card className="w-full max-w-md bg-bg-panel shadow-2xl border-2 border-accent-gold/40">
          <CardHeader className="pb-4 border-b border-border-color">
            <CardTitle className="text-2xl text-center font-serif text-brand-maroon">
              Pilgrim Registration
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleRegister} className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-white bg-status-sos rounded-lg font-medium">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-brand-maroon">Full Name</label>
                <Input name="name" value={formData.name} onChange={handleChange} className="bg-white" required />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-brand-maroon">Phone Number</label>
                <Input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91..."
                  className="tabular-nums bg-white"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-brand-maroon">Password</label>
                <Input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="bg-white"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-brand-maroon">Address</label>
                <Input name="address" value={formData.address} onChange={handleChange} className="bg-white" />
              </div>

              <Button type="submit" className="w-full mt-2 py-5 font-bold">
                Create Account
              </Button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-brand-maroon hover:text-brand-saffron transition-colors"
                >
                  Already have an account? Sign In
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="py-3 text-center text-[11px] text-amber-200/70 font-mono">
        Safe. Secure. Together.
      </div>
    </div>
  );
}
