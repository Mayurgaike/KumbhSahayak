import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loader2, ScanLine, Camera, ShieldAlert, CheckCircle2, AlertTriangle, Power } from 'lucide-react';
import { cn } from '../../lib/utils';
import { showAlert } from '../../store/useModalStore';

export default function VolunteerDetail() {
  const { volunteerId } = useParams();
  const { user } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState(false);

  const backTo = user?.role === 'superadmin' ? '/superadmin/volunteers' : '/admin/volunteers';

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/oversight/volunteer/${volunteerId}`);
      setData(res.data?.data || res.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load volunteer record.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [volunteerId]);

  const handleToggleStatus = async () => {
    if (!data?.volunteer) return;
    setToggling(true);
    try {
      await api.patch(`/api/oversight/volunteers/${volunteerId}/status`, {
        isActive: !data.volunteer.isActive,
      });
      fetchDetail();
    } catch (err) {
      await showAlert({
        title: 'Status Update Failed',
        message: err.response?.data?.error?.message || 'Failed to update status.',
        variant: 'danger',
      });
    } finally {
      setToggling(false);
    }
  };

  const handleUpdateReport = async (reportId, status) => {
    try {
      await api.patch(`/api/volunteers/reports/${reportId}`, {
        status,
        adminNotes: `Reviewed by ${user?.name || user?.role} (${status})`,
      });
      fetchDetail();
    } catch (err) {
      await showAlert({
        title: 'Report Update Failed',
        message: err.response?.data?.error?.message || 'Failed to update report.',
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

  if (error || !data?.volunteer) {
    return (
      <div className="space-y-4">
        <PageHeader title="Volunteer Record" backTo={backTo} />
        <div className="p-4 bg-status-sos/10 text-status-sos rounded-lg text-sm">{error || 'Volunteer not found'}</div>
      </div>
    );
  }

  const { volunteer, metrics = {}, records = {} } = data;
  const { scanLogs = [], foundPersons = [], sosHandled = [], reports = [], auditActions = [] } = records;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={volunteer.name}
        subtitle={`${volunteer.phone} • ${volunteer.zone?.name || 'No Zone'} • Created by ${volunteer.createdBy?.name || 'System'}`}
        backTo={backTo}
        badge={
          <span
            className={cn(
              'text-[11px] font-mono uppercase px-2.5 py-0.5 rounded font-bold',
              volunteer.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
            )}
          >
            {volunteer.isActive ? 'Active' : 'Deactivated'}
          </span>
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={toggling}
            onClick={handleToggleStatus}
            className={cn(
              'gap-1.5 text-xs',
              volunteer.isActive ? 'text-status-sos border-red-200 hover:bg-red-50' : 'text-status-success border-emerald-200 hover:bg-emerald-50'
            )}
          >
            <Power className="w-3.5 h-3.5" />
            {volunteer.isActive ? 'Deactivate Volunteer' : 'Reactivate Volunteer'}
          </Button>
        }
      />

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">QR Scans</p>
            <p className="text-2xl font-bold text-brand-maroon mt-1 tabular-nums">{metrics.qrScansTotal || 0}</p>
            <p className="text-[11px] text-text-muted">{metrics.qrScansSuccess || 0} verified</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Found Registered</p>
            <p className="text-2xl font-bold text-brand-saffron mt-1 tabular-nums">{metrics.foundPersonsRegistered || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Cases Solved</p>
            <p className="text-2xl font-bold text-status-success mt-1 tabular-nums">{metrics.casesSolved || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">SOS Handled</p>
            <p className="text-2xl font-bold text-brand-teal mt-1 tabular-nums">
              {metrics.sosSolved || 0} / {metrics.sosClaimed || 0}
            </p>
            <p className="text-[11px] text-text-muted">resolved / claimed</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Custody Logs</p>
            <p className="text-2xl font-bold text-accent-gold mt-1 tabular-nums">{metrics.custodyActions || 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Work Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Camera className="w-4 h-4 text-brand-saffron" /> Found Persons Registered ({foundPersons.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 max-h-72 overflow-y-auto">
            {foundPersons.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">No found-person intakes logged yet.</p>
            ) : (
              foundPersons.map((fp) => (
                <div key={fp._id} className="p-2.5 rounded border border-border-color bg-white text-xs flex justify-between items-start gap-2">
                  <div>
                    <p className="font-bold text-text-primary">
                      Age ~{fp.estimatedAge ?? 'N/A'} • {fp.gender}
                    </p>
                    <p className="text-text-muted">{fp.description}</p>
                  </div>
                  <span className="font-mono uppercase px-2 py-0.5 rounded bg-bg-base border border-border-color shrink-0">
                    {fp.status}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ScanLine className="w-4 h-4 text-brand-maroon" /> QR Verification Scans ({scanLogs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 max-h-72 overflow-y-auto">
            {scanLogs.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">No QR scans logged yet.</p>
            ) : (
              scanLogs.map((s) => (
                <div key={s._id} className="p-2.5 rounded border border-border-color bg-white text-xs flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-text-primary">{s.familyMemberId?.name || 'QR Holder'}</p>
                    <p className="text-text-muted">{s.location || 'Checkpoint'} • {new Date(s.timestamp).toLocaleString()}</p>
                  </div>
                  <span
                    className={cn(
                      'font-mono uppercase px-2 py-0.5 rounded',
                      s.status === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    )}
                  >
                    {s.status}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-status-sos" /> SOS Emergencies Assigned ({sosHandled.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 max-h-72 overflow-y-auto">
            {sosHandled.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">No SOS tickets assigned to this volunteer.</p>
            ) : (
              sosHandled.map((sos) => (
                <div key={sos._id} className="p-2.5 rounded border border-border-color bg-white text-xs flex justify-between items-center">
                  <div>
                    <p className="font-bold uppercase text-text-primary">{sos.type}</p>
                    <p className="text-text-muted">
                      {sos.zoneId?.name || 'Zone'} • Raised by {sos.raisedBy?.name || 'Pilgrim'}
                    </p>
                  </div>
                  <span className="font-mono uppercase px-2 py-0.5 rounded bg-bg-base border border-border-color">
                    {sos.status}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-status-success" /> Case Actions & Misconduct Reports
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3 max-h-72 overflow-y-auto">
            {reports.map((rep) => (
              <div key={rep._id} className="p-2.5 rounded border border-amber-300 bg-amber-50 text-xs space-y-2">
                <div className="flex justify-between items-start">
                  <span className="font-bold text-amber-900 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Report ({rep.status})
                  </span>
                </div>
                <p className="text-amber-950">{rep.description}</p>
                {rep.status === 'open' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleUpdateReport(rep._id, 'warned')}>
                      Warn
                    </Button>
                    <Button size="sm" onClick={() => handleUpdateReport(rep._id, 'resolved')}>
                      Resolve
                    </Button>
                  </div>
                )}
              </div>
            ))}

            {auditActions.length === 0 && reports.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">No case transition actions recorded yet.</p>
            ) : (
              auditActions.map((log) => (
                <div key={log._id} className="p-2.5 rounded border border-border-color bg-white text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="text-brand-maroon">{log.action}</span>
                    <span className="font-mono text-text-muted">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                  {log.reason && <p className="text-text-muted mt-0.5">{log.reason}</p>}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
