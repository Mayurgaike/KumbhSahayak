import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import useAuthStore from '../../store/useAuthStore';
import PageHeader from '../../components/common/PageHeader';
import { getRoleHomePath } from '../../components/layout/SidebarLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { showAlert, showConfirm } from '../../store/useModalStore';
import { AREA_LABELS, AREA_PRESET_COORDS } from '../../lib/geoWeather';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Hotel,
  Landmark,
  CalendarDays,
  Bus,
  HeartHandshake,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const CATEGORIES = [
  { id: 'hotel', label: 'Hotels & Stays', icon: Hotel },
  { id: 'temple', label: 'Temples & Ghats', icon: Landmark },
  { id: 'event', label: 'Kumbh Dates & Parvani', icon: CalendarDays },
  { id: 'transport', label: 'Citilinc Buses & Stops', icon: Bus },
  { id: 'facility', label: 'Facilities & Helplines', icon: HeartHandshake },
];

const EMPTY_FORM = {
  category: 'hotel',
  title: '',
  area: 'panchvati',
  subtitle: '',
  description: '',
  address: '',
  latitude: '',
  longitude: '',
  contactPhone: '',
  priceRange: '',
  timings: '',
  routeNumber: '',
  stopsSummary: '',
  eventDate: '',
  isHighlight: false,
};

