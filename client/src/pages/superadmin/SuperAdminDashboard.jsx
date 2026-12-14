import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
  Loader2,
  UserPlus,
  ShieldCheck,
  Users,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Search,
  Power,
  FileText,
  Sliders,
  ClipboardList,
  Siren,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { showAlert } from '../../store/useModalStore';

export default function SuperAdminDashboard({ initialView = 'overview' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [adminFilter, setAdminFilter] = useState('all'); // 'all' | 'mine' | 'active' | 'inactive'
  const [searchTerm, setSearchTerm] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/oversight/superadmin-overview');
      setData(res.data?.data || res.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load Super Admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleToggleAdminStatus = async (adminId, currentActive) => {
    setTogglingId(adminId);
    try {
      await api.patch(`/api/oversight/admins/${adminId}/status`, { isActive: !currentActive });
      fetchOverview();
    } catch (err) {
      await showAlert({
        title: 'Admin Update Failed',
        message: err.response?.data?.error?.message || 'Failed to update admin status.',
        variant: 'danger',
      });
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  const summary = data?.summary || {};
  const admins = data?.admins || [];

  const filteredAdmins = admins.filter((a) => {
    if (adminFilter === 'mine' && !a.createdByMe) return false;
    if (adminFilter === 'active' && !a.isActive) return false;
    if (adminFilter === 'inactive' && a.isActive) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        (a.name || '').toLowerCase().includes(term) ||
        (a.phone || '').toLowerCase().includes(term) ||
        (a.zone?.name || '').toLowerCase().includes(term)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={initialView === 'admins' ? 'Zone Admins & Work Records' : 'Super Admin Command Center'}
        subtitle="Global oversight of Zone Admins, Volunteers, solved cases, and emergency resolution across Nashik."
        backTo="/superadmin"
        showBack={initialView === 'admins'}
        actions={
          <>
            <Link to="/superadmin/provision-admin">
              <Button size="sm" className="gap-1.5">
                <UserPlus className="w-4 h-4" /> Create Zone Admin
              </Button>
            </Link>
            <Link to="/superadmin/tasks">
              <Button variant="outline" size="sm" className="gap-1.5">
                <ClipboardList className="w-4 h-4" /> Assign Tasks
              </Button>
            </Link>
            <Link to="/superadmin/broadcast">
              <Button variant="danger" size="sm" className="gap-1.5">
                <Siren className="w-4 h-4" /> Alert Visitors
              </Button>
            </Link>
            <Link to="/superadmin/audit-logs">
              <Button variant="outline" size="sm" className="gap-1.5">
                <FileText className="w-4 h-4" /> Audit Logs
              </Button>
            </Link>
            <Link to="/superadmin/config">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Sliders className="w-4 h-4" /> Config
              </Button>
            </Link>
          </>
        }
      />

      {error && (
        <div className="p-4 rounded-lg bg-status-sos/10 border border-status-sos/30 text-status-sos text-sm">
          {error}
        </div>
      )}

      {/* Global KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="bg-bg-panel border-border-color">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Zone Admins</p>
            <p className="text-2xl font-bold text-brand-maroon mt-1 tabular-nums">{summary.totalAdmins || 0}</p>
            <p className="text-[11px] text-text-muted mt-0.5">{summary.createdUnderMe || 0} created by you</p>
          </CardContent>
        </Card>

        <Card className="bg-bg-panel border-border-color">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Volunteers</p>
            <p className="text-2xl font-bold text-brand-maroon mt-1 tabular-nums">{summary.totalVolunteers || 0}</p>
            <p className="text-[11px] text-text-muted mt-0.5">Across {summary.totalZones || 0} zones</p>
          </CardContent>
        </Card>

        <Card className="bg-bg-panel border-border-color">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Cases Solved</p>
            <p className="text-2xl font-bold text-status-success mt-1 tabular-nums">{summary.casesSolved || 0}</p>
            <p className="text-[11px] text-text-muted mt-0.5">{summary.activeCases || 0} active now</p>
          </CardContent>
        </Card>

        <Card className="bg-bg-panel border-border-color">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">SOS Solved</p>
            <p className="text-2xl font-bold text-brand-teal mt-1 tabular-nums">{summary.sosSolved || 0}</p>
            <p className="text-[11px] text-text-muted mt-0.5">{summary.totalSos || 0} total SOS</p>
          </CardContent>
        </Card>

        <Card className="bg-bg-panel border-border-color">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Open Reports</p>
            <p className="text-2xl font-bold text-brand-saffron mt-1 tabular-nums">{summary.openReports || 0}</p>
            <p className="text-[11px] text-text-muted mt-0.5">Volunteer conduct</p>
          </CardContent>
        </Card>

        <Card className="bg-bg-panel border-border-color">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Sectors / Zones</p>
            <p className="text-2xl font-bold text-accent-gold mt-1 tabular-nums">{summary.totalZones || 0}</p>
            <p className="text-[11px] text-text-muted mt-0.5">Nashik Mela Grid</p>
          </CardContent>
        </Card>
      </div>

      {/* Admins Filter + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: `All Admins (${admins.length})` },
            { key: 'mine', label: `Created Under Me (${summary.createdUnderMe || 0})` },
            { key: 'active', label: 'Active' },
            { key: 'inactive', label: 'Deactivated' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setAdminFilter(tab.key)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                adminFilter === tab.key
                  ? 'bg-brand-maroon text-white'
                  : 'bg-white border border-border-color text-text-primary hover:bg-amber-50'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter admin, phone, zone..."
            className="pl-9 bg-white text-xs"
          />
        </div>
      </div>

      {/* Zone Admins Directory & Performance Cards */}
      {filteredAdmins.length === 0 ? (
        <Card className="bg-bg-panel border-dashed p-10 text-center">
          <ShieldCheck className="w-10 h-10 text-text-muted mx-auto mb-2 opacity-40" />
          <p className="font-semibold text-text-primary">No Zone Admins match this filter</p>
          <Link to="/superadmin/provision-admin" className="inline-block mt-3">
            <Button size="sm">Create Zone Admin</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredAdmins.map((admin) => (
            <Card key={admin._id} className="bg-bg-panel border-border-color overflow-hidden flex flex-col">
              <div className="px-5 py-3 bg-brand-kumkum text-amber-50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-serif font-bold text-base text-white truncate">{admin.name}</h3>
                    {admin.createdByMe && (
                      <span className="text-[10px] font-mono bg-accent-gold text-brand-kumkum px-2 py-0.5 rounded font-bold">
                        CREATED BY YOU
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-amber-200/80 font-mono mt-0.5">
                    {admin.phone} • {admin.department}
                  </p>
                </div>
                <span
                  className={cn(
                    'text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold shrink-0',
                    admin.isActive ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30' : 'bg-red-500/20 text-red-200 border border-red-400/30'
                  )}
                >
                  {admin.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <CardContent className="p-5 space-y-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-brand-maroon">
                    <MapPin className="w-3.5 h-3.5 text-brand-saffron" />
                    {admin.zone?.name || 'No Zone Assigned'}
                  </span>
                  <span className="text-text-muted">
                    Created by: <strong>{admin.createdBy?.name || 'System Seed'}</strong>
                  </span>
                </div>

                {/* Admin + Team Work Stats */}
                <div className="grid grid-cols-4 gap-2 bg-bg-base p-3 rounded-lg border border-border-color text-center">
                  <div>
                    <p className="text-[10px] font-mono uppercase text-text-muted">Volunteers</p>
                    <p className="text-lg font-bold text-brand-maroon tabular-nums">{admin.volunteerCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-text-muted">Cases Solved</p>
                    <p className="text-lg font-bold text-status-success tabular-nums">
                      {(admin.ownMetrics?.casesSolved || 0) + (admin.teamStats?.casesSolved || 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-text-muted">SOS Solved</p>
                    <p className="text-lg font-bold text-brand-teal tabular-nums">
                      {(admin.ownMetrics?.sosSolved || 0) + (admin.teamStats?.sosSolved || 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-text-muted">QR / Found</p>
                    <p className="text-lg font-bold text-brand-saffron tabular-nums">
                      {(admin.teamStats?.qrScans || 0) + (admin.teamStats?.foundPersons || 0)}
                    </p>
                  </div>
                </div>

                {/* Volunteers Working Under This Admin */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> Volunteers Working Under Admin
                  </p>
                  {admin.volunteersPreview?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {admin.volunteersPreview.map((v) => (
                        <Link
                          key={v._id}
                          to={`/admin/volunteers/${v._id}`}
                          className="text-xs px-2.5 py-1 rounded-full bg-white border border-border-color hover:border-brand-maroon text-text-primary transition-colors"
                        >
                          {v.name}
                        </Link>
                      ))}
                      {admin.volunteerCount > admin.volunteersPreview.length && (
                        <span className="text-xs px-2 py-1 text-text-muted">
                          +{admin.volunteerCount - admin.volunteersPreview.length} more
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted italic">No volunteers assigned under this admin yet.</p>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 mt-auto border-t border-border-color flex items-center gap-2">
                  <Link to={`/superadmin/admins/${admin._id}`} className="flex-1">
                    <Button className="w-full gap-1.5 text-xs">
                      <Eye className="w-3.5 h-3.5" /> View All Records & Team
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={togglingId === admin._id}
                    onClick={() => handleToggleAdminStatus(admin._id, admin.isActive)}
                    className={cn(
                      'gap-1 text-xs',
                      admin.isActive ? 'text-status-sos border-red-200 hover:bg-red-50' : 'text-status-success border-emerald-200 hover:bg-emerald-50'
                    )}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {admin.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
