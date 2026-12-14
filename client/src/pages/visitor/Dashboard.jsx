import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import DigitalIdCard from '../../components/family/DigitalIdCard';
import { showAlert } from '../../store/useModalStore';
import { useTranslation } from '../../i18n/openSourceTranslator';
import {
  PlusCircle,
  Loader2,
  MapPin,
  ShieldAlert,
  AlertCircle,
  CheckCircle2,
  QrCode,
  Users,
  ShieldCheck,
  Compass,
} from 'lucide-react';

export default function VisitorDashboard() {
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const [members, setMembers] = useState([]);
  const [casesByMember, setCasesByMember] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [qrMember, setQrMember] = useState(null);

  const fetchData = async () => {
    try {
      const [familyRes, casesRes] = await Promise.all([
        api.get('/api/family-members'),
        api.get('/api/lost-person-cases'),
      ]);

      setMembers(familyRes.data.familyMembers || []);

      const caseList = casesRes.data?.cases || casesRes.data?.data || [];
      const map = {};
      for (const c of caseList) {
        const mId = c.familyMemberId?._id || c.familyMemberId;
        if (mId && (!map[mId] || !['CANCELLED'].includes(c.status))) {
          map[mId] = c;
        }
      }
      setCasesByMember(map);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load family members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCancelCase = async (caseId) => {
    try {
      await api.post(`/api/lost-person-cases/${caseId}/cancel`, {
        reason: 'Found safely by family member',
      });
      fetchData();
    } catch (err) {
      await showAlert({
        title: 'Cancel Failed',
        message: err.response?.data?.error?.message || 'Failed to cancel report.',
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

  const bandsIssuedCount = members.filter((m) => m.physicalBandIssued).length;
  const activeAlertsCount = members.filter((m) => {
    const c = casesByMember[m._id];
    return c && !['REUNITED', 'CANCELLED'].includes(c.status);
  }).length;

  return (
    <div className="space-y-6 pb-10">
      {/* Cohesive Nashik Cultural Welcome & Quick-Action Header */}
      <section className="kumbh-hero-gradient rounded-2xl p-5 sm:p-7 text-white shadow-lg border border-accent-gold/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-widest text-accent-gold">
              {t('subtitleEvent')}
            </p>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
              {t('namaskar')}, <span data-no-translate="true">{user?.name || 'Pilgrim'}</span>
            </h1>
            <p className="text-sm text-amber-100/85 max-w-xl">
              {t('pilgrimSafetyHub')}
            </p>

            {/* Lightweight Inline Summary Counters (no heavy card boxes) */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-amber-100">
                <Users className="w-3.5 h-3.5 text-accent-gold" />
                <strong data-no-translate="true">{members.length}</strong> {t('registeredMembers')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-amber-100">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <strong data-no-translate="true">{bandsIssuedCount}</strong> {t('bandsIssued')}
              </span>
              {activeAlertsCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-sos/90 text-xs text-white font-semibold animate-pulse">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <strong data-no-translate="true">{activeAlertsCount}</strong> {t('activeAlerts')}
                </span>
              )}
            </div>
          </div>

          {/* Primary Quick Actions */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <Link to="/visitor/add-member" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-accent-gold hover:bg-accent-gold-hover text-brand-kumkum font-bold gap-2 h-11 px-4 shadow-md border-0">
                <PlusCircle className="w-4 h-4" />
                {t('addMember')}
              </Button>
            </Link>

            <Link to="/visitor/guide" className="flex-1 sm:flex-initial">
              <Button className="w-full bg-white/15 hover:bg-white/25 text-white border border-white/25 gap-2 h-11 px-4">
                <Compass className="w-4 h-4 text-accent-gold" />
                Pilgrim Guide
              </Button>
            </Link>

            <Link to="/navigation" className="flex-1 sm:flex-initial">
              <Button className="w-full bg-white/15 hover:bg-white/25 text-white border border-white/25 gap-2 h-11 px-4">
                <MapPin className="w-4 h-4 text-emerald-300" />
                {t('liveCrowdMap')}
              </Button>
            </Link>

            <Link to="/visitor/sos" className="flex-1 sm:flex-initial">
              <Button className="w-full bg-status-sos hover:bg-red-700 text-white font-bold gap-2 h-11 px-4 shadow-md border-0">
                <ShieldAlert className="w-4 h-4" />
                {t('triggerSos')}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="p-4 bg-status-sos/10 border border-status-sos/20 text-status-sos rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Family Safety Roster (Unified clean panel instead of fragmented boxes) */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-xl font-serif font-bold text-brand-maroon">
              {t('familyMembers')}
            </h2>
            <p className="text-xs text-text-muted">{t('familyMembersDesc')}</p>
          </div>
        </div>

        {members.length === 0 && !error ? (
          <div className="text-center py-14 px-6 bg-bg-panel border border-dashed border-border-color rounded-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-brand-maroon flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif font-bold text-brand-maroon mb-1.5">
              {t('noMembersTitle')}
            </h3>
            <p className="text-sm text-text-muted max-w-md mx-auto mb-6">
              {t('noMembersDesc')}
            </p>
            <Link to="/visitor/add-member">
              <Button variant="primary" className="gap-2">
                <PlusCircle className="w-4 h-4" />
                {t('registerFirstMember')}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="bg-bg-panel border border-border-color rounded-2xl shadow-xs divide-y divide-border-color/70 overflow-hidden">
            {members.map((member) => {
              const memberCase = casesByMember[member._id];
              const isActiveCase =
                memberCase && !['REUNITED', 'CANCELLED'].includes(memberCase.status);
              const isReunited = memberCase?.status === 'REUNITED';

              return (
                <div
                  key={member._id}
                  className="p-4 sm:p-5 hover:bg-[#FAF5EB]/60 transition-colors space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <DigitalIdCard
                      member={member}
                      onViewQr={() => setQrMember(member)}
                    />

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setQrMember(member)}
                        className="gap-1.5"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        {t('viewQrPass')}
                      </Button>

                      {isActiveCase ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelCase(memberCase._id)}
                          className="bg-white border-red-300 text-red-700 hover:bg-red-50"
                        >
                          {t('foundSafelyCancel')}
                        </Button>
                      ) : (
                        <Link to={`/visitor/raise-case/${member._id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-status-sos/60 text-status-sos hover:bg-status-sos hover:text-white"
                          >
                            {t('reportMissing')}
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Inline Status Notice when Missing or Reunited */}
                  {isActiveCase && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-red-800 font-semibold">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {memberCase.status.replace(/_/g, ' ')} —{' '}
                          {memberCase.status === 'FAMILY_INFORMED' ||
                          memberCase.status === 'MATCH_CONFIRMED'
                            ? t('matchFoundNotice')
                            : t('activeSearchNotice')}
                        </span>
                      </div>
                      <span data-no-translate="true" className="font-mono text-[11px] text-red-700 shrink-0">
                        #{memberCase._id.slice(-5)}
                      </span>
                    </div>
                  )}

                  {!isActiveCase && isReunited && (
                    <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('previouslyReunited')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Enlarged QR Pass Modal */}
      <Modal
        isOpen={Boolean(qrMember)}
        onClose={() => setQrMember(null)}
        title={qrMember?.name || t('qrPassTitle')}
        subtitle={t('qrPassTitle')}
        size="sm"
        footer={
          <Button type="button" variant="primary" size="sm" onClick={() => setQrMember(null)}>
            {t('close')}
          </Button>
        }
      >
        {qrMember && (
          <div className="flex flex-col items-center text-center space-y-4 py-2">
            <div className="bg-white p-4 rounded-2xl border-2 border-[#E6D9C5] shadow-sm">
              <QRCodeSVG
                value={qrMember.digitalQR || ''}
                size={220}
                level="H"
                includeMargin={false}
              />
            </div>
            <div className="space-y-1">
              <p data-no-translate="true" className="text-base font-serif font-bold text-brand-maroon">
                {qrMember.name}
              </p>
              <p className="text-xs text-text-muted">
                {t('age')}: <strong data-no-translate="true">{qrMember.age}</strong> • {t('memberId')}:{' '}
                <code data-no-translate="true" className="font-mono text-text-primary">
                  {qrMember._id}
                </code>
              </p>
            </div>
            <p className="text-xs text-text-muted bg-[#FAF5EB] px-3 py-2 rounded-xl border border-[#E6D9C5]">
              {t('qrPassHint')}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
