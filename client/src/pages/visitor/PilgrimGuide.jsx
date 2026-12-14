import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import api from '../../lib/api';
import PageHeader from '../../components/common/PageHeader';
import { Button } from '../../components/ui/Button';
import RoutingMachine from '../../components/map/RoutingMachine';
import {
  AREA_LABELS,
  AREA_PRESET_COORDS,
  fetchLiveWeather,
  haversineKm,
} from '../../lib/geoWeather';
import {
  Hotel,
  Landmark,
  CalendarDays,
  Bus,
  HeartHandshake,
  CloudSun,
  Sun,
  CloudRain,
  CloudFog,
  CloudLightning,
  LocateFixed,
  Navigation as NavIcon,
  Phone,
  Clock,
  MapPin,
  Loader2,
  Droplets,
  Wind,
  ExternalLink,
  Search,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const DEFAULT_NASHIK_COORDS = { lat: 19.9997, lng: 73.7921 };

const templeMarkerIcon = L.divIcon({
  className: 'kumbh-temple-marker',
  html: `<div style="background:#5B1218;color:#D99B26;width:28px;height:28px;border-radius:50%;border:2px solid #FFFDF9;box-shadow:0 2px 6px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:13px;">ॐ</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const placeMarkerIcon = L.divIcon({
  className: 'kumbh-place-marker',
  html: `<div style="background:#C24D1B;width:20px;height:20px;border-radius:50%;border:2.5px solid #FFFDF9;box-shadow:0 2px 6px rgba(0,0,0,.4);"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const visitorGpsIcon = L.divIcon({
  className: 'kumbh-gps-marker',
  html: `<div style="background:#2563EB;width:16px;height:16px;border-radius:50%;border:3px solid #FFFFFF;box-shadow:0 0 0 5px rgba(37,99,235,.25);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function WeatherIcon({ kind, className = 'w-6 h-6' }) {
  if (kind === 'rain') return <CloudRain className={className} />;
  if (kind === 'fog') return <CloudFog className={className} />;
  if (kind === 'storm') return <CloudLightning className={className} />;
  if (kind === 'cloud') return <CloudSun className={className} />;
  return <Sun className={className} />;
}

function MapFlyTo({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.flyTo(center, 14, { duration: 0.7 });
    }
  }, [center, map]);
  return null;
}

const TABS = [
  { id: 'hotel', label: 'Hotels & Stays', icon: Hotel },
  { id: 'temple', label: 'Temples & Map', icon: Landmark },
  { id: 'event', label: 'Kumbh Dates & Parvani', icon: CalendarDays },
  { id: 'transport', label: 'Citilinc Buses & Stops', icon: Bus },
  { id: 'facility', label: 'Facilities & Helplines', icon: HeartHandshake },
];

export default function PilgrimGuide({ initialTab = 'hotel' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [areaFilter, setAreaFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Visitor Live GPS state
  const [userCoords, setUserCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // 'idle' | 'locating' | 'granted' | 'denied'
  const [sortNearest, setSortNearest] = useState(true);

  // Weather state
  const [weatherCity, setWeatherCity] = useState('nashik');
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(null);

  // Map Routing state
  const [routeTarget, setRouteTarget] = useState(null);
  const [mapFocus, setMapFocus] = useState([DEFAULT_NASHIK_COORDS.lat, DEFAULT_NASHIK_COORDS.lng]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const detectLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        setGpsStatus('granted');
        setSortNearest(true);
        setMapFocus([coords.lat, coords.lng]);
      },
      () => {
        setGpsStatus('denied');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    detectLocation();
  }, []);

  useEffect(() => {
    let active = true;
    setWeatherLoading(true);
    setWeatherError(null);
    fetchLiveWeather(weatherCity)
      .then((data) => {
        if (active) setWeather(data);
      })
      .catch(() => {
        if (active) setWeatherError('Live weather offline — check connection.');
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });
    return () => {
      active = false;
    };
  }, [weatherCity]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/api/visitor-guide')
      .then((res) => {
        if (active) {
          const list = res.data?.data?.items || res.data?.items || [];
          setItems(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reference point for distance: visitor GPS if granted, or selected area center (e.g., Panchvati/Trimbak)
  const originPoint = useMemo(() => {
    if (userCoords) return userCoords;
    if (areaFilter !== 'all' && AREA_PRESET_COORDS[areaFilter]) {
      return AREA_PRESET_COORDS[areaFilter];
    }
    return DEFAULT_NASHIK_COORDS;
  }, [userCoords, areaFilter]);

  const enrichedItems = useMemo(() => {
    return items
      .filter((item) => item.category === activeTab)
      .filter((item) => areaFilter === 'all' || item.area === areaFilter || item.area === 'all')
      .filter((item) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          item.title?.toLowerCase().includes(q) ||
          item.subtitle?.toLowerCase().includes(q) ||
          item.address?.toLowerCase().includes(q) ||
          item.routeNumber?.toLowerCase().includes(q) ||
          item.stopsSummary?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q)
        );
      })
      .map((item) => ({
        ...item,
        distanceKm: haversineKm(originPoint.lat, originPoint.lng, item.latitude, item.longitude),
      }))
      .sort((a, b) => {
        if (sortNearest && activeTab !== 'event') {
          if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
          if (a.distanceKm != null) return -1;
          if (b.distanceKm != null) return 1;
        }
        return Number(Boolean(b.isHighlight)) - Number(Boolean(a.isHighlight));
      });
  }, [items, activeTab, areaFilter, searchTerm, originPoint, sortNearest]);

  const mapItems = useMemo(
    () => enrichedItems.filter((i) => i.latitude != null && i.longitude != null),
    [enrichedItems]
  );

  const handleNavigatePlace = (item) => {
    if (item.latitude == null || item.longitude == null) return;
    setRouteTarget(item);
    setMapFocus([item.latitude, item.longitude]);
    if (activeTab !== 'temple') {
      setActiveTab('temple');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Pilgrim Convenience & City Guide"
        subtitle="Live Nashik & Trimbak weather, nearby stays, temple routes, Parvani dates, and Citilinc bus services."
        backTo="/visitor"
        badge="Nashik • Trimbakeshwar"
      />

      {/* Live Open-Meteo Weather Banner */}
      <section className="kumbh-hero-gradient rounded-2xl p-5 text-white shadow-md border border-accent-gold/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-accent-gold font-semibold">
                Live Weather Forecast
              </span>
              <div className="inline-flex rounded-full bg-white/15 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setWeatherCity('nashik')}
                  className={cn(
                    'px-2.5 py-0.5 rounded-full transition-colors cursor-pointer',
                    weatherCity === 'nashik'
                      ? 'bg-accent-gold text-brand-kumkum font-bold'
                      : 'text-amber-100 hover:text-white'
                  )}
                >
                  Nashik / Panchvati
                </button>
                <button
                  type="button"
                  onClick={() => setWeatherCity('trimbak')}
                  className={cn(
                    'px-2.5 py-0.5 rounded-full transition-colors cursor-pointer',
                    weatherCity === 'trimbak'
                      ? 'bg-accent-gold text-brand-kumkum font-bold'
                      : 'text-amber-100 hover:text-white'
                  )}
                >
                  Trimbakeshwar
                </button>
              </div>
            </div>

            {weatherLoading ? (
              <div className="flex items-center gap-2 text-sm text-amber-100 py-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading live Nashik weather...
              </div>
            ) : weatherError || !weather ? (
              <p className="text-xs text-amber-200">{weatherError}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-5 pt-1">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-accent-gold">
                    <WeatherIcon kind={weather.current.meta.kind} className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span data-no-translate="true" className="text-3xl font-bold tabular-nums">
                        {weather.current.temp}°C
                      </span>
                      <span className="text-sm text-amber-100 font-medium">
                        {weather.current.meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-amber-100/80">
                      Feels like <span data-no-translate="true">{weather.current.feelsLike}°C</span> •{' '}
                      <span className="inline-flex items-center gap-1">
                        <Droplets className="w-3 h-3" />{' '}
                        <span data-no-translate="true">{weather.current.humidity}%</span>
                      </span>{' '}
                      •{' '}
                      <span className="inline-flex items-center gap-1">
                        <Wind className="w-3 h-3" />{' '}
                        <span data-no-translate="true">{weather.current.wind} km/h</span>
                      </span>
                    </p>
                  </div>
                </div>

                <p className="text-xs bg-white/10 px-3 py-2 rounded-xl text-amber-50 max-w-sm">
                  {weather.current.meta.tip}
                </p>
              </div>
            )}
          </div>

          {/* 5-Day Mini Forecast */}
          {weather?.daily?.length > 0 && (
            <div className="grid grid-cols-5 gap-2 shrink-0">
              {weather.daily.map((day) => (
                <div
                  key={day.date}
                  className="bg-white/10 rounded-xl px-2.5 py-2 text-center min-w-[60px]"
                >
                  <p data-no-translate="true" className="text-[10px] font-mono text-amber-200">
                    {new Date(day.date).toLocaleDateString(undefined, { weekday: 'short' })}
                  </p>
                  <div className="flex justify-center my-1 text-accent-gold">
                    <WeatherIcon kind={day.meta.kind} className="w-4 h-4" />
                  </div>
                  <p data-no-translate="true" className="text-xs font-bold tabular-nums">
                    {day.max}°
                  </p>
                  <p data-no-translate="true" className="text-[10px] text-amber-100/75 tabular-nums">
                    {day.min}°
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tabs & Live GPS Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-brand-maroon text-white shadow-sm'
                    : 'bg-bg-panel text-brand-maroon hover:bg-amber-50 border border-border-color'
                )}
              >
                <Icon className={cn('w-4 h-4', active ? 'text-accent-gold' : 'text-brand-saffron')} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Location & Filter Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-bg-panel border border-border-color rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={detectLocation}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer',
                gpsStatus === 'granted'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-brand-maroon border border-amber-200 hover:bg-amber-100'
              )}
            >
              <LocateFixed className={cn('w-3.5 h-3.5', gpsStatus === 'locating' && 'animate-spin')} />
              {gpsStatus === 'granted'
                ? 'GPS Active (Sorted Nearest)'
                : gpsStatus === 'locating'
                  ? 'Detecting Location...'
                  : 'Use My GPS Location'}
            </button>

            {['all', 'panchvati', 'trimbak', 'ramkund', 'tapovan', 'nashik_road'].map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setAreaFilter(area)}
                className={cn(
                  'px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
                  areaFilter === area
                    ? 'bg-brand-maroon text-white'
                    : 'bg-bg-base text-text-muted hover:text-brand-maroon'
                )}
              >
                {AREA_LABELS[area]}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, stop, area..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-border-color rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-saffron/30"
            />
          </div>
        </div>
      </div>

      {/* Interactive Temple & Places Map when viewing Temples & Map */}
      {activeTab === 'temple' && (
        <div className="bg-bg-panel border border-border-color rounded-2xl overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-border-color flex flex-wrap items-center justify-between gap-2 bg-[#FAF5EB]">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-maroon">
              <NavIcon className="w-4 h-4 text-brand-saffron" />
              <span>
                {routeTarget
                  ? `Showing Route to: ${routeTarget.title}`
                  : 'Tap any sacred temple pin or click "Route on Map" below for directions'}
              </span>
            </div>
            {routeTarget && (
              <div className="flex items-center gap-2">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${routeTarget.latitude},${routeTarget.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-saffron hover:underline"
                >
                  Google Maps <ExternalLink className="w-3 h-3" />
                </a>
                <Button size="sm" variant="outline" onClick={() => setRouteTarget(null)}>
                  Clear Route
                </Button>
              </div>
            )}
          </div>

          <div className="h-[340px] w-full relative z-0">
            <MapContainer
              center={mapFocus}
              zoom={13}
              className="h-full w-full"
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapFlyTo center={mapFocus} />

              <Marker
                position={[originPoint.lat, originPoint.lng]}
                icon={visitorGpsIcon}
              >
                <Tooltip direction="top">
                  {userCoords ? 'Your Current Location' : 'Reference Sector Point'}
                </Tooltip>
              </Marker>

              {mapItems.map((place) => (
                <Marker
                  key={place._id}
                  position={[place.latitude, place.longitude]}
                  icon={place.category === 'temple' ? templeMarkerIcon : placeMarkerIcon}
                >
                  <Popup>
                    <div className="text-xs space-y-1 max-w-[200px]">
                      <p className="font-bold text-brand-maroon">{place.title}</p>
                      <p className="text-gray-600">{place.timings || place.address}</p>
                      {place.distanceKm != null && (
                        <p className="font-mono text-emerald-700 font-semibold">
                          {place.distanceKm.toFixed(1)} km away
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => handleNavigatePlace(place)}
                        className="mt-1 w-full px-2 py-1 rounded bg-brand-maroon text-white font-semibold"
                      >
                        Show Route Here
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {routeTarget && (
                <RoutingMachine
                  start={[originPoint.lat, originPoint.lng]}
                  end={[routeTarget.latitude, routeTarget.longitude]}
                />
              )}
            </MapContainer>
          </div>
        </div>
      )}

      {/* Results List (Unified panel without heavy card clutter) */}
      {loading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="w-7 h-7 animate-spin text-brand-maroon" />
        </div>
      ) : enrichedItems.length === 0 ? (
        <div className="text-center py-12 px-4 bg-bg-panel border border-dashed border-border-color rounded-2xl text-sm text-text-muted">
          No entries found for this filter. Try selecting "All Sectors" or clearing your search.
        </div>
      ) : (
        <div className="bg-bg-panel border border-border-color rounded-2xl shadow-xs divide-y divide-border-color/70 overflow-hidden">
          {enrichedItems.map((item) => (
            <div
              key={item._id}
              className="p-4 sm:p-5 hover:bg-[#FAF5EB]/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {item.isHighlight && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-gold/20 text-brand-maroon text-[10px] font-bold uppercase tracking-wider">
                      <Sparkles className="w-3 h-3 text-brand-saffron" /> Recommended
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-bg-base border border-border-color text-[11px] font-medium text-text-muted">
                    {AREA_LABELS[item.area] || item.area}
                  </span>
                  {item.routeNumber && (
                    <span data-no-translate="true" className="px-2.5 py-0.5 rounded-full bg-brand-maroon text-white text-[11px] font-mono font-semibold">
                      {item.routeNumber}
                    </span>
                  )}
                  {item.eventDate && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-brand-maroon text-[11px] font-semibold">
                      {item.eventDate}
                    </span>
                  )}
                  {item.distanceKm != null && (
                    <span data-no-translate="true" className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-mono font-semibold">
                      {item.distanceKm.toFixed(1)} km away
                    </span>
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-serif font-bold text-brand-maroon">
                  {item.title}
                </h3>

                {item.subtitle && (
                  <p className="text-xs font-semibold text-brand-saffron">{item.subtitle}</p>
                )}

                {item.description && (
                  <p className="text-xs sm:text-sm text-text-muted max-w-3xl leading-relaxed">
                    {item.description}
                  </p>
                )}

                {item.stopsSummary && (
                  <p className="text-xs font-medium text-text-primary bg-[#FAF5EB] inline-block px-3 py-1 rounded-lg border border-border-color/70">
                    Stops: {item.stopsSummary}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-text-muted">
                  {item.address && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-saffron shrink-0" />
                      {item.address}
                    </span>
                  )}
                  {item.timings && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-brand-saffron shrink-0" />
                      {item.timings}
                    </span>
                  )}
                  {item.priceRange && (
                    <span data-no-translate="true" className="font-semibold text-emerald-700">
                      {item.priceRange}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {item.contactPhone && (
                  <a href={`tel:${item.contactPhone}`}>
                    <Button type="button" variant="outline" size="sm" className="gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span data-no-translate="true">{item.contactPhone}</span>
                    </Button>
                  </a>
                )}

                {item.latitude != null && item.longitude != null && (
                  <>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => handleNavigatePlace(item)}
                      className="gap-1.5"
                    >
                      <NavIcon className="w-3.5 h-3.5" />
                      Route on Map
                    </Button>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button type="button" variant="outline" size="sm" className="gap-1.5">
                        <ExternalLink className="w-3.5 h-3.5" />
                        Maps App
                      </Button>
                    </a>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
