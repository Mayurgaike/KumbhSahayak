import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, Users, UserPlus, Eye, Power, Search, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { showAlert } from '../../store/useModalStore';

export default function AdminVolunteers() {
  const { user } = useAuthStore();
  const isSuperAdmin = user?.role === 'superadmin';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const fetchVolunteers = async () => {
    setLoading(true);
    try {
      const endpoint = isSuperAdmin ? '/api/oversight/superadmin-overview' : '/api/oversight/admin-overview';
      const res = await api.get(endpoint);
      setData(res.data?.data || res.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load volunteer records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVolunteers();
  }, [isSuperAdmin]);

  const handleToggleStatus = async (volunteerId, currentActive) => {
    setTogglingId(volunteerId);
    try {
      await api.patch(`/api/oversight/volunteers/${volunteerId}/status`, { isActive: !currentActive });
      fetchVolunteers();
    } catch (err) {
      await showAlert({
        title: 'Status Update Failed',
        message: err.response?.data?.error?.message || 'Failed to update volunteer status.',
        variant: 'danger',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleUpdateReport = async (reportId, status) => {
    try {
      await api.patch(`/api/volunteers/reports/${reportId}`, {
        status,
        adminNotes: `Handled by ${user?.name || user?.role} (${status})`,
      });
      fetchVolunteers();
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

  const volunteers = data?.volunteers || [];
  const reports = data?.reports || [];
  const summary = data?.summary || {};

  const filtered = volunteers.filter((v) => {
    if (!searchTerm.trim()) return true;
    const t = searchTerm.toLowerCase();
    return (
      (v.name || '').toLowerCase().includes(t) ||
      (v.phone || '').toLowerCase().includes(t) ||
      (v.zone?.name || '').toLowerCase().includes(t)
    );
  });

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={isSuperAdmin ? 'All Field Volunteers' : 'Zone Volunteers & Work Records'}
        subtitle={
          isSuperAdmin
            ? 'Complete directory and activity records for every volunteer across all sectors.'
            : `All volunteers working under you in ${summary.zoneName || 'your zone'} and their verified work.`
        }
        backTo={isSuperAdmin ? '/superadmin' : '/admin'}
        actions={
          <Link to="/admin/provision-volunteer">
            <Button size="sm" className="gap-1.5">
              <UserPlus className="w-4 h-4" /> Provision Volunteer
            </Button>
          </Link>
        }
      />

      {error && <div className="p-3 bg-status-sos/10 text-status-sos rounded-lg text-sm">{error}</div>}

      {/* Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-text-muted font-medium">
          Showing <strong>{filtered.length}</strong> volunteer(s)
        </p>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, phone, zone..."
            className="pl-9 bg-white text-xs"
          />
        </div>
      </div>

      {/* Volunteer Records Table */}
      <Card className="bg-bg-panel overflow-hidden">
        <CardHeader className="border-b border-border-color pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-brand-maroon" /> Volunteer Performance Directory
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-muted">No volunteers found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-brand-kumkum text-amber-100 text-xs uppercase font-mono">
                  <tr>
                    <th className="p-3">Volunteer</th>
                    <th className="p-3">Zone</th>
                    <th className="p-3">QR Scans</th>
                    <th className="p-3">Found Reg.</th>
                    <th className="p-3">Cases Solved</th>
                    <th className="p-3">SOS Solved</th>
                    <th className="p-3">Reports</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-color">
                  {filtered.map((v) => (
                    <tr key={v._id} className="hover:bg-bg-base/70">
                      <td className="p-3">
                        <p className="font-semibold text-text-primary">{v.name}</p>
                        <p className="text-xs font-mono text-text-muted">{v.phone}</p>
                      </td>
                      <td className="p-3 text-xs">{v.zone?.name || 'Unassigned'}</td>
                      <td className="p-3 font-mono tabular-nums">{v.metrics?.qrScansTotal || 0}</td>
                      <td className="p-3 font-mono tabular-nums">{v.metrics?.foundPersonsRegistered || 0}</td>
                      <td className="p-3 font-mono tabular-nums font-bold text-status-success">
                        {v.metrics?.casesSolved || 0}
                      </td>
                      <td className="p-3 font-mono tabular-nums">
                        {v.metrics?.sosSolved || 0} / {v.metrics?.sosClaimed || 0}
                      </td>
                      <td className="p-3 font-mono tabular-nums">
                        {v.metrics?.misconductReportsOpen > 0 ? (
                          <span className="text-status-sos font-bold">{v.metrics.misconductReportsOpen} open</span>
                        ) : (
                          <span className="text-text-muted">0</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={cn(
                            'text-[11px] px-2 py-0.5 rounded font-semibold',
                            v.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          )}
                        >
                          {v.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link to={`/admin/volunteers/${v._id}`}>
                            <Button size="sm" variant="outline" className="gap-1 text-xs">
                              <Eye className="w-3.5 h-3.5" /> Record
                            </Button>
                          </Link>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={togglingId === v._id}
                            onClick={() => handleToggleStatus(v._id, v.isActive)}
                            className={cn(
                              'gap-1 text-xs',
                              v.isActive ? 'text-status-sos border-red-200 hover:bg-red-50' : 'text-status-success border-emerald-200 hover:bg-emerald-50'
                            )}
                          >
                            <Power className="w-3.5 h-3.5" />
                            {v.isActive ? 'Off' : 'On'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Misconduct Reports Queue (for Zone Admin) */}
      {!isSuperAdmin && (
        <Card className="bg-bg-panel">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-brand-saffron" />
              Volunteer Conduct Reports ({reports.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2">
            {reports.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-4">No misconduct reports filed for your volunteers.</p>
            ) : (
              reports.map((rep) => (
                <div key={rep._id} className="p-3 rounded-lg border border-border-color bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-text-primary">
                      {rep.reportedVolunteerId?.name} ({rep.reportedVolunteerId?.phone})
                    </p>
                    <p className="text-text-muted mt-0.5">{rep.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                      {rep.status}
                    </span>
                    {rep.status === 'open' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateReport(rep._id, 'warned')}>
                          Warn
                        </Button>
                        <Button size="sm" onClick={() => handleUpdateReport(rep._id, 'resolved')}>
                          Resolve
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
