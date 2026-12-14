import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import PageHeader from '../../components/common/PageHeader';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { Input } from '../../components/ui/Input';
import { showAlert } from '../../store/useModalStore';
import {
  Camera,
  Upload,
  UserCheck,
  Search,
  AlertTriangle,
  CheckCircle2,
  Phone,
  MapPin,
  Loader2,
  RotateCcw,
  Check,
  X,
  KeyRound,
} from 'lucide-react';
import { cn, getPhotoUrl } from '../../lib/utils';

export default function ReportFoundPerson() {
  const { user, token } = useAuthStore();
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // Form states
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [estimatedAge, setEstimatedAge] = useState('');
  const [gender, setGender] = useState('male');
  const [currentCustodyPoint, setCurrentCustodyPoint] = useState('');
  const [locationDescription, setLocationDescription] = useState('');
  const [description, setDescription] = useState('');

  // App states
  const [zones, setZones] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingZones, setLoadingZones] = useState(true);
  const [error, setError] = useState(null);

  // Result states
  const [foundRecord, setFoundRecord] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [activeCases, setActiveCases] = useState([]);
  const [actionLoading, setActionLoading] = useState(null);
  const [confirmedMatch, setConfirmedMatch] = useState(null);
  const [activeSearchFilter, setActiveSearchFilter] = useState('');

  // Inline Handover OTP completion states
  const [otpInput, setOtpInput] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpError, setOtpError] = useState(null);
  const [reunionDone, setReunionDone] = useState(false);

  useEffect(() => {
    const fetchZones = async () => {
      try {
        const res = await api.get('/api/zones/public/status');
        const zoneList = res.data?.zones || [];
        setZones(zoneList);
        if (zoneList.length > 0) {
          const userZone = zoneList.find((z) => z._id === user?.zoneId);
          setCurrentCustodyPoint(userZone ? userZone._id : zoneList[0]._id);
        }
      } catch (err) {
        console.error('Failed to load zones', err);
      } finally {
        setLoadingZones(false);
      }
    };
    fetchZones();
  }, [user]);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleResetForm = () => {
    setPhoto(null);
    setPhotoPreview(null);
    setEstimatedAge('');
    setGender('male');
    setDescription('');
    setLocationDescription('');
    setFoundRecord(null);
    setCandidates([]);
    setActiveCases([]);
    setConfirmedMatch(null);
    setOtpInput('');
    setOtpError(null);
    setReunionDone(false);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description || description.trim().length < 3) {
      setError('Please provide a brief description of the found person.');
      return;
    }
    if (!currentCustodyPoint) {
      setError('Please select the current sector or help booth.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      if (photo) formData.append('photo', photo);
      if (estimatedAge) formData.append('estimatedAge', estimatedAge);
      formData.append('gender', gender);
      formData.append('currentCustodyPoint', currentCustodyPoint);
      formData.append('description', description.trim());
      if (locationDescription.trim()) {
        formData.append('locationDescription', locationDescription.trim());
      }

      const res = await api.post('/api/found-persons', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const data = res.data?.data || res.data;
      setFoundRecord(data);
      setCandidates(data.candidates || []);

      try {
        const activeRes = await api.get('/api/lost-person-cases?status=active');
        const openCases = activeRes.data?.cases || activeRes.data?.data || (Array.isArray(activeRes.data) ? activeRes.data : []);
        setActiveCases(Array.isArray(openCases) ? openCases : []);
      } catch {
        setActiveCases([]);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to register found person.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmMatch = async (candidateId) => {
    setActionLoading(candidateId);
    try {
      const res = await api.post(`/api/matches/${candidateId}/confirm`, {
        notes: `Confirmed by volunteer ${user?.name || user?.id} at scene`,
      });
      setConfirmedMatch(res.data?.data || res.data);
      setCandidates((prev) => prev.map((c) => (c._id === candidateId ? { ...c, status: 'confirmed' } : c)));
    } catch (err) {
      await showAlert({
        title: 'Action Failed',
        message: err.response?.data?.error?.message || 'Failed to confirm match.',
        variant: 'danger',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectMatch = async (candidateId) => {
    setActionLoading(candidateId);
    try {
      await api.post(`/api/matches/${candidateId}/reject`, {
        rejectionReason: 'Visual inspection did not match person found.',
      });
      setCandidates((prev) => prev.filter((c) => c._id !== candidateId));
    } catch (err) {
      await showAlert({
        title: 'Action Failed',
        message: err.response?.data?.error?.message || 'Failed to reject match.',
        variant: 'danger',
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleVerifyReunionOtp = async (e) => {
    e.preventDefault();
    const caseId = confirmedMatch?.caseDoc?._id;
    if (!caseId) return;

    setOtpVerifying(true);
    setOtpError(null);
    try {
      await api.post(`/api/lost-person-cases/${caseId}/verify-handover`, {
        otp: otpInput.trim(),
        notes: `Reunion verified by volunteer ${user?.name || user?.id}`,
      });
      setReunionDone(true);
    } catch (err) {
      setOtpError(err.response?.data?.error?.message || 'Invalid OTP.');
    } finally {
      setOtpVerifying(false);
    }
  };

  const filteredActiveCases = activeCases.filter((c) => {
    if (!activeSearchFilter) return true;
    const term = activeSearchFilter.toLowerCase();
    const name = (c.name || c.familyMemberId?.name || '').toLowerCase();
    const desc = (c.clothingDescription || '').toLowerCase();
    const loc = (c.lastSeenLocation?.description || '').toLowerCase();
    return name.includes(term) || desc.includes(term) || loc.includes(term);
  });

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      <PageHeader
        title="Report Found Person"
        subtitle="Capture a photo and compare against open missing reports."
        backTo={getRoleHomePath(user?.role)}
      />

      {error && (
        <div className="p-3 rounded-md bg-status-sos/10 border border-status-sos/30 text-status-sos text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!foundRecord ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Card className="bg-bg-panel border-border-color">
            <CardHeader className="pb-3 border-b border-border-color">
              <CardTitle className="text-base flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand-maroon" /> Photo (Camera or Gallery)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-5">
              <div className="w-32 h-36 border border-dashed border-border-color rounded-lg bg-gray-50 flex items-center justify-center overflow-hidden shrink-0 relative">
                {photoPreview ? (
                  <>
                    <img src={photoPreview} alt="Found Person" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                      className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-text-muted text-center px-2">No photo</span>
                )}
              </div>

              <div className="space-y-3 flex-1 text-center sm:text-left">
                <p className="text-xs text-text-muted">
                  Take a clear front-facing photo to help compare against reported missing persons.
                </p>
                <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handlePhotoSelect} className="hidden" />
                <input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoSelect} className="hidden" />
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <Button type="button" onClick={() => cameraInputRef.current?.click()} className="bg-brand-maroon hover:bg-red-900 text-white text-xs gap-1.5">
                    <Camera className="w-4 h-4" /> Open Camera
                  </Button>
                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="text-xs gap-1.5">
                    <Upload className="w-4 h-4" /> Upload Photo
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-bg-panel border-border-color">
            <CardHeader className="pb-3 border-b border-border-color">
              <CardTitle className="text-base flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-brand-maroon" /> Basic Details & Sector
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-text-primary">Estimated Age</label>
                  <Input
                    type="number"
                    min="0"
                    max="110"
                    placeholder="e.g. 8"
                    value={estimatedAge}
                    onChange={(e) => setEstimatedAge(e.target.value)}
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-text-primary">Gender *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-text-primary">Current Sector / Booth *</label>
                  {loadingZones ? (
                    <p className="text-xs text-text-muted py-2">Loading sectors...</p>
                  ) : (
                    <select
                      value={currentCustodyPoint}
                      onChange={(e) => setCurrentCustodyPoint(e.target.value)}
                      className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm"
                    >
                      {zones.map((z) => (
                        <option key={z._id} value={z._id}>{z.name}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-text-primary">Help Desk / Gate (Optional)</label>
                  <Input
                    type="text"
                    placeholder="e.g. Ramkund Booth 2"
                    value={locationDescription}
                    onChange={(e) => setLocationDescription(e.target.value)}
                    className="bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-text-primary">Clothing & Notes *</label>
                <textarea
                  rows="2"
                  placeholder="e.g. Yellow shirt, blue shorts, speaks Hindi"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-border-color rounded-md text-sm resize-none"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-maroon hover:bg-red-900 text-white font-bold py-5 text-sm uppercase gap-2"
              >
                {submitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Matching Complaints...</>
                ) : (
                  <><Search className="w-4 h-4" /> Register & Compare Missing Reports</>
                )}
              </Button>
            </CardContent>
          </Card>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Registered Summary */}
          <Card className="bg-amber-50/70 border-amber-300">
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded bg-white border border-amber-300 overflow-hidden shrink-0">
                  {foundRecord.photoUrl || photoPreview ? (
                    <img
                      src={getPhotoUrl(foundRecord.photoUrl, token) || photoPreview}
                      alt="Found Person"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-text-muted">No Photo</div>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-amber-900">Found Person Registered</p>
                  <p className="text-sm font-semibold text-text-primary">
                    Age ~{foundRecord.estimatedAge || 'N/A'} • {foundRecord.gender}
                  </p>
                  <p className="text-xs text-text-muted">{foundRecord.description}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={handleResetForm} className="text-xs gap-1 shrink-0">
                <RotateCcw className="w-3.5 h-3.5" /> New Entry
              </Button>
            </CardContent>
          </Card>

          {/* Match Confirmed & Inline OTP Reunion */}
          {confirmedMatch && (
            <div className="p-4 rounded-lg bg-purple-50 border border-purple-300 space-y-3">
              {reunionDone ? (
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Reunion Complete! Case has been marked REUNITED.
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-purple-900 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-purple-600" />
                    Match Confirmed! Handover OTP sent to guardian.
                  </div>
                  {confirmedMatch.plainOtp && (
                    <p className="text-xs bg-white p-2 rounded border border-purple-200 text-purple-900">
                      Guardian Handover OTP (for testing/booth verification):{' '}
                      <strong className="font-mono text-sm">{confirmedMatch.plainOtp}</strong>
                    </p>
                  )}
                  <form onSubmit={handleVerifyReunionOtp} className="flex flex-col sm:flex-row gap-2">
                    <Input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP from guardian"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      className="bg-white text-xs font-mono"
                      required
                    />
                    <Button
                      type="submit"
                      disabled={otpVerifying}
                      className="bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold gap-1 shrink-0"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {otpVerifying ? 'Verifying...' : 'Complete Reunion'}
                    </Button>
                  </form>
                  {otpError && <p className="text-xs text-status-sos">{otpError}</p>}
                </>
              )}
            </div>
          )}

          {/* Candidate Matches */}
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-text-primary">
              Matched Missing Complaints ({candidates.length})
            </h2>

            {candidates.length === 0 ? (
              <div className="p-6 text-center bg-gray-50 rounded-lg border border-dashed border-gray-200 text-xs text-text-muted">
                No automatic matches found above the threshold. Browse all open complaints below.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {candidates.map((cand) => {
                  const lostCase = cand.caseId || {};
                  const isConfirmed = cand.status === 'confirmed';
                  const rawRefPhoto =
                    (lostCase.photoId ? `/api/photos/${lostCase.photoId._id || lostCase.photoId}` : null) ||
                    lostCase.referenceImage ||
                    lostCase.familyMemberId?.photoUrl;
                  const candidatePhoto = getPhotoUrl(rawRefPhoto, token);

                  return (
                    <Card key={cand._id} className="bg-white border border-border-color overflow-hidden">
                      <div
                        className={cn(
                          'px-3 py-1.5 text-xs font-bold uppercase text-white flex justify-between',
                          isConfirmed ? 'bg-purple-700' : cand.confidenceScore >= 70 ? 'bg-emerald-600' : 'bg-amber-600'
                        )}
                      >
                        <span>{isConfirmed ? 'Confirmed' : 'Potential Match'}</span>
                        <span>{Math.round(cand.confidenceScore)}% Match</span>
                      </div>

                      <CardContent className="p-4 space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="text-center space-y-1">
                            <span className="text-[10px] font-bold uppercase text-text-muted block">Found</span>
                            <div className="h-28 bg-gray-100 rounded overflow-hidden">
                              {photoPreview ? (
                                <img src={photoPreview} alt="Found" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">No Photo</div>
                              )}
                            </div>
                          </div>
                          <div className="text-center space-y-1">
                            <span className="text-[10px] font-bold uppercase text-text-muted block">Reported Missing</span>
                            <div className="h-28 bg-gray-100 rounded overflow-hidden">
                              {candidatePhoto ? (
                                <img src={candidatePhoto} alt="Missing" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">No Photo</div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="text-xs space-y-1">
                          <p className="font-bold text-sm text-text-primary">
                            {lostCase.name || lostCase.familyMemberId?.name || 'Unnamed'}
                          </p>
                          <p className="text-text-muted">
                            Age: {lostCase.age ?? lostCase.familyMemberId?.age ?? 'N/A'} • {lostCase.gender || 'N/A'}
                          </p>
                          {lostCase.clothingDescription && (
                            <p className="text-gray-700">Details: {lostCase.clothingDescription}</p>
                          )}
                          {lostCase.lastSeenLocation?.description && (
                            <p className="text-text-muted flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {lostCase.lastSeenLocation.description}
                            </p>
                          )}
                          {lostCase.contactPhone && (
                            <a href={`tel:${lostCase.contactPhone}`} className="inline-flex items-center gap-1 text-blue-700 font-mono font-bold hover:underline">
                              <Phone className="w-3 h-3" /> {lostCase.contactPhone}
                            </a>
                          )}
                        </div>

                        {!isConfirmed && (
                          <div className="flex gap-2 pt-2 border-t border-border-color">
                            <Button
                              onClick={() => handleConfirmMatch(cand._id)}
                              disabled={actionLoading === cand._id}
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Confirm Match
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => handleRejectMatch(cand._id)}
                              disabled={actionLoading === cand._id}
                              className="text-xs border-red-200 text-red-700 hover:bg-red-50 gap-1"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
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

          {/* All Open Complaints Fallback */}
          <div className="space-y-3 pt-4 border-t border-border-color">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-text-primary">
                All Open Missing Reports ({activeCases.length})
              </h2>
              <Input
                type="text"
                placeholder="Search name, clothes, location..."
                value={activeSearchFilter}
                onChange={(e) => setActiveSearchFilter(e.target.value)}
                className="sm:w-64 text-xs bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredActiveCases.map((c) => {
                const rawPhoto =
                  (c.photoId ? `/api/photos/${c.photoId._id || c.photoId}` : null) ||
                  c.referenceImage ||
                  c.familyMemberId?.photoUrl;
                const casePhoto = getPhotoUrl(rawPhoto, token);

                return (
                  <Card key={c._id} className="bg-white border border-border-color p-3 flex gap-3 text-xs">
                    <div className="w-14 h-16 rounded bg-gray-100 overflow-hidden shrink-0">
                      {casePhoto ? (
                        <img src={casePhoto} alt="Ref" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">No Photo</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="font-bold text-sm truncate">{c.name || c.familyMemberId?.name || 'Unnamed'}</p>
                      <p className="text-text-muted">Age: {c.age ?? c.familyMemberId?.age ?? 'N/A'} • {c.gender || 'N/A'}</p>
                      {c.contactPhone && (
                        <a href={`tel:${c.contactPhone}`} className="inline-flex items-center gap-1 text-blue-700 font-mono hover:underline">
                          <Phone className="w-3 h-3" /> {c.contactPhone}
                        </a>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
