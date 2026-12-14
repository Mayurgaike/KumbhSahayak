import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Loader2, FileText, Search } from 'lucide-react';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const qs = actionFilter.trim() ? `?action=${encodeURIComponent(actionFilter.trim())}` : '';
      const res = await api.get(`/api/admin/audit-logs${qs}`);
      const list = res.data?.data || res.data?.logs || [];
      setLogs(Array.isArray(list) ? list : []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="System Audit Trail"
        subtitle="Immutable compliance log of case transitions, confirmations, and governance actions."
        backTo="/superadmin"
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchLogs();
        }}
        className="flex gap-2 max-w-md"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
          <Input
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g. TRANSITION)"
            className="pl-9 bg-white text-xs"
          />
        </div>
        <Button type="submit" size="sm">Filter</Button>
      </form>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
        </div>
      ) : logs.length === 0 ? (
        <Card className="p-10 text-center bg-bg-panel">
          <FileText className="w-8 h-8 text-text-muted mx-auto mb-2 opacity-50" />
          <p className="text-sm text-text-muted">No audit log entries found.</p>
        </Card>
      ) : (
        <Card className="bg-bg-panel overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-brand-kumkum text-amber-100 uppercase font-mono">
                  <tr>
                    <th className="p-3">Time</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Actor Role</th>
                    <th className="p-3">Transition</th>
                    <th className="p-3">Reason / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-color">
                  {logs.map((l) => (
                    <tr key={l._id} className="hover:bg-bg-base/70">
                      <td className="p-3 font-mono whitespace-nowrap text-text-muted">
                        {new Date(l.timestamp).toLocaleString()}
                      </td>
                      <td className="p-3 font-bold text-brand-maroon">{l.action}</td>
                      <td className="p-3 font-mono uppercase">{l.actorRole || 'system'}</td>
                      <td className="p-3 font-mono">
                        {l.fromState && l.toState ? `${l.fromState} → ${l.toState}` : l.entityType}
                      </td>
                      <td className="p-3 text-text-primary">{l.reason || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
