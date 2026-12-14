import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { showAlert } from '../../store/useModalStore';
import {
  UserCircle,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  KeyRound,
  Save,
  Loader2,
  Calendar,
} from 'lucide-react';

const ROLE_LABELS = {
  superadmin: 'Super Admin',
  admin: 'Zone Admin',
  volunteer: 'Field Volunteer',
  visitor: 'Pilgrim / Visitor',
};

export default function Profile() {
  const { user, setUser } = useAuthStore();
  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/api/auth/me')
      .then((res) => {
        if (!active) return;
        const loaded = res.data?.user;
        if (loaded) {
          setProfile(loaded);
          setName(loaded.name || '');
          setEmail(loaded.email || '');
          setUser({ ...user, ...loaded });
        }
      })
      .catch(() => {
        // Fallback to store user state
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      await showAlert({
        title: 'Validation Error',
        message: 'Name cannot be empty.',
        variant: 'warning',
      });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.patch('/api/auth/me', {
        name: name.trim(),
        email: email.trim() || null,
      });
      const updated = res.data?.user;
      if (updated) {
        setProfile(updated);
        setUser({ ...user, ...updated });
      }
      await showAlert({
        title: 'Profile Updated',
        message: 'Your profile details have been saved successfully.',
        variant: 'success',
      });
    } catch (err) {
      await showAlert({
        title: 'Update Failed',
        message: err.response?.data?.error?.message || 'Failed to update profile.',
        variant: 'danger',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      await showAlert({
        title: 'Weak Password',
        message: 'New password must be at least 8 characters long.',
        variant: 'warning',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      await showAlert({
        title: 'Mismatch',
        message: 'New password and confirmation do not match.',
        variant: 'warning',
      });
      return;
    }

    setSavingPassword(true);
    try {
      await api.patch('/api/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await showAlert({
        title: 'Password Updated',
        message: 'Your password has been changed successfully.',
        variant: 'success',
      });
    } catch (err) {
      await showAlert({
        title: 'Password Change Failed',
        message: err.response?.data?.error?.message || 'Failed to change password.',
        variant: 'danger',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading && !profile) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  const displayName = profile?.name || user?.name || 'User';
  const roleLabel = ROLE_LABELS[profile?.role || user?.role] || profile?.role || user?.role;
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      <PageHeader
        title="My Profile"
        subtitle="View your assigned sector credentials, update contact info, and manage account security."
        backTo={getRoleHomePath(user?.role)}
        badge={roleLabel}
      />

      {/* Profile Overview Header Card */}
      <Card className="border-t-4 border-t-brand-maroon">
        <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-brand-maroon text-accent-gold flex items-center justify-center font-serif font-bold text-2xl shadow-sm shrink-0">
            {initials || <UserCircle className="w-8 h-8" />}
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 data-no-translate="true" className="text-xl font-serif font-bold text-brand-maroon truncate">
                {displayName}
              </h2>
              <span className="text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-brand-maroon font-semibold">
                {roleLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-2 text-xs text-text-secondary">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-brand-saffron shrink-0" />
                <span data-no-translate="true" className="font-mono">{profile?.phone || user?.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-brand-saffron shrink-0" />
                <span data-no-translate="true" className="truncate">{profile?.email || 'No email added'}</span>
              </div>
              {(profile?.zoneName || user?.zoneName) && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-brand-saffron shrink-0" />
                  <span>Sector: {profile?.zoneName || user?.zoneName}</span>
                </div>
              )}
              {profile?.department && (
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-saffron shrink-0" />
                  <span>Department: {profile.department}</span>
                </div>
              )}
              {profile?.createdAt && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-brand-saffron shrink-0" />
                  <span>Joined {new Date(profile.createdAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Edit Personal Details */}
        <Card>
          <CardHeader className="border-b border-[#E6D9C5]/70 pb-3">
            <CardTitle className="text-base font-heading text-brand-maroon flex items-center gap-2">
              <UserCircle className="w-4 h-4 text-brand-saffron" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Full Name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Email Address (Optional)
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Registered Mobile Number
                </label>
                <Input
                  value={profile?.phone || user?.phone || ''}
                  disabled
                  className="bg-bg-base text-text-muted cursor-not-allowed font-mono"
                />
              </div>

              <Button type="submit" disabled={savingProfile} className="w-full gap-2">
                {savingProfile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Profile Changes
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card>
          <CardHeader className="border-b border-[#E6D9C5]/70 pb-3">
            <CardTitle className="text-base font-heading text-brand-maroon flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-brand-saffron" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Current Password
                </label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  New Password (min 8 characters)
                </label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  minLength={8}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Confirm New Password
                </label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  minLength={8}
                  required
                />
              </div>

              <Button type="submit" variant="outline" disabled={savingPassword} className="w-full gap-2">
                {savingPassword ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
