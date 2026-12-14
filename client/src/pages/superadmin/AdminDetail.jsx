import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../lib/api';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loader2, Users, CheckCircle2, AlertTriangle, ShieldAlert, Eye, MapPin } from 'lucide-react';
import { cn } from '../../lib/utils';
import { showAlert } from '../../store/useModalStore';

export default function AdminDetail() {
  const { adminId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/oversight/admin/${adminId}`);
      setData(res.data?.data || res.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load admin details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [adminId]);

  const handleUpdateReport = async (reportId, status) => {
    try {
      await api.patch(`/api/volunteers/reports/${reportId}`, {
        status,
        adminNotes: `Reviewed via Super Admin oversight (${status})`,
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

  if (error || !data?.admin) {
    return (
      <div className="space-y-4">
        <PageHeader title="Admin Record" backTo="/superadmin/admins" />
        <div className="p-4 bg-status-sos/10 text-status-sos rounded-lg text-sm">{error || 'Admin not found'}</div>
      </div>
    );
  }

  const { admin, volunteers = [], records = {} } = data;
  const { adminActions = [], adminMatches = [], zoneEmergencies = [], zoneCases = [], teamReports = [] } = records;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={admin.name}
        subtitle={`${admin.phone} • ${admin.zone?.name || 'No Zone Assigned'} • Department: ${admin.department}`}
        backTo="/superadmin/admins"
        badge={
          <span
            className={cn(
              'text-[11px] font-mono uppercase px-2.5 py-0.5 rounded font-bold',
              admin.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
            )}
          >
            {admin.isActive ? 'Active Admin' : 'Deactivated'}
          </span>
        }
      />

      {/* Admin Own Performance Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Volunteers Under Admin</p>
            <p className="text-2xl font-bold text-brand-maroon mt-1 tabular-nums">{volunteers.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Cases Solved (Admin)</p>
            <p className="text-2xl font-bold text-status-success mt-1 tabular-nums">{admin.metrics?.casesSolved || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Matches Reviewed</p>
            <p className="text-2xl font-bold text-brand-saffron mt-1 tabular-nums">
              {(admin.metrics?.matchesConfirmed || 0) + (admin.metrics?.matchesRejected || 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Zone SOS Records</p>
            <p className="text-2xl font-bold text-brand-teal mt-1 tabular-nums">{zoneEmergencies.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Admin Audit Actions</p>
            <p className="text-2xl font-bold text-accent-gold mt-1 tabular-nums">{adminActions.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Section 1: Volunteers Under This Admin */}
      <Card className="bg-bg-panel">
        <CardHeader className="border-b border-border-color pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-maroon" />
            Volunteers Working Under {admin.name} ({volunteers.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {volunteers.length === 0 ? (
            <p className="text-sm text-text-muted py-4 text-center">No volunteers assigned under this admin.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase font-mono text-text-muted border-b border-border-color">
                  <tr>
                    <th className="py-2.5 pr-4">Volunteer</th>
                    <th className="py-2.5 px-3">Zone</th>
                    <th className="py-2.5 px-3">QR Scans</th>
                    <th className="py-2.5 px-3">Found Reg.</th>
                    <th className="py-2.5 px-3">Cases Solved</th>
                    <th className="py-2.5 px-3">SOS Solved</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Record</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-color">
                  {volunteers.map((v) => (
                    <tr key={v._id} className="hover:bg-bg-base/60">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-text-primary">{v.name}</p>
                        <p className="text-xs font-mono text-text-muted">{v.phone}</p>
                      </td>
                      <td className="py-3 px-3 text-xs">{v.zone?.name || 'N/A'}</td>
                      <td className="py-3 px-3 font-mono tabular-nums">{v.metrics?.qrScansTotal || 0}</td>
                      <td className="py-3 px-3 font-mono tabular-nums">{v.metrics?.foundPersonsRegistered || 0}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-status-success font-bold">
                        {v.metrics?.casesSolved || 0}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums">
                        {v.metrics?.sosSolved || 0} / {v.metrics?.sosClaimed || 0}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={cn(
                            'text-[11px] px-2 py-0.5 rounded font-semibold',
                            v.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          )}
                        >
                          {v.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link to={`/admin/volunteers/${v._id}`}>
                          <Button variant="outline" size="sm" className="gap-1 text-xs">
                            <Eye className="w-3.5 h-3.5" /> Inspect
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section 2: Zone Cases & SOS Solved */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-status-success" />
              Zone Lost Person Cases ({zoneCases.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 max-h-80 overflow-y-auto">
            {zoneCases.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">No zone-tagged cases yet.</p>
            ) : (
              zoneCases.map((c) => (
                <div key={c._id} className="p-2.5 rounded border border-border-color bg-white flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-text-primary">{c.name} ({c.age ?? 'N/A'})</p>
                    <p className="text-text-muted">{new Date(c.createdAt).toLocaleString()}</p>
                  </div>
                  <span className="font-mono font-bold px-2 py-0.5 rounded bg-bg-base border border-border-color">
                    {c.status}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-status-sos" />
              Zone SOS Queries & Resolutions ({zoneEmergencies.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 max-h-80 overflow-y-auto">
            {zoneEmergencies.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">No SOS emergencies recorded in this zone.</p>
            ) : (
              zoneEmergencies.map((sos) => (
                <div key={sos._id} className="p-2.5 rounded border border-border-color bg-white flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold uppercase text-text-primary">{sos.type}</p>
                    <p className="text-text-muted">
                      Raised by {sos.raisedBy?.name || 'User'} • Handler: {sos.assignedTo?.name || 'Unassigned'}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'font-mono font-bold px-2 py-0.5 rounded uppercase',
                      sos.status === 'resolved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : sos.status === 'assigned'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                    )}
                  >
                    {sos.status}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section 3: Admin Actions & Team Misconduct Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base">Recent Work Performed by {admin.name}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 max-h-80 overflow-y-auto">
            {adminActions.length === 0 && adminMatches.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">No case/match actions recorded directly under this admin yet.</p>
            ) : (
              adminActions.map((log) => (
                <div key={log._id} className="p-2.5 rounded border border-border-color bg-white text-xs space-y-0.5">
                  <div className="flex justify-between font-semibold">
                    <span className="text-brand-maroon">{log.action}</span>
                    <span className="text-text-muted font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                  {log.reason && <p className="text-text-muted">{log.reason}</p>}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-brand-saffron" />
              Team Misconduct Reports ({teamReports.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2 max-h-80 overflow-y-auto">
            {teamReports.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-6">Zero misconduct reports for volunteers in this zone.</p>
            ) : (
              teamReports.map((rep) => (
                <div key={rep._id} className="p-3 rounded border border-border-color bg-white text-xs space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-text-primary">Volunteer: {rep.reportedVolunteerId?.name}</p>
                      <p className="text-text-muted mt-0.5">{rep.description}</p>
                    </div>
                    <span className="font-mono uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                      {rep.status}
                    </span>
                  </div>
                  {rep.status === 'open' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleUpdateReport(rep._id, 'warned')}>
                        Warn
                      </Button>
                      <Button size="sm" onClick={() => handleUpdateReport(rep._id, 'resolved')}>
                        Mark Solved
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
