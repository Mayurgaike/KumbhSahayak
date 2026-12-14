import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loader2, AlertTriangle, HeartPulse, ShieldAlert, CheckCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { socket } from '../../lib/socket';
import { showAlert } from '../../store/useModalStore';

const getSOSIcon = (type) => {
  switch (type) {
    case 'medical': return <HeartPulse className="w-5 h-5" />;
    case 'police':
    case 'police/security': return <ShieldAlert className="w-5 h-5" />;
    default: return <AlertTriangle className="w-5 h-5" />;
  }
};

const getSOSStyles = (type) => {
  switch (type) {
    case 'medical': return { border: 'border-red-400', headerBg: 'bg-red-700 text-white' };
    case 'police':
    case 'police/security': return { border: 'border-blue-400', headerBg: 'bg-blue-700 text-white' };
    case 'mass-incident': return { border: 'border-red-700', headerBg: 'bg-brand-kumkum text-amber-300' };
    default: return { border: 'border-red-400', headerBg: 'bg-red-700 text-white' };
  }
};

export default function SOSDashboard() {
  const { user } = useAuthStore();
  const [sosList, setSosList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSOS = async () => {
    try {
      const res = await api.get('/api/sos');
      setSosList(res.data.sos || []);
    } catch {
      setError('Failed to fetch emergencies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSOS();
    const handleNewSOS = () => fetchSOS();
    socket.on('sos:new', handleNewSOS);
    return () => socket.off('sos:new', handleNewSOS);
  }, []);

  const handleAssign = async (id) => {
    try {
      await api.patch(`/api/sos/${id}/assign`);
      fetchSOS();
    } catch (err) {
      await showAlert({
        title: 'Assign Failed',
        message: err.response?.data?.error?.message || 'Failed to assign SOS.',
        variant: 'danger',
      });
    }
  };

  const handleResolve = async (id) => {
    try {
      await api.patch(`/api/sos/${id}/resolve`);
      fetchSOS();
    } catch (err) {
      await showAlert({
        title: 'Resolve Failed',
        message: err.response?.data?.error?.message || 'Failed to resolve SOS.',
        variant: 'danger',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-status-sos" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="SOS Dispatch"
        subtitle="Live emergency feed across Mela sectors"
        backTo={getRoleHomePath(user?.role)}
        actions={
          <div className="flex items-center gap-2 text-xs font-mono bg-status-sos/10 text-status-sos px-3 py-1.5 rounded border border-status-sos/20">
            <div className="w-2 h-2 rounded-full bg-status-sos animate-pulse" />
            {sosList.length} ACTIVE
          </div>
        }
      />

      {error && (
        <div className="p-4 bg-status-sos/10 text-status-sos rounded-md text-sm border border-status-sos/20">
          {error}
        </div>
      )}

      {sosList.length === 0 ? (
        <div className="p-12 text-center rounded-lg border border-dashed border-border-color bg-bg-panel">
          <CheckCircle className="w-12 h-12 text-status-success mx-auto mb-3 opacity-50" />
          <p className="text-text-muted font-mono uppercase tracking-wider text-sm">No Active Emergencies</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {sosList.map((sos) => {
            const styles = getSOSStyles(sos.type);
            return (
              <Card key={sos._id} className={cn('border-2 overflow-hidden flex flex-col bg-white', styles.border)}>
                <div className={cn('px-4 py-3 flex justify-between items-center font-bold uppercase tracking-wider text-xs', styles.headerBg)}>
                  <span className="flex items-center gap-2">
                    {getSOSIcon(sos.type)}
                    {sos.type}
                  </span>
                  <span className="opacity-85 font-mono">{new Date(sos.createdAt).toLocaleTimeString()}</span>
                </div>

                <CardContent className="p-5 flex-1 flex flex-col space-y-3">
                  <div>
                    <p className="text-[11px] uppercase font-bold text-text-muted">Location</p>
                    <p className="text-base font-bold text-text-primary">{sos.zoneId?.name || sos.zoneId}</p>
                  </div>

                  <div>
                    <p className="text-[11px] uppercase font-bold text-text-muted">Reported By</p>
                    <p className="font-mono text-xs text-text-primary">
                      {sos.raisedBy?.name} ({sos.raisedBy?.phone})
                    </p>
                  </div>

                  <div className="mt-auto pt-3 border-t border-border-color space-y-2">
                    {sos.status === 'open' ? (
                      <Button
                        onClick={() => handleAssign(sos._id)}
                        className="w-full font-bold uppercase tracking-wider bg-status-sos hover:bg-red-700 text-white text-xs"
                      >
                        Claim / Assign to Me
                      </Button>
                    ) : (
                      <div className="bg-emerald-50 p-2.5 rounded text-center border border-emerald-200">
                        <p className="text-[11px] uppercase font-bold text-emerald-700">
                          Responding: {sos.assignedTo?.name || 'Assigned'}
                        </p>
                      </div>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => handleResolve(sos._id)}
                      className="w-full text-xs font-bold border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                    >
                      Mark SOS Resolved
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
