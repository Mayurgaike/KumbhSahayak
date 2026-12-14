import React, { useState, useEffect } from 'react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, ShieldCheck, UserPlus, Phone, Lock } from 'lucide-react';

export default function ProvisionVolunteer() {
  const { user } = useAuthStore();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
    zoneId: user?.zoneId || '',
    department: 'general',
  });

  const backTo = user?.role === 'superadmin' ? '/superadmin/volunteers' : '/admin/volunteers';

  useEffect(() => {
    const fetchZones = async () => {
      try {
        const res = await api.get('/api/zones/public/status');
        setZones(res.data.zones || []);
      } catch {
        setError('Failed to fetch zones.');
      } finally {
        setLoading(false);
      }
    };
    fetchZones();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(null);
    setError(null);
    try {
      const res = await api.post('/api/volunteers', formData);
      setSuccess(`Volunteer ${res.data.volunteer.name} provisioned successfully!`);
      setFormData({ name: '', phone: '', password: '', zoneId: user?.zoneId || '', department: 'general' });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to provision volunteer.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-12">
      <PageHeader
        title="Provision Volunteer"
        subtitle="Onboard a field responder working under your zone command."
        backTo={backTo}
      />

      {error && (
        <div className="bg-status-sos/10 border border-status-sos/30 text-status-sos p-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-4 rounded-lg flex items-center gap-2 text-sm font-medium">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          {success}
        </div>
      )}

      <Card className="bg-bg-panel border-border-color">
        <CardHeader className="border-b border-border-color pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="w-5 h-5 text-brand-maroon" /> Add New Volunteer
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs uppercase font-bold tracking-wider text-text-primary">Full Name</label>
              <Input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-white"
                placeholder="Ravi Kumar"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs uppercase font-bold tracking-wider text-text-primary">
                Phone Number (with country code)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3 text-text-muted" />
                <Input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="bg-white pl-9"
                  placeholder="+919876543210"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs uppercase font-bold tracking-wider text-text-primary">
                Initial Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-text-muted" />
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="bg-white pl-9"
                  placeholder="Set initial password"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs uppercase font-bold tracking-wider text-text-primary">Assign to Zone</label>
                <select
                  required
                  value={formData.zoneId}
                  onChange={(e) => setFormData({ ...formData, zoneId: e.target.value })}
                  className="w-full h-10 bg-white border border-border-color rounded-md px-3 text-sm text-text-primary focus:border-brand-maroon outline-none"
                >
                  <option value="" disabled>-- Select Zone --</option>
                  {zones.map((z) => (
                    <option key={z._id} value={z._id}>{z.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase font-bold tracking-wider text-text-primary">Department</label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full h-10 bg-white border border-border-color rounded-md px-3 text-sm text-text-primary focus:border-brand-maroon outline-none"
                >
                  <option value="general">General Field Support</option>
                  <option value="medical">Medical Support</option>
                  <option value="police">Police / Security</option>
                </select>
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full py-5 font-bold mt-2">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Volunteer Account'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
