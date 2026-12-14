import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { getPhotoUrl, cn } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/Card';
import PageHeader from '../../components/common/PageHeader';
import { Button } from '../../components/ui/Button';
import { Loader2, AlertCircle, Search, CheckCircle, ClipboardList, Play, CheckCircle2 } from 'lucide-react';
import { showAlert, showPrompt } from '../../store/useModalStore';

export default function VolunteerTasks() {
  const { token } = useAuthStore();
  const [tasks, setTasks] = useState({ sosCases: [], lostPersonCases: [], assignedTasks: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/api/volunteers/tasks');
      setTasks({
        sosCases: res.data?.sosCases || [],
        lostPersonCases: res.data?.lostPersonCases || [],
        assignedTasks: res.data?.assignedTasks || [],
      });
    } catch {
      setError('Failed to fetch tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleUpdateTaskStatus = async (taskId, status) => {
    let completionNotes;
    if (status === 'completed') {
      const note = await showPrompt({
        title: 'Complete Task',
        message: 'Add optional completion notes for this field assignment:',
        placeholder: 'Completed on field',
        defaultValue: 'Completed on field',
        confirmText: 'Mark Completed',
      });
      if (note === null) return;
      completionNotes = note;
    }

    try {
      await api.patch(`/api/tasks/${taskId}/status`, { status, completionNotes });
      fetchTasks();
    } catch (err) {
      await showAlert({
        title: 'Update Failed',
        message: err.response?.data?.error?.message || 'Failed to update task.',
        variant: 'danger',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  const sosList = tasks.sosCases || [];
  const lostList = tasks.lostPersonCases || [];
  const assignedList = tasks.assignedTasks || [];
  const activeAssigned = assignedList.filter((t) => t.status !== 'completed');
  const totalTasks = sosList.length + lostList.length + activeAssigned.length;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      <PageHeader
        title="My Active Tasks"
        subtitle="Supervisor assignments, assigned emergencies, and zone lost-person cases."
        backTo="/volunteer"
        actions={
          <div className="bg-brand-maroon/10 text-brand-maroon font-bold text-xs px-3 py-1.5 rounded">
            {totalTasks} ACTIVE
          </div>
        }
      />

      {error && (
        <div className="p-4 bg-status-sos/10 text-status-sos rounded-md text-sm border border-status-sos/20">
          {error}
        </div>
      )}

      {sosList.length === 0 && lostList.length === 0 && assignedList.length === 0 ? (
        <div className="p-12 text-center rounded-lg border border-dashed border-border-color bg-white">
          <CheckCircle className="w-12 h-12 text-status-success mx-auto mb-3 opacity-50" />
          <p className="text-text-muted font-mono uppercase tracking-wider text-sm">No Active Tasks</p>
          <p className="text-xs text-text-muted mt-2">Stand by for command center dispatch.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Supervisor-Assigned Tasks */}
          {assignedList.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-brand-maroon" /> Assigned Tasks ({activeAssigned.length} open)
              </h2>
              {assignedList.map((task) => (
                <Card key={task._id} className="bg-white border border-border-color overflow-hidden">
                  <div
                    className={cn(
                      'px-4 py-2 text-xs font-bold uppercase tracking-wider flex justify-between text-white',
                      task.status === 'completed'
                        ? 'bg-emerald-600'
                        : task.priority === 'critical'
                          ? 'bg-status-sos'
                          : 'bg-brand-maroon'
                    )}
                  >
                    <span>
                      {task.priority} priority • {task.status.replace('_', ' ')}
                    </span>
                    <span>From: {task.assignedBy?.name || task.assignedBy?.role}</span>
                  </div>
                  <CardContent className="p-4 space-y-2.5">
                    <p className="font-bold text-base text-text-primary">{task.title}</p>
                    {task.description && <p className="text-xs text-text-muted">{task.description}</p>}
                    {task.completionNotes && (
                      <p className="text-xs bg-emerald-50 text-emerald-800 p-2 rounded border border-emerald-200">
                        Completed: {task.completionNotes}
                      </p>
                    )}

                    {task.status !== 'completed' && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-border-color">
                        {task.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUpdateTaskStatus(task._id, 'in_progress')}
                            className="gap-1 text-xs"
                          >
                            <Play className="w-3.5 h-3.5" /> Start Task
                          </Button>
                        )}
                        <Button
                          size="sm"
                          onClick={() => handleUpdateTaskStatus(task._id, 'completed')}
                          className="gap-1 text-xs bg-status-success hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* SOS Tasks */}
          {sosList.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-status-sos" /> Assigned Emergencies
              </h2>
              {sosList.map((sos) => (
                <Card key={sos._id} className="border-2 border-status-sos/50 bg-white">
                  <div className="bg-status-sos text-white text-xs font-bold uppercase tracking-widest px-4 py-2 flex justify-between">
                    <span>{sos.type}</span>
                    <span>{new Date(sos.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <CardContent className="p-4">
                    <p className="font-bold">{sos.zoneId?.name || sos.zoneId}</p>
                    <p className="text-sm text-text-muted mt-1">Reported by: {sos.raisedBy?.name}</p>
                    <Link to="/volunteer/sos">
                      <Button className="w-full mt-4 bg-status-sos hover:bg-red-700 text-white font-bold">
                        Manage in SOS Dispatch
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Lost Person Tasks */}
          {lostList.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Search className="w-5 h-5 text-accent-gold" /> Lost Persons in Zone
              </h2>
              {lostList.map((c) => {
                const displayName = c.name || c.familyMemberId?.name || 'Unknown Person';
                const displayAge = c.age ?? c.familyMemberId?.age ?? 'N/A';
                const displayGender = c.gender || c.familyMemberId?.gender || '';
                const rawPhoto =
                  c.referenceImage ||
                  c.familyMemberId?.referenceImage ||
                  (c.photoId ? `/api/photos/${c.photoId._id || c.photoId}` : null);
                const photoSrc = getPhotoUrl(rawPhoto, token);

                return (
                  <Card key={c._id} className="border-2 border-accent-gold/50 bg-white">
                    <div className="bg-accent-gold text-brand-kumkum text-xs font-bold uppercase tracking-widest px-4 py-2 flex justify-between">
                      <span>{(c.status || 'MATCH FOUND').replace(/_/g, ' ')}</span>
                      <span>{new Date(c.matchedAt || c.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <CardContent className="p-4 flex gap-4">
                      <div className="w-20 h-20 bg-gray-100 shrink-0 rounded overflow-hidden">
                        {photoSrc ? (
                          <img src={photoSrc} alt="Ref" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-text-muted bg-gray-200">
                            No Image
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-lg">{displayName}</p>
                        <p className="text-sm text-text-muted">
                          Age: {displayAge} {displayGender ? `• ${displayGender}` : ''}
                        </p>
                        <Link to="/volunteer/cases">
                          <Button variant="outline" size="sm" className="w-full mt-2 font-bold">
                            View in Cases
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