export default function ManageVisitorGuide() {
  const { user } = useAuthStore();
  const [activeCategory, setActiveCategory] = useState('hotel');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/visitor-guide');
      const list = res.data?.data?.items || res.data?.items || [];
      setItems(Array.isArray(list) ? list : []);
    } catch {
      await showAlert({
        title: 'Load Error',
        message: 'Failed to load visitor guide entries.',
        variant: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const openCreateModal = () => {
    const preset = AREA_PRESET_COORDS.panchvati;
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category: activeCategory,
      latitude: activeCategory === 'event' ? '' : String(preset.lat),
      longitude: activeCategory === 'event' ? '' : String(preset.lng),
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item._id);
    setForm({
      category: item.category || activeCategory,
      title: item.title || '',
      area: item.area || 'panchvati',
      subtitle: item.subtitle || '',
      description: item.description || '',
      address: item.address || '',
      latitude: item.latitude != null ? String(item.latitude) : '',
      longitude: item.longitude != null ? String(item.longitude) : '',
      contactPhone: item.contactPhone || '',
      priceRange: item.priceRange || '',
      timings: item.timings || '',
      routeNumber: item.routeNumber || '',
      stopsSummary: item.stopsSummary || '',
      eventDate: item.eventDate || '',
      isHighlight: Boolean(item.isHighlight),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      await showAlert({ title: 'Required', message: 'Title is required.', variant: 'warning' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        latitude: form.latitude !== '' ? Number(form.latitude) : null,
        longitude: form.longitude !== '' ? Number(form.longitude) : null,
      };
      if (editingId) {
        await api.patch(`/api/visitor-guide/${editingId}`, payload);
      } else {
        await api.post('/api/visitor-guide', payload);
      }
      setModalOpen(false);
      fetchItems();
      await showAlert({
        title: editingId ? 'Entry Updated' : 'Entry Added',
        message: 'Visitors can now see this update live in the Pilgrim Guide.',
        variant: 'success',
      });
    } catch (err) {
      await showAlert({
        title: 'Save Failed',
        message: err.response?.data?.error?.message || 'Failed to save entry.',
        variant: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const ok = await showConfirm({
      title: 'Delete Guide Entry',
      message: `Remove "${item.title}" from the Pilgrim Guide?`,
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      await api.delete(`/api/visitor-guide/${item._id}`);
      fetchItems();
    } catch (err) {
      await showAlert({
        title: 'Delete Failed',
        message: err.response?.data?.error?.message || 'Could not remove entry.',
        variant: 'danger',
      });
    }
  };

  const filtered = items.filter((item) => item.category === activeCategory);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Visitor Guide Manager"
        subtitle="Dynamically add, edit, or update hotels, temples, Parvani dates, and Citilinc bus routes for pilgrims."
        backTo={getRoleHomePath(user?.role)}
        actions={
          <Button type="button" onClick={openCreateModal} className="gap-2">
            <Plus className="w-4 h-4" />
            Add {CATEGORIES.find((c) => c.id === activeCategory)?.label}
          </Button>
        }
      />

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = activeCategory === cat.id;
          const count = items.filter((i) => i.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                active
                  ? 'bg-brand-maroon text-white shadow-sm'
                  : 'bg-bg-panel border border-border-color text-brand-maroon hover:bg-amber-50'
              )}
            >
              <Icon className={cn('w-4 h-4', active ? 'text-accent-gold' : 'text-brand-saffron')} />
              <span>{cat.label}</span>
              <span
                data-no-translate="true"
                className={cn(
                  'text-[10px] font-mono px-1.5 py-0.5 rounded-full',
                  active ? 'bg-white/20 text-white' : 'bg-bg-base text-text-muted'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Items Table / Roster */}
      {loading ? (
        <div className="flex justify-center items-center h-48">
          <Loader2 className="w-8 h-8 animate-spin text-brand-maroon" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-bg-panel border border-dashed border-border-color rounded-2xl text-sm text-text-muted">
          No entries in this category yet. Click Add above to publish one for visitors.
        </div>
      ) : (
        <div className="bg-bg-panel border border-border-color rounded-2xl divide-y divide-border-color/70 overflow-hidden shadow-xs">
          {filtered.map((item) => (
            <div
              key={item._id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF5EB]/50"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {item.isHighlight && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-gold/25 text-brand-maroon text-[10px] font-bold">
                      <Sparkles className="w-3 h-3 text-brand-saffron" /> Featured
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-bg-base border border-border-color text-[11px] font-medium text-text-muted">
                    {AREA_LABELS[item.area] || item.area}
                  </span>
                  {item.routeNumber && (
                    <span className="px-2 py-0.5 rounded-full bg-brand-maroon text-white text-[11px] font-mono">
                      {item.routeNumber}
                    </span>
                  )}
                  {item.eventDate && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-brand-maroon text-[11px] font-semibold">
                      {item.eventDate}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-serif font-bold text-brand-maroon">{item.title}</h3>
                {item.subtitle && <p className="text-xs font-medium text-brand-saffron">{item.subtitle}</p>}
                {item.address && (
                  <p className="text-xs text-text-muted flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-brand-saffron" /> {item.address}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button type="button" variant="outline" size="sm" onClick={() => openEditModal(item)} className="gap-1.5">
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Button>
                <Button type="button" variant="danger" size="sm" onClick={() => handleDelete(item)} className="gap-1.5">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Pilgrim Guide Entry' : 'Add New Pilgrim Guide Entry'}
        size="lg"
        footer={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="guide-entry-form" size="sm" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish to Visitors'}
            </Button>
          </>
        }
      >
        <form id="guide-entry-form" onSubmit={handleSave} className="space-y-3.5 max-h-[65vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full h-10 px-3 bg-white border border-border-color rounded-lg text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Area / Sector</label>
              <select
                value={form.area}
                onChange={(e) => {
                  const newArea = e.target.value;
                  const preset = AREA_PRESET_COORDS[newArea];
                  setForm({
                    ...form,
                    area: newArea,
                    latitude: preset && !editingId ? String(preset.lat) : form.latitude,
                    longitude: preset && !editingId ? String(preset.lng) : form.longitude,
                  });
                }}
                className="w-full h-10 px-3 bg-white border border-border-color rounded-lg text-sm"
              >
                {Object.entries(AREA_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Title / Place Name *</label>
            <Input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Panchavati Pilgrim Inn / Citilinc Route 104 / Shahi Snan II"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subtitle / Short Tag</label>
              <Input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="e.g. Family Rooms / Jyotirlinga Shrine"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Timings / Frequency</label>
              <Input
                value={form.timings}
                onChange={(e) => setForm({ ...form, timings: e.target.value })}
                placeholder="e.g. 5:00 AM – 10:00 PM / Every 15 mins"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description / Guidance</label>
            <textarea
              rows="2"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Helpful pilgrim information..."
              className="w-full px-3 py-2 bg-white border border-border-color rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Address / Landmark</label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="e.g. Near Ramkund East Gate, Panchvati"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Contact Phone</label>
              <Input
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                placeholder="e.g. 0253-2512233 / 108"
              />
            </div>
          </div>

          {form.category === 'hotel' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Price / Tariff Range</label>
              <Input
                value={form.priceRange}
                onChange={(e) => setForm({ ...form, priceRange: e.target.value })}
                placeholder="e.g. ₹600 – ₹1,400 / night"
              />
            </div>
          )}

          {form.category === 'event' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Parvani / Event Date</label>
              <Input
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                placeholder="e.g. 29 August 2027 (Shravan Amavasya)"
              />
            </div>
          )}

          {form.category === 'transport' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Citilinc Route / Bus No.</label>
                <Input
                  value={form.routeNumber}
                  onChange={(e) => setForm({ ...form, routeNumber: e.target.value })}
                  placeholder="e.g. Bus 101"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Key Stops Summary</label>
                <Input
                  value={form.stopsSummary}
                  onChange={(e) => setForm({ ...form, stopsSummary: e.target.value })}
                  placeholder="CBS • Panchvati • Tapovan"
                />
              </div>
            </div>
          )}

          {form.category !== 'event' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Latitude (for GPS & Map)</label>
                <Input
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  placeholder="20.0018"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Longitude (for GPS & Map)</label>
                <Input
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  placeholder="73.7949"
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.isHighlight}
              onChange={(e) => setForm({ ...form, isHighlight: e.target.checked })}
              className="h-4 w-4 text-brand-maroon"
            />
            Highlight as Recommended / Major Event for visitors
          </label>
        </form>
      </Modal>
    </div>
  );
}
