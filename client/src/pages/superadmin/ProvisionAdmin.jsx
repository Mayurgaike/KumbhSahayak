import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, ShieldCheck, UserPlus } from 'lucide-react';

export default function ProvisionAdmin() {
  const navigate = useNavigate();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    zoneId: '',
    department: 'general',
  });

  useEffect(() => {
    const fetchZones = async () => {
      try {
        const res = await api.get('/api/zones/public/status');
        setZones(res.data.zones || []);
      } catch {
        setError('Failed to load zones.');
      } finally {
        setLoading(false);
      }
    };
    fetchZones();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await api.post('/api/oversight/admins', formData);
      const created = res.data?.data || res.data;
      setSuccess(`Zone Admin "${created.name}" created under your Super Admin authority!`);
      setFormData({ name: '', phone: '', email: '', password: '', zoneId: '', department: 'general' });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to create Zone Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-12">
      <PageHeader
        title="Create Zone Admin"
        subtitle="Provision a sector administrator accountable under your Super Admin authority."
        backTo="/superadmin/admins"
      />

      {error && (
        <div className="p-3 bg-status-sos/10 border border-status-sos/30 text-status-sos rounded-lg text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-lg text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate('/superadmin/admins')}>
            View Admins
          </Button>
        </div>
      )}

      <Card className="bg-bg-panel border-border-color">
        <CardHeader className="border-b border-border-color pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="w-5 h-5 text-brand-maroon" /> Zone Admin Credentials
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-text-primary">Full Name *</label>
              <Input
                required
                placeholder="e.g. Inspector Sneha Kulkarni"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase text-text-primary">Phone Number *</label>
                <Input
                  type="tel"
                  required
                  placeholder="+919876543210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase text-text-primary">Email (Optional)</label>
                <Input
                  type="email"
                  placeholder="admin@nashik2027.gov.in"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="bg-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase text-text-primary">Initial Password (min 8 chars) *</label>
              <Input
                type="password"
                required
                minLength={8}
                placeholder="Set secure password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase text-text-primary">Assign Zone *</label>
                <select
                  required
                  value={formData.zoneId}
                  onChange={(e) => setFormData({ ...formData, zoneId: e.target.value })}
                  className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                >
                  <option value="" disabled>-- Select Zone --</option>
                  {zones.map((z) => (
                    <option key={z._id} value={z._id}>{z.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase text-text-primary">Department</label>
                <select
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                >
                  <option value="general">General Control Room</option>
                  <option value="medical">Medical Command</option>
                  <option value="police">Police / Security</option>
                </select>
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full py-5 font-bold">
              {submitting ? 'Creating Admin...' : 'Create Zone Admin'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
