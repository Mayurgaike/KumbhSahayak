import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { 
  Loader2, 
  AlertCircle, 
  CheckCircle, 
  CheckCircle2,
  Search, 
  MapPin, 
  ArrowLeft,
  KeyRound,
  ShieldAlert,
  Archive
} from 'lucide-react';
import { cn } from '../../lib/utils';

export default function CasesDashboard() {
  const { user } = useAuthStore();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterTab, setFilterTab] = useState('active'); // 'active' | 'reunited' | 'all'
  
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const backLink = isAdmin ? '/admin' : '/volunteer';

  const fetchCases = async (tab = filterTab) => {
    setLoading(true);
    try {
      let endpoint = '/api/lost-person-cases';
      if (tab === 'active') {
        endpoint += '?status=active';
      } else if (tab === 'reunited') {
        endpoint += '?status=REUNITED';
      }
      
      const res = await api.get(endpoint);
      const caseList = res.data?.cases || res.data?.data || (Array.isArray(res.data) ? res.data : []);
      setCases(Array.isArray(caseList) ? caseList : []);
      setError(null);
    } catch (err) {
      setError('Failed to fetch cases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases(filterTab);
  }, [filterTab]);

  const handleConfirmFound = async (caseId) => {
    try {
      await api.patch(`/api/lost-person-cases/${caseId}`);
      // Refresh cases under current filter
      fetchCases(filterTab);
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to update case.');
    }
  };

  const activeCount = cases.filter(c => !['REUNITED', 'CANCELLED'].includes(c.status)).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      <div className="flex items-start gap-4 border-b border-border-color pb-4">
        <Link to={backLink}>
          <Button variant="ghost" size="icon" className="shrink-0 text-text-muted hover:text-text-primary mt-1">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className={cn("text-2xl font-bold tracking-tight", isAdmin ? "text-text-primary" : "text-brand-maroon font-serif")}>
              Lost Person Incident Board
            </h1>
            <p className="text-sm text-text-muted mt-1 font-mono">
              NASHIK 2027 SAFETY NETWORK • SECTOR SEARCH & REUNION
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono bg-status-sos/10 text-status-sos px-3 py-1.5 rounded border border-status-sos/20">
            <div className="w-2 h-2 rounded-full bg-status-sos animate-pulse"></div>
            {cases.length} DISPLAYED
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border-color pb-2">
        <button
          onClick={() => setFilterTab('active')}
          className={cn(
            "px-4 py-2 rounded-md font-semibold text-xs transition-colors flex items-center gap-2",
            filterTab === 'active'
              ? "bg-brand-maroon text-white shadow-sm"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          )}
        >
          <Search className="w-3.5 h-3.5" />
          Active Searches & Alerts
        </button>
        <button
          onClick={() => setFilterTab('reunited')}
          className={cn(
            "px-4 py-2 rounded-md font-semibold text-xs transition-colors flex items-center gap-2",
            filterTab === 'reunited'
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          )}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Reunited & Closed History
        </button>
        <button
          onClick={() => setFilterTab('all')}
          className={cn(
            "px-4 py-2 rounded-md font-semibold text-xs transition-colors flex items-center gap-2",
            filterTab === 'all'
              ? "bg-gray-800 text-white shadow-sm"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          )}
        >
          <Archive className="w-3.5 h-3.5" />
          All Records
        </button>
      </div>

      {error && (
        <div className="p-4 bg-status-sos/10 text-status-sos rounded-md text-sm border border-status-sos/20">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-[40vh]">
          <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
        </div>
      ) : cases.length === 0 ? (
        <div className={cn("p-12 text-center rounded border border-dashed border-border-color", isAdmin ? "bg-bg-panel/50" : "bg-white")}>
          <CheckCircle className="w-12 h-12 text-status-success mx-auto mb-3 opacity-50" />
          <p className="text-text-muted font-mono uppercase tracking-wider text-sm">
            {filterTab === 'active' ? 'No Active Missing Person Alerts' : 'No Cases In This View'}
          </p>
          <p className="text-xs text-text-muted mt-2">
            {filterTab === 'active' ? 'All lost person reports in this sector are presently resolved.' : 'Switch tabs to view other categories.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {cases.map((c) => {
            const displayName = c.name || c.familyMemberId?.name || (c.isAnonymized ? '[ANONYMIZED]' : 'Unknown Person');
            const displayAge = c.age ?? c.familyMemberId?.age ?? 'N/A';
            const displayGender = c.gender || c.familyMemberId?.gender || '';
            const displayContact = c.contactPhone || c.familyMemberId?.guardianContact || c.raisedBy?.phone || 'Not available';
            const photoSrc = c.referenceImage || (c.photoId ? `/api/photos/${c.photoId._id || c.photoId}` : null);
            const status = c.status || 'SEARCHING';
            const isReunited = status === 'REUNITED';
            const isCancelled = status === 'CANCELLED';
            const isHandoverReady = status === 'MATCH_CONFIRMED' || status === 'FAMILY_INFORMED';
            const isMatchReview = status === 'MATCH_PENDING_REVIEW';
            const isEscalated = status === 'ESCALATED';

            // Distinct banner styles by lifecycle state
            let headerBg = "bg-blue-600";
            let headerIcon = <Search className="w-4 h-4" />;
            let headerLabel = "ACTIVE SEARCH";
            let cardBorder = "border-blue-300";

            if (isReunited) {
              headerBg = "bg-emerald-600";
              headerIcon = <CheckCircle2 className="w-4 h-4" />;
              headerLabel = "REUNITED & CLOSED";
              cardBorder = "border-emerald-300";
            } else if (isCancelled) {
              headerBg = "bg-gray-600";
              headerIcon = <Archive className="w-4 h-4" />;
              headerLabel = "CASE CANCELLED";
              cardBorder = "border-gray-300";
            } else if (isHandoverReady) {
              headerBg = "bg-purple-700";
              headerIcon = <KeyRound className="w-4 h-4" />;
              headerLabel = "HANDOVER READY (OTP)";
              cardBorder = "border-purple-400";
            } else if (isMatchReview) {
              headerBg = "bg-amber-600";
              headerIcon = <AlertCircle className="w-4 h-4" />;
              headerLabel = "MATCH UNDER REVIEW";
              cardBorder = "border-amber-400";
            } else if (isEscalated) {
              headerBg = "bg-status-sos";
              headerIcon = <ShieldAlert className="w-4 h-4" />;
              headerLabel = "ESCALATED ALERT";
              cardBorder = "border-red-500 shadow-md";
            }

            return (
              <Card key={c._id} className={cn("border-2 overflow-hidden flex flex-col bg-white", cardBorder)}>
                <div className={cn("text-white text-xs font-bold uppercase tracking-widest px-4 py-2 flex justify-between items-center", headerBg)}>
                  <span className="flex items-center gap-1.5">
                    {headerIcon} {headerLabel}
                  </span>
                  <span className="font-mono text-[11px] opacity-90">ID: {(c._id || '').slice(-6)}</span>
                </div>
                
                <CardContent className="p-0 flex-1 flex flex-col">
                  <div className="flex border-b border-border-color">
                    <div className="w-1/3 bg-gray-100 shrink-0 relative min-h-[120px]">
                      {photoSrc && !c.isAnonymized ? (
                        <img src={photoSrc} alt="Reference" className="w-full h-full object-cover absolute inset-0" />
                      ) : (
                        <div className="w-full h-full absolute inset-0 flex flex-col items-center justify-center text-text-muted bg-gray-50 text-xs text-center p-2">
                          <span>{c.isAnonymized ? 'Scrubbed (GDPR)' : 'No Photo'}</span>
                        </div>
                      )}
                    </div>
                    <div className="w-2/3 p-4 space-y-2">
                      <div>
                        <h3 className="font-bold text-base leading-tight text-text-primary">
                          {displayName}
                        </h3>
                        <p className="text-xs text-text-muted mt-0.5">
                          Age: {displayAge} {displayGender ? `• ${displayGender}` : ''}
                        </p>
                      </div>
                      
                      <div className="space-y-0.5 pt-1">
                        <p className="text-[10px] uppercase font-bold text-text-muted tracking-wider">Guardian Contact</p>
                        <p className="text-xs font-mono text-text-primary">{displayContact}</p>
                      </div>
                    </div>
                  </div>

                  {/* Middle Status / Sighting Info */}
                  <div className="p-4 bg-gray-50/70 flex-1">
                    {isReunited ? (
                      <div className="bg-emerald-50 border border-emerald-200 p-3 rounded text-emerald-800 text-xs">
                        <p className="font-bold flex items-center gap-1 mb-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Successfully Reunited
                        </p>
                        <p className="text-[11px] text-emerald-700">
                          {c.isAnonymized 
                            ? 'Biometric and identity records purged under NMC data privacy retention schedule.' 
                            : 'Handover OTP verified and family custody safely established.'}
                        </p>
                      </div>
                    ) : isCancelled ? (
                      <div className="bg-gray-100 border border-gray-200 p-3 rounded text-gray-700 text-xs">
                        <p className="font-bold">Case Cancelled</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">Resolved independently or closed by control room.</p>
                      </div>
                    ) : isHandoverReady ? (
                      <div className="bg-purple-50 border border-purple-200 p-3 rounded text-purple-900 text-xs">
                        <p className="font-bold flex items-center gap-1">
                          <KeyRound className="w-3.5 h-3.5 text-purple-600" /> Identity Match Confirmed
                        </p>
                        <p className="text-[11px] text-purple-700 mt-1">
                          Guardian alerted. Awaiting physical reunion at help booth with 6-digit Handover OTP.
                        </p>
                      </div>
                    ) : c.matchedZone ? (
                      <div className="bg-amber-50 border border-amber-200 p-3 rounded text-amber-900 text-xs">
                        <p className="font-bold flex items-center gap-1 mb-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-600" /> Sighted in Sector
                        </p>
                        <p className="text-xs font-medium">
                          {c.matchedZone?.name || c.matchedZone}
                        </p>
                      </div>
                    ) : c.lastSeenLocation?.description ? (
                      <div className="p-2 text-xs text-text-muted bg-white border border-border-color rounded">
                        <span className="font-semibold text-text-primary">Last Seen:</span> {c.lastSeenLocation.description}
                      </div>
                    ) : (
                      <div className="text-center py-2">
                        <Loader2 className="w-4 h-4 animate-spin mx-auto text-blue-600 mb-1" />
                        <p className="text-[11px] text-text-muted font-mono uppercase">Search & Matching Active across Mela Feeds...</p>
                      </div>
                    )}
                  </div>

                  {/* Action Footer */}
                  <div className="p-4 border-t border-border-color mt-auto space-y-2">
                    {isReunited ? (
                      <div className="w-full py-2 bg-emerald-100/60 text-emerald-800 text-center font-bold text-xs uppercase tracking-wider rounded border border-emerald-200 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Reunion Completed
                      </div>
                    ) : isCancelled ? (
                      <div className="w-full py-2 bg-gray-100 text-gray-500 text-center font-bold text-xs uppercase tracking-wider rounded">
                        Archived / Closed
                      </div>
                    ) : (
                      <>
                        {isHandoverReady && (
                          <Link to="/volunteer/verify-passphrase" className="block">
                            <Button className="w-full bg-purple-700 hover:bg-purple-800 text-white font-bold tracking-wider uppercase text-xs flex items-center justify-center gap-1.5 shadow-sm">
                              <KeyRound className="w-4 h-4" /> Verify Handover OTP
                            </Button>
                          </Link>
                        )}
                        <Button 
                          onClick={() => handleConfirmFound(c._id)}
                          className="w-full bg-status-success hover:bg-green-700 text-white font-bold tracking-wider uppercase text-xs"
                        >
                          Mark Resolved / Found
                        </Button>
                      </>
                    )}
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
