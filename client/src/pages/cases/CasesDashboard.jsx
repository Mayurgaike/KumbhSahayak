import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import PageHeader from '../../components/common/PageHeader';
import { Input } from '../../components/ui/Input';
import {
  Loader2,
  CheckCircle2,
  Search,
  MapPin,
  KeyRound,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { cn, getPhotoUrl } from '../../lib/utils';
import { showAlert } from '../../store/useModalStore';

export default function CasesDashboard() {
  const { user, token } = useAuthStore();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterTab, setFilterTab] = useState('active'); // 'active' | 'reunited' | 'all'

  // Inline Handover OTP state
  const [activeOtpCaseId, setActiveOtpCaseId] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [otpError, setOtpError] = useState(null);
  const [otpNotice, setOtpNotice] = useState(null);

  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const backLink = isAdmin ? '/admin' : '/volunteer';

  const fetchCases = async (tab = filterTab) => {
    setLoading(true);
    try {
      let endpoint = '/api/lost-person-cases';
      if (tab === 'active') endpoint += '?status=active';
      else if (tab === 'reunited') endpoint += '?status=REUNITED';

      const res = await api.get(endpoint);
      const caseList = res.data?.cases || res.data?.data || (Array.isArray(res.data) ? res.data : []);
      setCases(Array.isArray(caseList) ? caseList : []);
      setError(null);
    } catch {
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
      await api.patch(`/api/lost-person-cases/${caseId}`, {
        reason: 'Confirmed found and reunited by volunteer/admin',
      });
      fetchCases(filterTab);
    } catch (err) {
      await showAlert({
        title: 'Update Failed',
        message: err.response?.data?.error?.message || 'Failed to update case.',
        variant: 'danger',
      });
    }
  };

  const handleVerifyOtp = async (e, caseId) => {
    e.preventDefault();
    setOtpSubmitting(true);
    setOtpError(null);
    try {
      await api.post(`/api/lost-person-cases/${caseId}/verify-handover`, {
        otp: otpInput.trim(),
        notes: `Verified in Cases Board by ${user?.name || user?.role}`,
      });
      setActiveOtpCaseId(null);
      setOtpInput('');
      setOtpNotice(null);
      fetchCases(filterTab);
    } catch (err) {
      setOtpError(err.response?.data?.error?.message || 'Invalid handover OTP.');
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleRefreshOtp = async (caseId) => {
    setOtpError(null);
    setOtpNotice(null);
    try {
      const res = await api.post(`/api/lost-person-cases/${caseId}/request-otp`);
      const newOtp = res.data?.data?.plainOtp || res.data?.plainOtp;
      setOtpNotice(newOtp ? `New OTP generated: ${newOtp}` : 'New Handover OTP dispatched to guardian.');
    } catch (err) {
      setOtpError(err.response?.data?.error?.message || 'Could not refresh OTP.');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      <PageHeader
        title="Lost Person Cases"
        subtitle="Track missing reports, verify matches, and close reunions."
        backTo={backLink}
        actions={
          <span className="text-xs font-mono bg-white px-3 py-1.5 rounded border border-border-color">
            {cases.length} CASES
          </span>
        }
      />

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'active', label: 'Active' },
          { key: 'reunited', label: 'Reunited' },
          { key: 'all', label: 'All Cases' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterTab(tab.key)}
            className={cn(
              'px-4 py-2 rounded-md text-xs font-semibold transition-colors',
              filterTab === tab.key
                ? 'bg-brand-maroon text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-status-sos/10 text-status-sos rounded-md text-sm border border-status-sos/20">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-48">
          <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
        </div>
      ) : cases.length === 0 ? (
        <div className="p-10 text-center rounded-lg border border-dashed border-border-color bg-white">
          <Search className="w-10 h-10 text-text-muted mx-auto mb-2 opacity-50" />
          <p className="font-semibold text-text-primary">No cases in this view</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cases.map((c) => {
            const displayName = c.name || c.familyMemberId?.name || (c.isAnonymized ? '[ANONYMIZED]' : 'Unknown Person');
            const displayAge = c.age ?? c.familyMemberId?.age ?? 'N/A';
            const displayGender = c.gender || c.familyMemberId?.gender || '';
            const displayContact = c.contactPhone || c.familyMemberId?.guardianContact || c.raisedBy?.phone || null;
            const rawPhoto =
              (c.photoId ? `/api/photos/${c.photoId._id || c.photoId}` : null) ||
              c.referenceImage ||
              c.familyMemberId?.photoUrl;
            const photoSrc = !c.isAnonymized ? getPhotoUrl(rawPhoto, token) : null;

            const status = c.status || 'SEARCHING';
            const isReunited = status === 'REUNITED';
            const isCancelled = status === 'CANCELLED';
            const isHandoverReady = status === 'MATCH_CONFIRMED' || status === 'FAMILY_INFORMED';
            const isOtpOpen = activeOtpCaseId === c._id;

            return (
              <Card key={c._id} className="bg-white border border-border-color overflow-hidden flex flex-col">
                {/* Simple status bar */}
                <div
                  className={cn(
                    'px-4 py-2 text-xs font-bold uppercase tracking-wider flex justify-between items-center text-white',
                    isReunited
                      ? 'bg-emerald-600'
                      : isCancelled
                        ? 'bg-gray-500'
                        : isHandoverReady
                          ? 'bg-purple-700'
                          : 'bg-blue-600'
                  )}
                >
                  <span>{status.replace(/_/g, ' ')}</span>
                  <span className="font-mono opacity-85">#{(c._id || '').slice(-6)}</span>
                </div>

                <CardContent className="p-4 flex-1 flex flex-col space-y-3">
                  <div className="flex gap-3">
                    <div className="w-20 h-24 rounded bg-gray-100 border border-border-color overflow-hidden shrink-0">
                      {photoSrc ? (
                        <img src={photoSrc} alt={displayName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[11px] text-text-muted text-center p-1">
                          {c.isAnonymized ? 'Scrubbed' : 'No Photo'}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <h3 className="font-bold text-base text-text-primary truncate">{displayName}</h3>
                      <p className="text-xs text-text-muted">
                        Age: {displayAge} {displayGender ? `• ${displayGender}` : ''}
                      </p>
                      {displayContact && (
                        <a
                          href={`tel:${displayContact}`}
                          className="inline-flex items-center gap-1 text-xs font-mono text-blue-700 hover:underline pt-1"
                        >
                          <Phone className="w-3 h-3" /> {displayContact}
                        </a>
                      )}
                    </div>
                  </div>

                  {c.clothingDescription && (
                    <p className="text-xs text-text-primary bg-gray-50 p-2 rounded border border-border-color">
                      <span className="font-semibold">Details:</span> {c.clothingDescription}
                    </p>
                  )}

                  {(c.matchedZone?.name || c.lastSeenLocation?.description) && (
                    <p className="text-xs text-text-muted flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-maroon shrink-0" />
                      <span>{c.matchedZone?.name || c.lastSeenLocation?.description}</span>
                    </p>
                  )}

                  {/* Inline Handover OTP verification panel */}
                  {isOtpOpen && isHandoverReady && (
                    <form
                      onSubmit={(e) => handleVerifyOtp(e, c._id)}
                      className="p-3 bg-purple-50 border border-purple-200 rounded space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-900">Enter 6-Digit Handover OTP</span>
                        <button
                          type="button"
                          onClick={() => handleRefreshOtp(c._id)}
                          className="text-[11px] text-purple-700 hover:underline flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Resend OTP
                        </button>
                      </div>
                      {otpNotice && (
                        <p className="text-[11px] font-mono bg-white p-1.5 rounded border border-purple-200 text-purple-900">
                          {otpNotice}
                        </p>
                      )}
                      {otpError && <p className="text-[11px] text-status-sos font-medium">{otpError}</p>}
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          maxLength={6}
                          placeholder="6-digit OTP"
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value)}
                          className="bg-white text-xs font-mono"
                          required
                        />
                        <Button
                          type="submit"
                          disabled={otpSubmitting}
                          className="bg-purple-700 hover:bg-purple-800 text-white text-xs shrink-0"
                        >
                          {otpSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Verify'}
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Footer Actions */}
                  <div className="pt-2 mt-auto border-t border-border-color space-y-2">
                    {isReunited ? (
                      <div className="py-1.5 text-center text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Reunited & Closed
                      </div>
                    ) : isCancelled ? (
                      <div className="py-1.5 text-center text-xs font-semibold text-gray-500">
                        Cancelled / Archived
                      </div>
                    ) : (
                      <>
                        {isHandoverReady && (
                          <Button
                            type="button"
                            onClick={() => {
                              setActiveOtpCaseId(isOtpOpen ? null : c._id);
                              setOtpInput('');
                              setOtpError(null);
                              setOtpNotice(null);
                            }}
                            className="w-full bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold gap-1.5"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            {isOtpOpen ? 'Close OTP Box' : 'Verify Handover OTP'}
                          </Button>
                        )}
                        <Button
                          type="button"
                          onClick={() => handleConfirmFound(c._id)}
                          className="w-full bg-status-success hover:bg-green-700 text-white text-xs font-bold"
                        >
                          Mark Reunited / Found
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
