import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, ClipboardList, Send, CheckCircle2, Clock, Play } from 'lucide-react';
import { cn } from '../../lib/utils';
import { showAlert, showPrompt } from '../../store/useModalStore';

const PRIORITY_BADGE = {
  low: 'bg-gray-100 text-gray-700',
  medium: 'bg-blue-100 text-blue-800',
  high: 'bg-amber-100 text-amber-900',
  critical: 'bg-red-100 text-status-sos font-bold',
};

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-900',
  in_progress: 'bg-blue-100 text-blue-800',
  completed: 'bg-emerald-100 text-emerald-800',
};

export default function TaskManagement() {
  const { user } = useAuthStore();
  const isSuperAdmin = user?.role === 'superadmin';
  const myId = user?._id || user?.id;

  const [tasks, setTasks] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [viewTab, setViewTab] = useState('all'); // 'all' | 'delegated' | 'mine'
  const [statusFilter, setStatusFilter] = useState('all');

  const [formData, setFormData] = useState({
    assignedTo: '',
    title: '',
    description: '',
    priority: 'medium',
    dueAt: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [tasksRes, oversightRes] = await Promise.all([
        api.get('/api/tasks'),
        api.get(isSuperAdmin ? '/api/oversight/superadmin-overview' : '/api/oversight/admin-overview'),
      ]);

      const taskList = tasksRes.data?.data?.tasks || tasksRes.data?.tasks || [];
      setTasks(Array.isArray(taskList) ? taskList : []);

      const oversightData = oversightRes.data?.data || oversightRes.data || {};
      setAdmins(oversightData.admins || []);
      setVolunteers(oversightData.volunteers || []);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load task data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isSuperAdmin]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await api.post('/api/tasks', {
        ...formData,
        dueAt: formData.dueAt || null,
      });
      setSuccess('Task assigned and notification sent!');
      setFormData({ assignedTo: '', title: '', description: '', priority: 'medium', dueAt: '' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to assign task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (taskId, status) => {
    let completionNotes = undefined;
    if (status === 'completed') {
      const note = await showPrompt({
        title: 'Complete Task',
        message: 'Add optional completion notes for this assignment:',
        placeholder: 'Completed on field',
        defaultValue: 'Completed on field',
        confirmText: 'Mark Completed',
      });
      if (note === null) return;
      completionNotes = note;
    }

    try {
      await api.patch(`/api/tasks/${taskId}/status`, { status, completionNotes });
      loadData();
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
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  const filteredTasks = tasks.filter((t) => {
    if (viewTab === 'mine' && String(t.assignedTo?._id || t.assignedTo) !== String(myId)) return false;
    if (viewTab === 'delegated' && String(t.assignedBy?._id || t.assignedBy) !== String(myId)) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });

  const myAssignedCount = tasks.filter(
    (t) => String(t.assignedTo?._id || t.assignedTo) === String(myId) && t.status !== 'completed'
  ).length;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Task Assignment & Tracking"
        subtitle={
          isSuperAdmin
            ? 'Assign operational tasks to Zone Admins and Field Volunteers and monitor completion.'
            : 'Assign tasks to your Zone Volunteers and track tasks assigned to you by Super Admin.'
        }
        backTo={getRoleHomePath(user?.role)}
      />

      {error && (
        <div className="p-3 bg-status-sos/10 border border-status-sos/30 text-status-sos rounded-lg text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Assign New Task Form */}
        <Card className="bg-bg-panel border-border-color h-fit">
          <CardHeader className="border-b border-border-color pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="w-4 h-4 text-brand-maroon" />
              {isSuperAdmin ? 'Assign Task (Admin / Volunteer)' : 'Assign Task to Volunteer'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-text-primary">Assign To *</label>
                <select
                  required
                  value={formData.assignedTo}
                  onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                  className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                >
                  <option value="" disabled>-- Select Assignee --</option>
                  {isSuperAdmin && admins.length > 0 && (
                    <optgroup label="Zone Admins">
                      {admins
                        .filter((a) => a.isActive)
                        .map((a) => (
                          <option key={a._id} value={a._id}>
                            [Admin] {a.name} ({a.zone?.name || 'No Zone'})
                          </option>
                        ))}
                    </optgroup>
                  )}
                  {volunteers.length > 0 && (
                    <optgroup label="Field Volunteers">
                      {volunteers
                        .filter((v) => v.isActive)
                        .map((v) => (
                          <option key={v._id} value={v._id}>
                            [Volunteer] {v.name} ({v.zone?.name || 'No Zone'})
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-text-primary">Task Title *</label>
                <Input
                  required
                  placeholder="e.g. Deploy barricade near Ramkund Gate 2"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-text-primary">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-text-primary">Due (Optional)</label>
                  <Input
                    type="datetime-local"
                    value={formData.dueAt}
                    onChange={(e) => setFormData({ ...formData, dueAt: e.target.value })}
                    className="bg-white text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-text-primary">Instructions / Notes</label>
                <textarea
                  rows="3"
                  placeholder="Clear instructions for the assignee..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-border-color rounded-md text-sm resize-none"
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full py-5 font-bold">
                {submitting ? 'Assigning...' : 'Assign Task'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Task List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {!isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => setViewTab('mine')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer',
                    viewTab === 'mine' ? 'bg-brand-maroon text-white' : 'bg-white border border-border-color'
                  )}
                >
                  Assigned to Me ({myAssignedCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewTab('delegated')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer',
                  viewTab === 'delegated' ? 'bg-brand-maroon text-white' : 'bg-white border border-border-color'
                )}
              >
                Assigned by Me
              </button>
              <button
                type="button"
                onClick={() => setViewTab('all')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer',
                  viewTab === 'all' ? 'bg-brand-maroon text-white' : 'bg-white border border-border-color'
                )}
              >
                All ({tasks.length})
              </button>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 bg-white border border-border-color rounded-lg text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {filteredTasks.length === 0 ? (
            <Card className="bg-bg-panel p-10 text-center">
              <ClipboardList className="w-10 h-10 text-text-muted mx-auto mb-2 opacity-40" />
              <p className="text-sm text-text-muted">No tasks in this view.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map((task) => {
                const isMine = String(task.assignedTo?._id || task.assignedTo) === String(myId);
                return (
                  <Card key={task._id} className="bg-white border-border-color">
                    <CardContent className="p-4 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-base text-text-primary">{task.title}</h3>
                            <span className={cn('text-[10px] font-mono uppercase px-2 py-0.5 rounded', PRIORITY_BADGE[task.priority])}>
                              {task.priority}
                            </span>
                            <span className={cn('text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold', STATUS_BADGE[task.status])}>
                              {task.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-text-muted mt-1">
                            Assignee: <strong>{task.assignedTo?.name}</strong> ({task.assignedTo?.role}) • Zone:{' '}
                            {task.zoneId?.name || 'Global'} • By: {task.assignedBy?.name}
                          </p>
                        </div>
                        <span className="text-[11px] font-mono text-text-muted">
                          {new Date(task.createdAt).toLocaleString()}
                        </span>
                      </div>

                      {task.description && <p className="text-xs text-text-primary bg-bg-base p-2.5 rounded">{task.description}</p>}

                      {task.dueAt && (
                        <p className="text-[11px] text-brand-saffron font-semibold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Due: {new Date(task.dueAt).toLocaleString()}
                        </p>
                      )}

                      {task.completionNotes && (
                        <p className="text-xs text-emerald-800 bg-emerald-50 p-2 rounded border border-emerald-200">
                          <strong>Completion Note:</strong> {task.completionNotes}
                        </p>
                      )}

                      {task.status !== 'completed' && (isMine || isSuperAdmin || String(task.assignedBy?._id) === String(myId)) && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-border-color">
                          {task.status === 'pending' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateStatus(task._id, 'in_progress')}
                              className="gap-1 text-xs"
                            >
                              <Play className="w-3.5 h-3.5" /> Mark In Progress
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => handleUpdateStatus(task._id, 'completed')}
                            className="gap-1 text-xs bg-status-success hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
