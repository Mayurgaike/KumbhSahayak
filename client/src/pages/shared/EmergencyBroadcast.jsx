import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Siren, Volume2, StopCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { showAlert } from '../../store/useModalStore';

const PRESETS = [
  {
    label: 'Crowd Surge Warning',
    title: 'High Crowd Surge — Please Move Slowly',
    severity: 'critical',
    message:
      'Heavy crowd density detected ahead. Please follow volunteer instructions and use alternate exit lanes.',
  },
  {
    label: 'Emergency Evacuation',
    title: 'Immediate Sector Evacuation Alert',
    severity: 'evacuation',
    message:
      'Emergency alert in this sector. Please evacuate calmly towards the nearest designated exit and help desk.',
  },
  {
    label: 'Weather / River Safety',
    title: 'Ghat Safety Advisory',
    severity: 'warning',
    message:
      'Strong river currents and heavy rain expected. Please step back from the ghat steps and move to higher holding areas.',
  },
];

export default function EmergencyBroadcast() {
  const { user } = useAuthStore();
  const [zones, setZones] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    severity: 'critical',
    zoneId: user?.zoneId || '',
    playSiren: true,
    durationMinutes: 60,
  });

  const loadData = async () => {
    try {
      const [zonesRes, historyRes] = await Promise.all([
        api.get('/api/zones/public/status'),
        api.get('/api/alerts/history'),
      ]);
      setZones(zonesRes.data.zones || []);
      const list = historyRes.data?.data?.broadcasts || historyRes.data?.broadcasts || [];
      setHistory(Array.isArray(list) ? list : []);
    } catch {
      setError('Failed to load broadcast history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    setSuccess(null);

    try {
      await api.post('/api/alerts/broadcast', {
        ...formData,
        zoneId: formData.zoneId || null,
      });
      setSuccess(
        formData.playSiren
          ? 'Emergency siren & alert broadcast sent to all connected visitors!'
          : 'Alert message sent to all connected visitors (without siren).'
      );
      setFormData({
        title: '',
        message: '',
        severity: 'critical',
        zoneId: user?.zoneId || '',
        playSiren: true,
        durationMinutes: 60,
      });
      loadData();
    } catch (err) {
      const apiErr = err.response?.data?.error;
      const firstDetail = Array.isArray(apiErr?.details) ? apiErr.details[0]?.message : null;
      setError(firstDetail || apiErr?.message || 'Failed to send emergency broadcast.');
    } finally {
      setSending(false);
    }
  };

  const handleStopBroadcast = async (id) => {
    try {
      await api.patch(`/api/alerts/${id}/deactivate`);
      loadData();
    } catch (err) {
      await showAlert({
        title: 'Broadcast Error',
        message: err.response?.data?.error?.message || 'Failed to stop broadcast.',
        variant: 'danger',
      });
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
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Visitor Emergency Siren & Alerts"
        subtitle="Management-only broadcast to trigger audible siren & urgent alert popups on Pilgrim / Visitor devices."
        backTo={getRoleHomePath(user?.role)}
      />

      {error && <div className="p-3 bg-status-sos/10 text-status-sos rounded-lg text-sm">{error}</div>}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compose Alert */}
        <Card className="bg-bg-panel border-status-sos/40">
          <CardHeader className="bg-status-sos/10 border-b border-status-sos/20 pb-3">
            <CardTitle className="text-base text-status-sos flex items-center gap-2">
              <Siren className="w-5 h-5" /> Send Emergency Siren Alert to Visitors
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {/* Quick Templates */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono uppercase text-text-muted">Quick Templates</p>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        title: p.title,
                        message: p.message,
                        severity: p.severity,
                      }))
                    }
                    className="text-xs px-2.5 py-1 rounded-full bg-white border border-border-color hover:border-status-sos text-text-primary cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleBroadcast} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                  >
                    <option value="critical">Critical Siren Alert</option>
                    <option value="evacuation">Evacuation Alert</option>
                    <option value="warning">Safety Warning</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase">Target Sector / Zone</label>
                  <select
                    value={formData.zoneId}
                    onChange={(e) => setFormData({ ...formData, zoneId: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                  >
                    <option value="">All Mela Sectors (Global)</option>
                    {zones.map((z) => (
                      <option key={z._id} value={z._id}>{z.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">Alert Title *</label>
                <Input
                  required
                  placeholder="e.g. Crowd Congestion at Ramkund Gate"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">Safety Instructions for Pilgrims *</label>
                <textarea
                  required
                  rows="3"
                  placeholder="Clear safety guidance for visitors..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-border-color rounded-md text-sm resize-none"
                />
              </div>

              <label className="flex items-center gap-2 p-3 rounded-lg bg-white border border-border-color text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.playSiren}
                  onChange={(e) => setFormData({ ...formData, playSiren: e.target.checked })}
                  className="h-4 w-4 text-status-sos"
                />
                <Volume2 className="w-4 h-4 text-status-sos shrink-0" />
                <span className="font-medium text-text-primary">
                  Trigger continuous audible emergency siren on Pilgrim / Visitor devices
                </span>
              </label>

              <Button type="submit" variant="danger" disabled={sending} className="w-full py-5 font-bold gap-2">
                <Siren className="w-5 h-5" />
                {sending
                  ? 'Broadcasting Alert...'
                  : formData.playSiren
                    ? 'Send Emergency Siren Alert to Visitors'
                    : 'Send Alert Message to Visitors'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Active & Recent Broadcasts */}
        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base">Recent Visitor Emergency Broadcasts ({history.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3 max-h-[540px] overflow-y-auto">
            {history.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-8">No visitor broadcasts sent yet.</p>
            ) : (
              history.map((item) => {
                const isLive = item.isActive && new Date(item.expiresAt) > new Date();
                return (
                  <div
                    key={item._id}
                    className={cn(
                      'p-3.5 rounded-lg border text-xs space-y-2',
                      isLive ? 'bg-red-50 border-red-300' : 'bg-white border-border-color opacity-80'
                    )}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded bg-brand-maroon text-white font-bold">
                          {item.severity}
                        </span>
                        <h4 className="font-bold text-sm text-text-primary mt-1">{item.title}</h4>
                      </div>
                      <span
                        className={cn(
                          'font-mono text-[10px] uppercase px-2 py-0.5 rounded font-bold',
                          isLive ? 'bg-status-sos text-white animate-pulse' : 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {isLive ? 'ACTIVE SIREN' : 'ENDED'}
                      </span>
                    </div>

                    <p className="text-text-primary">{item.message}</p>
                    <p className="text-text-muted">
                      Zone: <strong>{item.zoneId?.name || 'All Sectors'}</strong> • Issued by:{' '}
                      {item.issuedBy?.name || item.issuedByRole} • {new Date(item.createdAt).toLocaleString()}
                    </p>

                    {isLive && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleStopBroadcast(item._id)}
                        className="gap-1.5 text-xs border-red-300 text-status-sos hover:bg-red-100"
                      >
                        <StopCircle className="w-3.5 h-3.5" /> Stop Alert & Silence Siren
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
