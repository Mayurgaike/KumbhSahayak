import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../lib/api';
import { Button } from '../../components/ui/Button';
import PageHeader from '../../components/common/PageHeader';
import { Input } from '../../components/ui/Input';
import { Card, CardContent } from '../../components/ui/Card';
import { Upload, Loader2 } from 'lucide-react';

export default function AddFamilyMember() {
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'male',
    guardianContact: '',
    address: '',
    passphrase: '',
    consentGiven: true
  });
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value);
    });
    if (photo) {
      data.append('photo', photo);
    }

    try {
      await api.post('/api/family-members', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      navigate('/visitor');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to register family member');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto pb-8 space-y-5">
      <PageHeader
        title="Register Family Member"
        subtitle="Generate a digital safety QR token instantly."
        backTo="/visitor"
      />

      <Card className="bg-bg-panel border-border-color shadow-sm">
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3 text-sm text-white bg-status-sos rounded font-medium">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold tracking-wide uppercase text-accent-primary">Full Name <span className="text-status-sos">*</span></label>
              <Input name="name" value={formData.name} onChange={handleChange} required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-accent-primary">Age <span className="text-status-sos">*</span></label>
                <Input type="number" name="age" value={formData.age} onChange={handleChange} min="0" className="tabular-nums" required />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-accent-primary">Gender <span className="text-status-sos">*</span></label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full h-10 px-3 bg-white border border-border-color rounded-md text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-brand-maroon"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide uppercase text-accent-primary">Guardian Contact <span className="text-status-sos">*</span></label>
                <Input type="tel" name="guardianContact" value={formData.guardianContact} onChange={handleChange} placeholder="+91..." className="tabular-nums" required minLength={10} />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold tracking-wide uppercase text-accent-primary">Address / City <span className="text-status-sos">*</span></label>
              <Input name="address" value={formData.address} onChange={handleChange} placeholder="e.g. Pune, Maharashtra" required minLength={5} />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold tracking-wide uppercase text-accent-primary">Safety Passphrase <span className="text-status-sos">*</span></label>
              <Input name="passphrase" value={formData.passphrase} onChange={handleChange} placeholder="A secret word for volunteers to verify" required minLength={4} />
              <p className="text-xs text-text-muted mt-1">Volunteers will ask the child for this word if found.</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold tracking-wide uppercase text-accent-primary">Photo (Optional)</label>
              <div className="relative border border-dashed border-border-color rounded-lg p-4 bg-bg-base flex flex-col items-center justify-center gap-2">
                <Upload className="w-6 h-6 text-text-muted" />
                <span className="text-sm text-text-muted">
                  {photo ? photo.name : "Tap to upload photo"}
                </span>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={(e) => setPhoto(e.target.files[0])}
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1 bg-white/60 p-3 rounded border border-border-color">
              <input
                type="checkbox"
                id="consentGiven"
                name="consentGiven"
                checked={formData.consentGiven !== false}
                onChange={(e) => setFormData(prev => ({ ...prev, consentGiven: e.target.checked }))}
                className="mt-0.5 h-4 w-4 rounded border-border-color text-brand-maroon focus:ring-brand-maroon"
              />
              <label htmlFor="consentGiven" className="text-xs text-text-muted leading-relaxed cursor-pointer select-none">
                I hereby grant consent to securely store this member's details and photo for Kumbh Mela crowd safety, identification, and emergency lost-and-found matching.
              </label>
            </div>

            <Button type="submit" className="w-full mt-4" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Token...
                </>
              ) : 'Register & Generate QR'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
