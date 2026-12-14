/**
 * Geolocation distance + Open-Meteo live Nashik & Trimbakeshwar weather utilities.
 */

export const AREA_LABELS = {
  all: 'All Sectors',
  panchvati: 'Panchvati',
  trimbak: 'Trimbakeshwar',
  ramkund: 'Ramkund Ghat',
  tapovan: 'Tapovan',
  nashik_road: 'Nashik Road',
  nashik_city: 'Nashik City / CBS',
};

export const AREA_PRESET_COORDS = {
  panchvati: { lat: 20.0018, lng: 73.7945 },
  trimbak: { lat: 19.9322, lng: 73.5306 },
  ramkund: { lat: 20.0067, lng: 73.7921 },
  tapovan: { lat: 19.996, lng: 73.812 },
  nashik_road: { lat: 19.9485, lng: 73.8415 },
  nashik_city: { lat: 19.9975, lng: 73.7848 },
};

export function haversineKm(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null ||
    Number.isNaN(Number(lat1)) ||
    Number.isNaN(Number(lat2))
  ) {
    return null;
  }
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function describeWmoCode(code) {
  if (code === 0) return { label: 'Clear Sky', kind: 'sun', tip: 'Stay hydrated & carry cap/sunscreen near ghats.' };
  if ([1, 2, 3].includes(code)) return { label: 'Partly Cloudy', kind: 'cloud', tip: 'Pleasant weather for temple walks & ghat darshan.' };
  if ([45, 48].includes(code)) return { label: 'Morning Fog / Mist', kind: 'fog', tip: 'Keep family members close in low early-morning visibility.' };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return { label: 'Rain / Showers', kind: 'rain', tip: 'Carry rainwear; watch wet stone steps at Ramkund & Kushavarta.' };
  }
  if ([95, 96, 99].includes(code)) {
    return { label: 'Thunderstorm Alert', kind: 'storm', tip: 'Seek covered holding shelters and avoid river steps during lightning.' };
  }
  return { label: 'Fair Weather', kind: 'sun', tip: 'Ideal conditions for Kumbh pilgrim movement.' };
}

const WEATHER_LOCATIONS = {
  nashik: { name: 'Nashik (Panchvati / Ramkund)', lat: 19.9975, lng: 73.7898 },
  trimbak: { name: 'Trimbakeshwar', lat: 19.9322, lng: 73.5306 },
};

/**
 * Fetches live current weather & 5-day forecast from Open-Meteo (free, no API key).
 */
export async function fetchLiveWeather(locationKey = 'nashik') {
  const loc = WEATHER_LOCATIONS[locationKey] || WEATHER_LOCATIONS.nashik;
  const cacheKey = `kumbh-weather-${locationKey}`;

  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.fetchedAt < 10 * 60 * 1000) {
        return parsed.data;
      }
    }
  } catch {
    // ignore storage read error
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=Asia%2FKolkata`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('Weather API unavailable');
    const json = await res.json();

    const payload = {
      locationName: loc.name,
      current: {
        temp: Math.round(json.current?.temperature_2m ?? 26),
        feelsLike: Math.round(json.current?.apparent_temperature ?? 26),
        humidity: Math.round(json.current?.relative_humidity_2m ?? 50),
        wind: Math.round(json.current?.wind_speed_10m ?? 8),
        code: json.current?.weather_code ?? 0,
        meta: describeWmoCode(json.current?.weather_code ?? 0),
      },
      daily: (json.daily?.time || []).map((date, idx) => ({
        date,
        max: Math.round(json.daily.temperature_2m_max?.[idx] ?? 30),
        min: Math.round(json.daily.temperature_2m_min?.[idx] ?? 18),
        rainChance: json.daily.precipitation_probability_max?.[idx] ?? 0,
        code: json.daily.weather_code?.[idx] ?? 0,
        meta: describeWmoCode(json.daily.weather_code?.[idx] ?? 0),
      })),
    };

    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ fetchedAt: Date.now(), data: payload }));
    } catch {
      // ignore storage write error
    }

    return payload;
  } finally {
    clearTimeout(timer);
  }
}
