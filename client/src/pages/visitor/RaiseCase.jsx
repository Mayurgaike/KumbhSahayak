import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import PageHeader from '../../components/common/PageHeader';
import { Input } from '../../components/ui/Input';
import { Loader2, Upload, AlertTriangle } from 'lucide-react';
import { getPhotoUrl } from '../../lib/utils';

export default function RaiseCase() {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuthStore();

  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [clothingDescription, setClothingDescription] = useState('');
  const [lastSeenLocationDescription, setLastSeenLocationDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  useEffect(() => {
    const fetchMember = async () => {
      try {
        const res = await api.get('/api/family-members');
        const found = (res.data.familyMembers || []).find((m) => m._id === memberId);
        if (found) {
          setMember(found);
        } else {
          setError('Family member not found.');
        }
      } catch {
        setError('Failed to fetch family member.');
      } finally {
        setLoading(false);
      }
    };
    fetchMember();
  }, [memberId]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('familyMemberId', memberId);
      if (clothingDescription.trim()) {
        formData.append('clothingDescription', clothingDescription.trim());
      }
      if (lastSeenLocationDescription.trim()) {
        formData.append('lastSeenLocationDescription', lastSeenLocationDescription.trim());
      }
      if (photo) {
        formData.append('photo', photo);
      }

      await api.post('/api/lost-person-cases', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      navigate('/visitor');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to raise case. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="max-w-xl mx-auto mt-8 p-4 text-center">
        <p className="text-status-sos">{error}</p>
        <Link to="/visitor">
          <Button variant="outline" className="mt-4">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const memberPhoto = getPhotoUrl(member.photoUrl, token);

  return (
    <div className="max-w-xl mx-auto pb-8 space-y-4">
      <PageHeader
        title="Report Missing Person"
        subtitle={`Notify volunteers and help booths about ${member.name}.`}
        backTo="/visitor"
      />

      <Card className="bg-bg-panel border-status-sos/50 shadow-sm overflow-hidden">
        <div className="bg-status-sos/10 px-5 py-2.5 border-b border-status-sos/20 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-status-sos" />
          <p className="text-xs font-bold uppercase tracking-wider text-status-sos">Emergency Missing Alert</p>
        </div>

        <CardContent className="p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 text-sm bg-status-sos/10 text-status-sos border border-status-sos/20 rounded font-medium">
                {error}
              </div>
            )}

            <div className="bg-bg-base p-3 rounded-md border border-border-color flex gap-3 items-center">
              {memberPhoto ? (
                <img src={memberPhoto} alt={member.name} className="w-14 h-14 rounded-full object-cover border border-border-color" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gray-200 border border-border-color flex items-center justify-center text-[10px] text-gray-500">
                  No Photo
                </div>
              )}
              <div>
                <p className="font-bold text-text-primary">{member.name}</p>
                <p className="text-xs text-text-muted">Age: {member.age} {member.gender ? `• ${member.gender}` : ''}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-text-primary">
                Last Seen Location (Optional)
              </label>
              <Input
                value={lastSeenLocationDescription}
                onChange={(e) => setLastSeenLocationDescription(e.target.value)}
                placeholder="e.g. Near Ramkund Ghat Gate 2"
                className="bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-text-primary">
                Clothing & Notes (Optional)
              </label>
              <Input
                value={clothingDescription}
                onChange={(e) => setClothingDescription(e.target.value)}
                placeholder="e.g. Yellow shirt, blue jeans, red cap"
                className="bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-text-primary">
                Recent Photo (Optional)
              </label>
              <div className="flex items-center gap-4 relative">
                {photoPreview ? (
                  <img src={photoPreview} alt="Preview" className="w-20 h-20 rounded object-cover border border-border-color" />
                ) : (
                  <div className="w-20 h-20 rounded bg-bg-base border border-dashed border-border-color flex flex-col items-center justify-center text-text-muted">
                    <Upload className="w-5 h-5 mb-1" />
                    <span className="text-[10px] uppercase font-bold">Upload</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="absolute inset-0 w-20 h-20 opacity-0 cursor-pointer"
                />
                {photoPreview && (
                  <Button type="button" variant="outline" size="sm" onClick={() => { setPhoto(null); setPhotoPreview(null); }}>
                    Clear
                  </Button>
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-status-sos hover:bg-red-700 text-white font-bold py-5 text-base"
            >
              {submitting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending Alert...</>
              ) : (
                'Report Missing & Start Search'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
