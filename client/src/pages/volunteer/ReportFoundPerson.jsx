import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
  Camera,
  Upload,
  UserCheck,
  Search,
  AlertTriangle,
  CheckCircle2,
  Phone,
  MapPin,
  ArrowLeft,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Check,
  X,
  ExternalLink,
  Users
} from 'lucide-react';
import { cn } from '../../lib/utils';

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

  // Load Zones for Sector selection
  useEffect(() => {
    const fetchZones = async () => {
      try {
        const res = await api.get('/api/zones/public/status');
        const zoneList = res.data?.zones || [];
        setZones(zoneList);
        if (zoneList.length > 0) {
          // Default to user's assigned zone if present, else first zone
          const userZone = zoneList.find(z => z._id === user?.zoneId);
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
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description || description.trim().length < 3) {
      setError('Please provide a brief description of the found individual (e.g. clothing, condition).');
      return;
    }
    if (!currentCustodyPoint) {
      setError('Please select the current custody sector or help booth.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      if (photo) {
        formData.append('photo', photo);
      }
      if (estimatedAge) {
        formData.append('estimatedAge', estimatedAge);
      }
      formData.append('gender', gender);
      formData.append('currentCustodyPoint', currentCustodyPoint);
      formData.append('description', description);
      if (locationDescription) {
        formData.append('locationDescription', locationDescription);
      }

      const res = await api.post('/api/found-persons', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const data = res.data?.data || res.data;
      setFoundRecord(data);
      setCandidates(data.candidates || []);

      // Also fetch open active cases for volunteer manual comparison fallback
      try {
        const activeRes = await api.get('/api/lost-person-cases?status=active');
        const openCases = activeRes.data?.cases || activeRes.data?.data || (Array.isArray(activeRes.data) ? activeRes.data : []);
        setActiveCases(openCases);
      } catch (activeErr) {
        console.warn('Could not load active cases fallback', activeErr);
      }

    } catch (err) {
      console.error('Registration failed', err);
      setError(err.response?.data?.error?.message || 'Failed to register found person.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmMatch = async (candidateId) => {
    setActionLoading(candidateId);
    try {
      const res = await api.post(`/api/matches/${candidateId}/confirm`, {
        notes: `Confirmed by field volunteer ${user?.name || user?.id} at scene`
      });
      setConfirmedMatch(res.data?.data || res.data);
      // Update local candidate status
      setCandidates(prev => prev.map(c => c._id === candidateId ? { ...c, status: 'confirmed' } : c));
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to confirm match.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectMatch = async (candidateId) => {
    setActionLoading(candidateId);
    try {
      await api.post(`/api/matches/${candidateId}/reject`, {
        rejectionReason: 'Visual inspection did not match person found.'
      });
      setCandidates(prev => prev.filter(c => c._id !== candidateId));
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to reject match.');
    } finally {
      setActionLoading(null);
    }
  };

  const filteredActiveCases = activeCases.filter(c => {
    if (!activeSearchFilter) return true;
    const term = activeSearchFilter.toLowerCase();
    const name = (c.name || c.familyMemberId?.name || '').toLowerCase();
    const desc = (c.clothingDescription || '').toLowerCase();
    const loc = (c.lastSeenLocation?.description || '').toLowerCase();
    return name.includes(term) || desc.includes(term) || loc.includes(term);
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex items-center gap-4 border-b border-border-color pb-4">
        <Link to="/volunteer">
          <Button variant="ghost" size="icon" className="shrink-0 text-text-muted hover:text-text-primary">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-serif text-brand-maroon tracking-tight">Report Found Person</h1>
          <p className="text-sm text-text-muted mt-0.5">
            Capture a photo to immediately match against all active missing complaints in the Mela network.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-status-sos/10 border border-status-sos/30 text-status-sos text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* VIEW 1: REGISTRATION & PHOTO CAPTURE FORM (if not yet submitted) */}
      {!foundRecord ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="bg-bg-panel border-border-color shadow-sm overflow-hidden">
            <CardHeader className="bg-amber-50/70 border-b border-amber-200/50 pb-3">
              <CardTitle className="text-base text-amber-900 flex items-center gap-2">
                <Camera className="w-5 h-5 text-amber-700" />
                Step 1: Capture or Upload Photo
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="w-40 h-44 border-2 border-dashed border-border-color rounded-xl bg-gray-50 flex flex-col items-center justify-center overflow-hidden shrink-0 relative group">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Found Person" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center p-3 text-text-muted">
                      <Camera className="w-8 h-8 mx-auto mb-1 opacity-50" />
                      <span className="text-[11px] font-bold uppercase tracking-wider block">No Photo</span>
                      <span className="text-[10px] text-gray-400">Required for visual match</span>
                    </div>
                  )}
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                      className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-3 flex-1 w-full text-center sm:text-left">
                  <p className="text-sm font-semibold text-text-primary">
                    Take a clear front-facing picture of the lost person
                  </p>
                  <p className="text-xs text-text-muted leading-relaxed">
                    The photo is evaluated against guardian reports and reference photos in real time. EXIF location metadata is automatically scrubbed for security.
                  </p>

                  {/* Hidden Inputs */}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={cameraInputRef}
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />

                  <div className="flex flex-wrap gap-2 pt-1 justify-center sm:justify-start">
                    <Button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="bg-brand-maroon hover:bg-red-900 text-white text-xs font-bold gap-1.5"
                    >
                      <Camera className="w-4 h-4" /> Open Camera
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-bold gap-1.5"
                    >
                      <Upload className="w-4 h-4" /> Upload from Gallery
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-bg-panel border-border-color shadow-sm">
            <CardHeader className="bg-gray-50 border-b border-border-color pb-3">
              <CardTitle className="text-base text-text-primary flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-brand-maroon" />
                Step 2: Person & Location Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Estimated Age */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Estimated Age *
                  </label>
                  <Input
                    type="number"
                    min="0"
                    max="110"
                    placeholder="e.g. 6"
                    value={estimatedAge}
                    onChange={(e) => setEstimatedAge(e.target.value)}
                    className="bg-white"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] text-text-muted self-center">Quick pick:</span>
                    {[4, 7, 12, 16, 25, 45, 65].map(a => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setEstimatedAge(String(a))}
                        className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold border transition-colors",
                          estimatedAge === String(a)
                            ? "bg-brand-maroon text-white border-brand-maroon"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200"
                        )}
                      >
                        {a} yrs
                      </button>
                    ))}
                  </div>
                </div>

                {/* Gender */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Gender *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['male', 'female', 'other'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={cn(
                          "py-2 rounded-md font-bold text-xs uppercase tracking-wider border transition-colors",
                          gender === g
                            ? "bg-brand-maroon text-white border-brand-maroon shadow-sm"
                            : "bg-white text-text-primary border-border-color hover:bg-gray-50"
                        )}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Sector / Custody Point */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-accent-gold" />
                    Current Custody Sector / Booth *
                  </label>
                  {loadingZones ? (
                    <div className="flex items-center gap-2 text-xs text-text-muted py-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Loading sectors...
                    </div>
                  ) : (
                    <select
                      value={currentCustodyPoint}
                      onChange={(e) => setCurrentCustodyPoint(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-border-color rounded-md text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-brand-maroon"
                    >
                      {zones.map((z) => (
                        <option key={z._id} value={z._id}>
                          {z.name} ({z.code || 'Sector'})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Specific Location Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Specific Booth / Checkpoint Details
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Ramkund Help Desk #3, Gate B"
                    value={locationDescription}
                    onChange={(e) => setLocationDescription(e.target.value)}
                    className="bg-white"
                  />
                </div>
              </div>

              {/* Physical / Clothing Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-text-primary uppercase tracking-wider">
                  Clothing & Physical Description *
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g. Wearing yellow kurta, blue sneakers, carries small red backpack, speaks Marathi..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-border-color rounded-md text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-brand-maroon resize-none"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-maroon hover:bg-red-900 text-white font-bold py-6 text-base tracking-wide uppercase flex items-center justify-center gap-2 shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Registering & Comparing Against Complaints...
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5" />
                    Register & Find Matching Complaints
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </form>
      ) : (
        /* VIEW 2: INSTANT MATCHING RESULTS VIEW */
        <div className="space-y-6">
          {/* Found Person Summary Card */}
          <Card className="bg-amber-50/80 border border-amber-300 shadow-sm">
            <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-amber-300 shrink-0">
                  {foundRecord.photoUrl ? (
                    <img
                      src={`${foundRecord.photoUrl}?token=${token}`}
                      alt="Found Person"
                      className="w-full h-full object-cover"
                    />
                  ) : photoPreview ? (
                    <img src={photoPreview} alt="Found Person" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-text-muted">
                      No Photo
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-200 text-amber-900">
                      Found Person Registered
                    </span>
                    <span className="font-mono text-xs text-text-muted">ID: {foundRecord._id?.slice(-6)}</span>
                  </div>
                  <p className="text-sm font-bold text-text-primary mt-1">
                    Age ~{foundRecord.estimatedAge || 'N/A'} • {foundRecord.gender}
                  </p>
                  <p className="text-xs text-text-muted line-clamp-1">
                    {foundRecord.description}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleResetForm}
                className="shrink-0 gap-1.5 text-xs font-bold border-amber-300 text-amber-900 hover:bg-amber-100"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Report Another Person
              </Button>
            </CardContent>
          </Card>

          {/* Handover Confirmed Alert if just confirmed */}
          {confirmedMatch && (
            <div className="p-5 rounded-xl bg-purple-50 border-2 border-purple-300 text-purple-950 space-y-2">
              <div className="flex items-center gap-2 text-base font-bold text-purple-900">
                <CheckCircle2 className="w-6 h-6 text-purple-600" />
                Identity Match Confirmed!
              </div>
              <p className="text-xs text-purple-800">
                The missing case has been transitioned to <strong>MATCH_CONFIRMED</strong>. A 6-digit Handover OTP has been generated for the guardian.
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Link to="/volunteer/cases">
                  <Button className="bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> View in Cases Incident Board
                  </Button>
                </Link>
                <Link to="/volunteer/verify-passphrase">
                  <Button variant="outline" className="border-purple-300 text-purple-900 hover:bg-purple-100 text-xs font-bold">
                    Verify Handover OTP
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* SECTION A: CANDIDATE MATCHES */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border-color pb-2">
              <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-brand-maroon" />
                Matched Missing Complaints ({candidates.length})
              </h2>
              <span className="text-xs font-mono text-text-muted">
                RANKED BY SECTOR & DEMOGRAPHIC SCORE
              </span>
            </div>

            {candidates.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 border border-dashed border-gray-200 rounded-xl p-6">
                <Search className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                <h3 className="font-bold text-text-primary text-sm">No High-Confidence Automated Matches</h3>
                <p className="text-xs text-text-muted max-w-md mx-auto mt-1">
                  No open complaints immediately matched all criteria above the threshold. You can manually inspect active missing complaints below.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {candidates.map((cand) => {
                  const lostCase = cand.caseId || {};
                  const isHigh = cand.confidenceScore >= 70;
                  const isConfirmed = cand.status === 'confirmed';
                  const candidatePhoto = lostCase.photoId 
                    ? `/api/photos/${lostCase.photoId._id || lostCase.photoId}?token=${token}`
                    : (lostCase.referenceImage || lostCase.familyMemberId?.photoUrl);

                  return (
                    <Card
                      key={cand._id}
                      className={cn(
                        "overflow-hidden border-2 transition-all bg-white",
                        isConfirmed 
                          ? "border-purple-400 shadow-md"
                          : isHigh 
                            ? "border-emerald-300 shadow-sm" 
                            : "border-border-color"
                      )}
                    >
                      {/* Match header */}
                      <div className={cn(
                        "px-4 py-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white",
                        isConfirmed 
                          ? "bg-purple-700"
                          : isHigh 
                            ? "bg-emerald-600" 
                            : "bg-amber-600"
                      )}>
                        <span>
                          {isConfirmed ? 'MATCH CONFIRMED' : isHigh ? 'HIGH CONFIDENCE MATCH' : 'POTENTIAL MATCH'}
                        </span>
                        <span className="font-mono">{cand.confidenceScore.toFixed(0)}% MATCH</span>
                      </div>

                      <CardContent className="p-4 space-y-4">
                        {/* Side by side visual photo comparison */}
                        <div className="grid grid-cols-2 gap-3 bg-gray-50 p-2.5 rounded-lg border border-border-color">
                          <div className="space-y-1 text-center">
                            <span className="text-[10px] uppercase font-bold text-text-muted tracking-wider block">
                              Found Person
                            </span>
                            <div className="h-32 rounded bg-gray-200 overflow-hidden relative">
                              {photoPreview ? (
                                <img src={photoPreview} alt="Found Person" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                                  No Photo
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1 text-center">
                            <span className="text-[10px] uppercase font-bold text-text-muted tracking-wider block">
                              Reported Missing
                            </span>
                            <div className="h-32 rounded bg-gray-200 overflow-hidden relative">
                              {candidatePhoto ? (
                                <img src={candidatePhoto} alt="Missing Reference" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                                  No Reference Photo
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Complaint Details */}
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-bold text-base text-text-primary leading-tight">
                                {lostCase.name || lostCase.familyMemberId?.name || 'Unnamed Individual'}
                              </h3>
                              <p className="text-text-muted mt-0.5">
                                Age: {lostCase.age ?? lostCase.familyMemberId?.age ?? 'N/A'} • {lostCase.gender || 'N/A'}
                              </p>
                            </div>
                            <span className="font-mono text-[10px] text-text-muted bg-gray-100 px-2 py-0.5 rounded">
                              ID: {lostCase._id?.slice(-6)}
                            </span>
                          </div>

                          {lostCase.clothingDescription && (
                            <p className="text-gray-700 bg-amber-50/60 p-2 rounded border border-amber-200/50">
                              <strong className="text-text-primary">Clothing:</strong> {lostCase.clothingDescription}
                            </p>
                          )}

                          {lostCase.lastSeenLocation?.description && (
                            <p className="text-text-muted flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-brand-maroon shrink-0" />
                              <span>Last seen: {lostCase.lastSeenLocation.description}</span>
                            </p>
                          )}

                          {lostCase.contactPhone && (
                            <div className="flex items-center justify-between pt-1">
                              <span className="font-semibold text-text-muted">Guardian Phone:</span>
                              <a
                                href={`tel:${lostCase.contactPhone}`}
                                className="font-mono font-bold text-blue-700 hover:underline flex items-center gap-1"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                {lostCase.contactPhone}
                              </a>
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="pt-2 border-t border-border-color flex gap-2">
                          {isConfirmed ? (
                            <div className="w-full py-2 bg-purple-100 text-purple-900 text-center font-bold text-xs uppercase tracking-wider rounded flex items-center justify-center gap-1">
                              <CheckCircle2 className="w-4 h-4 text-purple-700" /> Match Confirmed
                            </div>
                          ) : (
                            <>
                              <Button
                                onClick={() => handleConfirmMatch(cand._id)}
                                disabled={actionLoading === cand._id}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                              >
                                {actionLoading === cand._id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                Confirm Match
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => handleRejectMatch(cand._id)}
                                disabled={actionLoading === cand._id}
                                className="text-xs font-bold border-red-200 text-red-700 hover:bg-red-50 flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" /> Not a Match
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

          {/* SECTION B: BROWSE ALL ACTIVE MISSING COMPLAINTS (FALLBACK) */}
          <div className="space-y-4 pt-6 border-t border-border-color">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                  <Users className="w-5 h-5 text-text-muted" />
                  All Open Missing Reports in Mela Network ({activeCases.length})
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Browse or search across all reported missing individuals to manually verify.
                </p>
              </div>

              {/* Search input */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
                <Input
                  type="text"
                  placeholder="Filter name, clothes, ghat..."
                  value={activeSearchFilter}
                  onChange={(e) => setActiveSearchFilter(e.target.value)}
                  className="pl-9 text-xs bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredActiveCases.map((c) => {
                const casePhoto = c.photoId
                  ? `/api/photos/${c.photoId._id || c.photoId}?token=${token}`
                  : (c.referenceImage || c.familyMemberId?.photoUrl);

                return (
                  <Card key={c._id} className="bg-white border border-border-color overflow-hidden flex flex-col text-xs">
                    <div className="flex p-3 gap-3">
                      <div className="w-16 h-20 rounded bg-gray-100 overflow-hidden shrink-0 border border-border-color">
                        {casePhoto ? (
                          <img src={casePhoto} alt="Ref" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">
                            No Photo
                          </div>
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-sm text-text-primary leading-tight">
                            {c.name || c.familyMemberId?.name || 'Unnamed'}
                          </h4>
                          <span className="font-mono text-[9px] text-gray-400">
                            ID: {c._id.slice(-4)}
                          </span>
                        </div>
                        <p className="text-text-muted">
                          Age: {c.age ?? c.familyMemberId?.age ?? 'N/A'} • {c.gender || 'N/A'}
                        </p>
                        {c.clothingDescription && (
                          <p className="text-gray-600 text-[11px] line-clamp-2">
                            {c.clothingDescription}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="p-2.5 bg-gray-50 border-t border-border-color mt-auto flex items-center justify-between">
                      {c.contactPhone ? (
                        <a
                          href={`tel:${c.contactPhone}`}
                          className="font-mono text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" /> Call Guardian
                        </a>
                      ) : (
                        <span className="text-[10px] text-text-muted">No phone</span>
                      )}

                      <Link to="/volunteer/cases" className="text-brand-maroon font-bold text-[11px] flex items-center gap-0.5 hover:underline">
                        View Board <ExternalLink className="w-3 h-3" />
                      </Link>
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
