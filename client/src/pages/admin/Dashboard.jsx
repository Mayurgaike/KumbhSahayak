import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { socket } from '../../lib/socket';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import {
  Loader2,
  Users,
  AlertTriangle,
  Map,
  ShieldAlert,
  UserPlus,
  MessageSquare,
  Eye,
  Camera,
  ClipboardList,
  Siren,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const getDensityStyles = (level) => {
  switch (level?.toLowerCase()) {
    case 'critical':
    case 'high':
      return 'bg-red-50 text-status-high border-red-300';
    case 'medium':
      return 'bg-amber-50 text-status-medium border-amber-300';
    default:
      return 'bg-emerald-50 text-status-low border-emerald-300';
  }
};

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const [zones, setZones] = useState([]);
  const [oversight, setOversight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeAlert, setActiveAlert] = useState(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [zonesRes, oversightRes] = await Promise.all([
          api.get('/api/zones/status'),
          api.get('/api/oversight/admin-overview'),
        ]);
        setZones(zonesRes.data.zones || []);
        setOversight(oversightRes.data?.data || oversightRes.data);
      } catch (err) {
        console.error('Failed to load Zone Admin dashboard data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();

    const handleZoneUpdate = (payload) => {
      setZones((prev) =>
        prev.map((zone) =>
          zone._id === payload.zoneId
            ? { ...zone, currentDensity: payload.densityLevel, currentHeadcount: payload.peopleCount }
            : zone
        )
      );
    };

    const handleAlert = (payload) => {
      setActiveAlert(payload);
      setTimeout(() => setActiveAlert(null), 10000);
    };

    socket.on('zone:status', handleZoneUpdate);
    socket.on('alert:zone', handleAlert);

    return () => {
      socket.off('zone:status', handleZoneUpdate);
      socket.off('alert:zone', handleAlert);
    };
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  const summary = oversight?.summary || {};
  const volunteers = oversight?.volunteers || [];

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Zone Admin Command Center"
        subtitle={`Zone: ${summary.zoneName || 'Assigned Sector'} • Manage field volunteers, track solved work, and monitor crowd telemetry.`}
        showBack={false}
        actions={
          <>
            <Link to="/admin/provision-volunteer">
              <Button size="sm" className="gap-1.5">
                <UserPlus className="w-4 h-4" /> Add Volunteer
              </Button>
            </Link>
            <Link to="/admin/tasks">
              <Button variant="outline" size="sm" className="gap-1.5">
                <ClipboardList className="w-4 h-4" /> Assign Tasks
              </Button>
            </Link>
            <Link to="/admin/broadcast">
              <Button variant="danger" size="sm" className="gap-1.5">
                <Siren className="w-4 h-4" /> Alert Visitors
              </Button>
            </Link>
            <Link to="/admin/volunteers">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Users className="w-4 h-4" /> All Volunteer Records
              </Button>
            </Link>
          </>
        }
      />

      {activeAlert && (
        <div className="bg-status-sos text-white p-4 rounded-lg shadow-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 animate-pulse" />
          <div>
            <h3 className="font-bold uppercase text-sm text-white">High Density Alert</h3>
            <p className="text-xs mt-0.5">
              {activeAlert.message} (Zone ID: {activeAlert.zoneId}) • Headcount: {activeAlert.peopleCount}
            </p>
          </div>
        </div>
      )}

      {/* Volunteer & Zone Work KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Volunteers</p>
            <p className="text-2xl font-bold text-brand-maroon mt-1 tabular-nums">{summary.totalVolunteers || 0}</p>
            <p className="text-[11px] text-text-muted">{summary.activeVolunteers || 0} active</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">QR Scans</p>
            <p className="text-2xl font-bold text-brand-maroon mt-1 tabular-nums">{summary.totalQrScans || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Found Reg.</p>
            <p className="text-2xl font-bold text-brand-saffron mt-1 tabular-nums">{summary.totalFoundRegistered || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Cases Solved</p>
            <p className="text-2xl font-bold text-status-success mt-1 tabular-nums">{summary.totalCasesSolved || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">SOS Solved</p>
            <p className="text-2xl font-bold text-brand-teal mt-1 tabular-nums">{summary.totalSosSolved || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-bg-panel">
          <CardContent className="p-4">
            <p className="text-[11px] font-mono uppercase text-text-muted">Open Reports</p>
            <p className="text-2xl font-bold text-status-sos mt-1 tabular-nums">{summary.openReports || 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Volunteers Working Under This Admin */}
      <Card className="bg-bg-panel">
        <CardHeader className="border-b border-border-color pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-maroon" /> Volunteers Working Under You ({volunteers.length})
          </CardTitle>
          <Link to="/admin/volunteers" className="text-xs font-semibold text-brand-maroon hover:underline">
            View Full Directory →
          </Link>
        </CardHeader>
        <CardContent className="p-4">
          {volunteers.length === 0 ? (
            <div className="text-center py-6 space-y-2">
              <p className="text-sm text-text-muted">No volunteers assigned to your zone yet.</p>
              <Link to="/admin/provision-volunteer">
                <Button size="sm">Provision First Volunteer</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {volunteers.slice(0, 6).map((v) => (
                <div key={v._id} className="p-3.5 rounded-lg border border-border-color bg-white flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-bold text-text-primary">{v.name}</p>
                        <p className="text-xs font-mono text-text-muted">{v.phone}</p>
                      </div>
                      <span
                        className={cn(
                          'text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold',
                          v.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        )}
                      >
                        {v.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-3 text-center bg-bg-base p-2 rounded text-[11px]">
                      <div>
                        <span className="text-text-muted block">QR</span>
                        <strong className="tabular-nums">{v.metrics?.qrScansTotal || 0}</strong>
                      </div>
                      <div>
                        <span className="text-text-muted block">Cases</span>
                        <strong className="tabular-nums text-status-success">{v.metrics?.casesSolved || 0}</strong>
                      </div>
                      <div>
                        <span className="text-text-muted block">SOS</span>
                        <strong className="tabular-nums">{v.metrics?.sosSolved || 0}</strong>
                      </div>
                    </div>
                  </div>
                  <Link to={`/admin/volunteers/${v._id}`}>
                    <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                      <Eye className="w-3.5 h-3.5" /> View Work Record
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Live Zone Crowd Telemetry */}
      <div className="space-y-3">
        <h2 className="text-lg font-serif font-bold text-brand-maroon">Live Sector Crowd Telemetry</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {zones.map((zone) => (
            <Card key={zone._id} className={cn('border-2 transition-all', getDensityStyles(zone.currentDensity))}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold flex items-center justify-between text-text-primary">
                  <span>{zone.name}</span>
                  <Map className="w-4 h-4 opacity-60" />
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2 flex justify-between items-end">
                <div>
                  <p className="text-[10px] font-mono uppercase opacity-70">Density</p>
                  <p className="text-base font-bold uppercase">{zone.currentDensity || 'low'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-mono uppercase opacity-70">Headcount</p>
                  <p className="text-2xl font-mono font-bold tabular-nums">{zone.currentHeadcount || 0}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick Operations */}
      <div className="border-t border-border-color pt-5">
        <h2 className="text-lg font-serif font-bold text-brand-maroon mb-3">Quick Operations</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Link to="/admin/cases">
            <Button variant="outline" className="w-full h-14 justify-start gap-2.5 bg-white">
              <AlertTriangle className="w-4 h-4 text-accent-gold" />
              <span className="text-xs font-bold">Lost Cases</span>
            </Button>
          </Link>
          <Link to="/volunteer/found-person">
            <Button variant="outline" className="w-full h-14 justify-start gap-2.5 bg-white">
              <Camera className="w-4 h-4 text-brand-saffron" />
              <span className="text-xs font-bold">Report Found</span>
            </Button>
          </Link>
          <Link to="/admin/sos">
            <Button variant="outline" className="w-full h-14 justify-start gap-2.5 bg-white">
              <ShieldAlert className="w-4 h-4 text-status-sos" />
              <span className="text-xs font-bold">SOS Dispatch</span>
            </Button>
          </Link>
          <Link to="/admin/chat">
            <Button variant="outline" className="w-full h-14 justify-start gap-2.5 bg-white">
              <MessageSquare className="w-4 h-4 text-brand-maroon" />
              <span className="text-xs font-bold">Zone Comms</span>
            </Button>
          </Link>
          <Link to="/navigation">
            <Button variant="outline" className="w-full h-14 justify-start gap-2.5 bg-white">
              <Map className="w-4 h-4 text-brand-teal" />
              <span className="text-xs font-bold">Crowd Map</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
