import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, Sliders, CheckCircle2 } from 'lucide-react';

export default function SystemConfigPage() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await api.get('/api/admin/config');
        setConfig(res.data?.data || res.data);
      } catch (err) {
        setError(err.response?.data?.error?.message || 'Failed to load system configuration.');
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const payload = {
        matchingThresholdHigh: Number(config.matchingThresholdHigh),
        matchingThresholdLow: Number(config.matchingThresholdLow),
        escalationTimeoutMinutes: Number(config.escalationTimeoutMinutes),
        retentionDaysClosedCases: Number(config.retentionDaysClosedCases),
        maxHandoverOtpAttempts: Number(config.maxHandoverOtpAttempts),
        handoverOtpExpiryMinutes: Number(config.handoverOtpExpiryMinutes),
      };
      const res = await api.patch('/api/admin/config', payload);
      setConfig(res.data?.data || res.data);
      setMessage('System thresholds saved successfully.');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <PageHeader
        title="System Tunables & Thresholds"
        subtitle="Configure matching thresholds, escalation timers, OTP security, and GDPR retention."
        backTo="/superadmin"
      />

      {error && <div className="p-3 bg-status-sos/10 text-status-sos rounded text-sm">{error}</div>}
      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {message}
        </div>
      )}

      {config && (
        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sliders className="w-4 h-4 text-brand-maroon" /> Global Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">High Match Threshold (%)</label>
                <Input
                  type="number"
                  value={config.matchingThresholdHigh}
                  onChange={(e) => setConfig({ ...config, matchingThresholdHigh: e.target.value })}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">Low Match Threshold (%)</label>
                <Input
                  type="number"
                  value={config.matchingThresholdLow}
                  onChange={(e) => setConfig({ ...config, matchingThresholdLow: e.target.value })}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">Escalation Timeout (mins)</label>
                <Input
                  type="number"
                  value={config.escalationTimeoutMinutes}
                  onChange={(e) => setConfig({ ...config, escalationTimeoutMinutes: e.target.value })}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">Closed Case Retention (days)</label>
                <Input
                  type="number"
                  value={config.retentionDaysClosedCases}
                  onChange={(e) => setConfig({ ...config, retentionDaysClosedCases: e.target.value })}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">Max Handover OTP Attempts</label>
                <Input
                  type="number"
                  value={config.maxHandoverOtpAttempts}
                  onChange={(e) => setConfig({ ...config, maxHandoverOtpAttempts: e.target.value })}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase">Handover OTP Expiry (mins)</label>
                <Input
                  type="number"
                  value={config.handoverOtpExpiryMinutes}
                  onChange={(e) => setConfig({ ...config, handoverOtpExpiryMinutes: e.target.value })}
                  className="bg-white"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <Button type="submit" disabled={saving} className="w-full py-5 font-bold">
                  {saving ? 'Saving...' : 'Save Configuration'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
