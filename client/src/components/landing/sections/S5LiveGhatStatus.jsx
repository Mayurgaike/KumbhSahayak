import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio, Users, WifiOff } from 'lucide-react';
import api from '../../../lib/api';
import useT from '../../../i18n/useT';

const POLL_INTERVAL_MS = 30000;

function getDensityBadge(level) {
  switch (level?.toLowerCase()) {
    case 'critical':
      return 'bg-[#E11D48]/15 text-[#9E1B2E] border-[#E11D48]/40';
    case 'high':
      return 'bg-[#E2711D]/15 text-[#9A420A] border-[#E2711D]/40';
    case 'medium':
      return 'bg-[#E8A317]/20 text-[#7A530D] border-[#E8A317]/45';
    case 'low':
      return 'bg-[#3E8E5B]/15 text-[#225C39] border-[#3E8E5B]/40';
    default:
      return 'bg-[#2A1810]/10 text-[#2A1810]/70 border-[#B8862E]/30';
  }
}

export default function S5LiveGhatStatus() {
  const t = useT();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let active = true;

    const fetchZones = async () => {
      try {
        const res = await api.get('/api/zones/public/status', { timeout: 6000 });
        if (!active) return;
        setZones(Array.isArray(res.data?.zones) ? res.data.zones : []);
        setOffline(false);
      } catch {
        if (!active) return;
        setOffline(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchZones();
    const timer = window.setInterval(fetchZones, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <section
      id="safety"
      className="temple-parchment py-16 sm:py-24 px-4 sm:px-6 overflow-x-hidden"
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1F4E5F]">
              {t('s5.eyebrow')}
            </p>
            <h2 className="font-temple-display text-3xl sm:text-4xl text-[#5C0F1B] mt-1.5">
              {t('s5.title')}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#2A1810]/85 max-w-xl">
              {t('s5.subtitle')}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start md:self-auto px-3 py-1.5 rounded-full bg-[#1F4E5F]/10 border border-[#1F4E5F]/25 text-xs font-semibold text-[#1F4E5F]">
            <Radio className="w-3.5 h-3.5" />
            <span>{t('s5.pollNote')}</span>
          </div>
        </div>

        {/* Live Telemetry Card */}
        <div className="rounded-2xl border-2 border-[#B8862E]/60 bg-[#FFF7EA] p-5 sm:p-7 shadow-lg min-h-[190px] flex flex-col justify-between">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
              {[0, 1, 2].map((n) => (
                <div
                  key={n}
                  className="h-24 rounded-xl bg-[#F3E6CC]/80 border border-[#B8862E]/25 animate-pulse p-4"
                >
                  <div className="h-4 w-2/3 rounded bg-[#B8862E]/25" />
                  <div className="h-3 w-1/2 rounded bg-[#B8862E]/20 mt-4" />
                </div>
              ))}
            </div>
          ) : offline ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 py-4">
              <div className="w-11 h-11 rounded-full bg-[#5C0F1B]/10 text-[#5C0F1B] flex items-center justify-center shrink-0">
                <WifiOff className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-temple-display text-lg text-[#5C0F1B]">
                  {t('s5.offlineTitle')}
                </h3>
                <p className="text-sm text-[#2A1810]/80 mt-0.5">{t('s5.offlineDesc')}</p>
              </div>
            </div>
          ) : zones.length === 0 ? (
            <p className="text-sm text-[#2A1810]/80 py-6 text-center">{t('s5.emptyDesc')}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {zones.slice(0, 6).map((zone) => (
                <div
                  key={zone._id}
                  className="rounded-xl border border-[#B8862E]/35 bg-white/75 p-4 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-base text-[#5C0F1B] leading-snug">
                      {zone.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${getDensityBadge(
                        zone.currentDensity
                      )}`}
                    >
                      {zone.currentDensity || '—'}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-[#2A1810]/75">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#5C0F1B]" />
                      {t('s5.peopleLabel')}
                    </span>
                    <span className="font-mono text-sm font-semibold text-[#2A1810]">
                      {zone.currentHeadcount ?? 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-[#B8862E]/30 flex justify-end">
            <Link
              to="/public/status"
              className="temple-btn-shimmer inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[#5C0F1B] text-[#FFF7EA] hover:bg-[#731423] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8A317]"
            >
              {t('s5.viewFull')} →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
