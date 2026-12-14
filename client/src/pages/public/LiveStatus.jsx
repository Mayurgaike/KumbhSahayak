import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { socket, connectSocket, disconnectSocket } from '../../lib/socket';
import PageHeader, { BackButton } from '../../components/common/PageHeader';
import LanguageToggle from '../../components/common/LanguageToggle';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loader2, Users, AlertTriangle } from 'lucide-react';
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

export default function LiveStatus({ standalone = false }) {
  const { user, isAuthenticated } = useAuthStore();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const res = await api.get('/api/zones/public/status');
        setZones(res.data.zones || []);
      } catch {
        setError('Failed to load live status. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchStatuses();
    connectSocket();

    const handleZoneUpdate = (payload) => {
      setZones((prev) =>
        prev.map((zone) =>
          zone._id === payload.zoneId
            ? { ...zone, currentDensity: payload.densityLevel, currentHeadcount: payload.peopleCount }
            : zone
        )
      );
    };

    socket.on('zone:status', handleZoneUpdate);

    return () => {
      socket.off('zone:status', handleZoneUpdate);
      if (!isAuthenticated) {
        disconnectSocket();
      }
    };
  }, [isAuthenticated]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  const content = (
    <div className="space-y-6 pb-12">
      {!isAuthenticated || standalone ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <BackButton to="/login" />
            <div className="flex items-center gap-2.5">
              <LanguageToggle />
              <Link to="/login">
                <Button size="sm">Sign In</Button>
              </Link>
            </div>
          </div>
          <div className="text-center space-y-2">
            <img src="/logo.png" alt="KumbhSahayak" className="w-14 h-14 mx-auto object-contain" />
            <h1 className="text-3xl font-serif text-brand-maroon tracking-tight">Live Ghat & Sector Crowd Status</h1>
            <p className="text-sm text-text-muted">Real-time density updates across Nashik Simhastha 2027–28.</p>
          </div>
        </>
      ) : (
        <PageHeader
          title="Live Ghat & Sector Crowd Status"
          subtitle="Real-time density updates across Nashik Simhastha 2027–28."
          backTo={getRoleHomePath(user?.role)}
          actions={
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider rounded-full border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Updates Active
            </div>
          }
        />
      )}

      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-md text-sm text-center">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {zones.map((zone) => (
          <Card key={zone._id} className={cn('border-2 transition-colors', getDensityStyles(zone.currentDensity))}>
            <CardContent className="p-5">
              <h3 className="text-lg font-bold text-text-primary">{zone.name}</h3>
              <div className="flex items-center justify-between mt-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  {zone.currentDensity === 'critical' || zone.currentDensity === 'high' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <Users className="w-4 h-4" />
                  )}
                  {zone.currentDensity || 'Low'} Density
                </div>
                <div className="text-2xl font-mono font-bold tabular-nums">{zone.currentHeadcount || 0}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  if (!isAuthenticated || standalone) {
    return (
      <div className="min-h-screen bg-bg-base">
        <div className="max-w-5xl mx-auto px-4 py-6">{content}</div>
      </div>
    );
  }

  return content;
}
