import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import useNotificationStore from '../../store/useNotificationStore';
import { socket, connectSocket, joinRoom } from '../../lib/socket';
import { startSiren, stopSiren, playChimeOnce } from '../../lib/siren';
import { AlertCircle, X, Volume2, VolumeX, ClipboardList, Siren } from 'lucide-react';

export default function SocketManager({ children }) {
  const { user, isAuthenticated } = useAuthStore();
  const setNotifications = useNotificationStore((s) => s.setNotifications);
  const addNotification = useNotificationStore((s) => s.addNotification);
  const [matchAlert, setMatchAlert] = useState(null);
  const [sosAlert, setSosAlert] = useState(null);
  const [emergencyBroadcast, setEmergencyBroadcast] = useState(null);
  const [sirenPlaying, setSirenPlaying] = useState(false);
  const [taskToast, setTaskToast] = useState(null);

  const triggerBroadcastModal = async (payload) => {
    const dismissed = JSON.parse(sessionStorage.getItem('dismissed_broadcasts') || '[]');
    if (dismissed.includes(payload._id)) return;

    setEmergencyBroadcast(payload);

    if (payload.playSiren !== false) {
      const started = await startSiren();
      setSirenPlaying(started);
    }

    // Native browser notification if available & granted
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`KumbhSahayak Emergency: ${payload.title}`, {
          body: payload.message,
        });
      } catch {
        // Ignore browser notification restrictions
      }
    }
  };

  const handleDismissBroadcast = () => {
    stopSiren();
    setSirenPlaying(false);
    if (emergencyBroadcast?._id) {
      const dismissed = JSON.parse(sessionStorage.getItem('dismissed_broadcasts') || '[]');
      if (!dismissed.includes(emergencyBroadcast._id)) {
        dismissed.push(emergencyBroadcast._id);
        sessionStorage.setItem('dismissed_broadcasts', JSON.stringify(dismissed));
      }
    }
    setEmergencyBroadcast(null);
  };

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    connectSocket();

    const userId = user._id || user.id;
    // Always join personal user room (for task assignments & personal alerts)
    if (userId) {
      joinRoom('user', { userId, role: user.role });
    }

    if (user.role === 'superadmin') {
      joinRoom('superadmin');
    } else if (user.role === 'admin' && user.zoneId) {
      joinRoom('zone', { role: 'admin', zoneId: user.zoneId, department: 'security' });
    } else if (user.role === 'volunteer' && user.zoneId) {
      joinRoom('zone', { role: 'volunteer', zoneId: user.zoneId, department: 'field' });
    }

    // Hydrate notifications bell for all authenticated roles
    api
      .get('/api/alerts/notifications')
      .then((res) => {
        const list = res.data?.data?.notifications || [];
        setNotifications(Array.isArray(list) ? list : []);
      })
      .catch(() => {});

    // Check active broadcasts on load for Visitors
    if (user.role === 'visitor') {
      api
        .get('/api/alerts/active')
        .then((res) => {
          const list = res.data?.data?.broadcasts || res.data?.broadcasts || [];
          const matching = list.find((b) => !b.zoneId || true);
          if (matching) {
            triggerBroadcastModal({
              ...matching,
              zoneName: matching.zoneId?.name || 'All Mela Sectors',
            });
          }
        })
        .catch(() => {});
    }

    const handleMatchAlert = (payload) => {
      setMatchAlert(payload);
      addNotification({
        id: `match-live-${payload.caseId || Date.now()}`,
        type: 'match',
        title: 'Potential Family Match Found',
        message: payload.message || `Volunteer reported a possible match for ${payload.personName || 'your member'}.`,
        timestamp: new Date().toISOString(),
        link: '/visitor',
      });
    };

    const handleSosAlert = (payload) => {
      setSosAlert(payload);
      addNotification({
        id: `sos-live-${payload.sos?._id || Date.now()}`,
        type: 'sos',
        title: `New SOS: ${(payload.sos?.type || 'Emergency').toUpperCase()}`,
        message: `Emergency SOS reported${payload.sos?.zoneId?.name ? ` in ${payload.sos.zoneId.name}` : ''}.`,
        timestamp: new Date().toISOString(),
        link: user.role === 'volunteer' ? '/volunteer/sos' : '/admin/sos',
      });
    };

    const handleEmergencyBroadcast = (payload) => {
      addNotification({
        id: `broadcast-${payload._id || Date.now()}`,
        type: 'broadcast',
        title: payload.title || 'Emergency Broadcast',
        message: payload.message || 'Sector emergency alert issued.',
        timestamp: payload.createdAt || new Date().toISOString(),
        link: user.role === 'visitor' ? '/visitor' : user.role === 'volunteer' ? '/volunteer/broadcast' : user.role === 'admin' ? '/admin/broadcast' : '/superadmin/broadcast',
      });

      // Deliver siren/alert modal to Visitors (and skip blasting the issuer)
      if (user.role === 'visitor' || String(payload.issuedById) !== String(userId)) {
        if (user.role === 'visitor') {
          triggerBroadcastModal(payload);
        }
      }
    };

    const handleEmergencyCleared = ({ broadcastId }) => {
      setEmergencyBroadcast((prev) => {
        if (prev && String(prev._id) === String(broadcastId)) {
          stopSiren();
          setSirenPlaying(false);
          return null;
        }
        return prev;
      });
    };

    const handleTaskAssigned = (payload) => {
      playChimeOnce();
      setTaskToast(payload.task);
      addNotification({
        id: `task-${payload.task?._id || Date.now()}`,
        type: 'task',
        title: `New Task: ${payload.task?.title || 'Field Assignment'}`,
        message: payload.task?.description || 'You have received a new task assignment.',
        timestamp: payload.task?.createdAt || new Date().toISOString(),
        link: user.role === 'volunteer' ? '/volunteer/tasks' : user.role === 'admin' ? '/admin/tasks' : '/superadmin/tasks',
      });
    };

    socket.on('alert:match', handleMatchAlert);
    socket.on('sos:new', handleSosAlert);
    socket.on('emergency:broadcast', handleEmergencyBroadcast);
    socket.on('emergency:cleared', handleEmergencyCleared);
    socket.on('task:assigned', handleTaskAssigned);

    return () => {
      socket.off('alert:match', handleMatchAlert);
      socket.off('sos:new', handleSosAlert);
      socket.off('emergency:broadcast', handleEmergencyBroadcast);
      socket.off('emergency:cleared', handleEmergencyCleared);
      socket.off('task:assigned', handleTaskAssigned);
      stopSiren();
    };
  }, [isAuthenticated, user]);

  return (
    <>
      {children}

      {/* Management-Triggered Emergency Siren Broadcast Modal for Visitors */}
      {emergencyBroadcast && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl border-4 border-status-sos max-w-md w-full overflow-hidden">
            <div className="bg-status-sos text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Siren className="w-7 h-7 animate-bounce" />
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-90">
                    {emergencyBroadcast.severity || 'CRITICAL'} PUBLIC ALERT
                  </p>
                  <h2 className="text-lg font-serif font-bold text-white leading-tight">
                    {emergencyBroadcast.title}
                  </h2>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm sm:text-base font-medium text-text-primary leading-relaxed">
                {emergencyBroadcast.message}
              </p>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs space-y-1 text-red-900">
                <p>
                  <strong>Sector:</strong> {emergencyBroadcast.zoneName || 'All Mela Sectors'}
                </p>
                <p>
                  <strong>Issued By:</strong> {emergencyBroadcast.issuedByName || 'Kumbh Control Room'} (
                  {emergencyBroadcast.issuedByRole})
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                {!sirenPlaying && emergencyBroadcast.playSiren !== false ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await startSiren();
                      setSirenPlaying(ok);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-bold py-2.5 px-4 rounded-lg text-xs uppercase cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Play Alert Siren
                  </button>
                ) : sirenPlaying ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopSiren();
                      setSirenPlaying(false);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-text-primary font-bold py-2.5 px-4 rounded-lg text-xs uppercase cursor-pointer"
                  >
                    <VolumeX className="w-4 h-4" /> Mute Siren
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleDismissBroadcast}
                  className="flex-1 bg-brand-maroon hover:bg-brand-kumkum text-white font-bold py-2.5 px-4 rounded-lg text-xs uppercase tracking-wider cursor-pointer"
                >
                  Acknowledge & Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-Time Task Assigned Toast (Admins & Volunteers) */}
      {taskToast && (
        <div className="fixed bottom-5 right-5 z-[65] max-w-sm w-full bg-bg-panel border-2 border-accent-gold rounded-xl shadow-2xl p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-brand-maroon font-bold text-sm">
              <ClipboardList className="w-4 h-4 text-accent-gold" />
              New Task Assigned
            </div>
            <button onClick={() => setTaskToast(null)} className="text-text-muted hover:text-text-primary">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="font-semibold text-sm text-text-primary">{taskToast.title}</p>
          <p className="text-xs text-text-muted">
            From: {taskToast.assignedBy?.name} • Priority: <strong className="uppercase">{taskToast.priority}</strong>
          </p>
          <div className="pt-1">
            <Link
              to={user?.role === 'volunteer' ? '/volunteer/tasks' : '/admin/tasks'}
              onClick={() => setTaskToast(null)}
              className="inline-block text-xs font-bold text-brand-maroon underline"
            >
              Open My Tasks →
            </Link>
          </div>
        </div>
      )}

      {/* Global SOS Alert Modal */}
      {sosAlert && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-2xl border-4 border-status-sos max-w-sm w-full overflow-hidden">
            <div className="bg-status-sos text-white px-4 py-4 flex flex-col items-center justify-center text-center">
              <AlertCircle className="w-12 h-12 mb-2 animate-bounce" />
              <h2 className="text-xl font-black uppercase tracking-widest text-white">SOS Triggered</h2>
            </div>
            <div className="p-6 text-center">
              <p className="text-lg font-bold uppercase tracking-wider mb-1">{sosAlert.type} Emergency</p>
              <p className="text-text-muted mb-6">
                Zone ID: <span className="font-mono text-text-primary">{sosAlert.zoneId}</span>
              </p>
              <button
                onClick={() => setSosAlert(null)}
                className="w-full bg-bg-base border-2 border-border-color px-4 py-3 rounded font-bold hover:bg-gray-100 transition-colors uppercase tracking-wider"
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Match Alert Modal */}
      {matchAlert && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-2xl border-4 border-status-sos max-w-md w-full overflow-hidden">
            <div className="bg-status-sos text-white px-4 py-3 flex justify-between items-center">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
                <AlertCircle className="w-5 h-5 animate-pulse" />
                Match Detected!
              </div>
              <button onClick={() => setMatchAlert(null)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <p className="text-text-primary font-medium mb-3">{matchAlert.message}</p>
              <div className="space-y-1 text-sm text-text-muted">
                <p>
                  Zone ID: <span className="font-mono text-text-primary">{matchAlert.zoneId}</span>
                </p>
                {matchAlert.confidence && (
                  <p>
                    Confidence:{' '}
                    <span className="font-mono text-text-primary">{(matchAlert.confidence * 100).toFixed(1)}%</span>
                  </p>
                )}
                <p>Time: {new Date(matchAlert.timestamp).toLocaleTimeString()}</p>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setMatchAlert(null)}
                  className="bg-bg-base border border-border-color px-4 py-2 rounded font-medium hover:bg-gray-100 transition-colors text-sm"
                >
                  Acknowledge
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
