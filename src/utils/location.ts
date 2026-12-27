// Location, elevation, timezone, and settlement search utilities for Halachic Zmanim
import { ISRAELI_CITIES, IsraeliCity } from '../data/cities';

export interface LocationResult {
  lat: number;
  lng: number;
  name: string;
  isGps: boolean;
  accuracyMeters?: number;
  elevation?: number;
  timeZone?: string;
}

export interface PlaceSearchResult {
  name: string;
  lat: number;
  lng: number;
  elevation: number;
  timeZone: string;
  region?: string;
  isRemote?: boolean;
}

const ELEVATION_CACHE_KEY = 'siddur_elevation_cache_v1';
const TZ_CACHE_KEY = 'siddur_tz_cache_v1';

/**
 * Calculate distance in kilometers between two GPS coordinates using Haversine formula
 */
export function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Determine whether coordinates fall within Israel's geographic region
 */
export function isCoordinateInIsrael(lat: number, lng: number): boolean {
  return lat >= 29.4 && lat <= 33.45 && lng >= 34.15 && lng <= 35.95;
}

/**
 * Find matching city record by name or coordinate proximity
 */
export function findMatchingCityRecord(
  lat: number,
  lng: number,
  locName?: string,
  maxKm: number = 4
): IsraeliCity | null {
  if (locName) {
    const clean = locName.trim();
    const byName = ISRAELI_CITIES.find(
      (c) => c.name === clean || c.name.includes(clean) || clean.includes(c.name)
    );
    if (byName) return byName;
  }

  let closest: IsraeliCity | null = null;
  let minDist = Infinity;
  for (const city of ISRAELI_CITIES) {
    const dist = getDistanceFromLatLonInKm(lat, lng, city.lat, city.lng);
    if (dist < minDist) {
      minDist = dist;
      closest = city;
    }
  }

  if (closest && minDist <= maxKm) {
    return closest;
  }
  return null;
}

function coordCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

export function getCachedElevation(lat: number, lng: number): number | null {
  try {
    const raw = localStorage.getItem(ELEVATION_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, number>;
    const val = map[coordCacheKey(lat, lng)];
    if (typeof val === 'number' && !isNaN(val)) {
      return val;
    }
  } catch {
    // ignore
  }
  return null;
}

export function setCachedElevation(lat: number, lng: number, elevation: number): void {
  if (typeof elevation !== 'number' || isNaN(elevation)) return;
  try {
    const raw = localStorage.getItem(ELEVATION_CACHE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    const keys = Object.keys(map);
    if (keys.length > 200) {
      delete map[keys[0]];
    }
    map[coordCacheKey(lat, lng)] = Math.round(elevation);
    localStorage.setItem(ELEVATION_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function getCachedTimeZone(lat: number, lng: number): string | null {
  try {
    const raw = localStorage.getItem(TZ_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    const tz = map[coordCacheKey(lat, lng)];
    return typeof tz === 'string' && tz.length > 0 ? tz : null;
  } catch {
    return null;
  }
}

export function setCachedTimeZone(lat: number, lng: number, timeZone: string): void {
  if (!timeZone) return;
  try {
    const raw = localStorage.getItem(TZ_CACHE_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    const keys = Object.keys(map);
    if (keys.length > 200) {
      delete map[keys[0]];
    }
    map[coordCacheKey(lat, lng)] = timeZone;
    localStorage.setItem(TZ_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/**
 * Resolve accurate IANA timezone for any coordinate or city name.
 * Ensures all Israeli cities & settlements reliably use Asia/Jerusalem,
 * and international locations use their actual local IANA timezone.
 */
export function getLocationTimeZone(
  lat: number,
  lng: number,
  locName?: string,
  explicitTimeZone?: string
): string {
  if (explicitTimeZone) {
    return explicitTimeZone;
  }

  const city = findMatchingCityRecord(lat, lng, locName, 25);
  if (city) {
    return city.timeZone || 'Asia/Jerusalem';
  }

  if (isCoordinateInIsrael(lat, lng)) {
    return 'Asia/Jerusalem';
  }

  const cachedTz = getCachedTimeZone(lat, lng);
  if (cachedTz) {
    return cachedTz;
  }

  try {
    const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (browserTz) return browserTz;
  } catch {
    // ignore
  }

  return 'Asia/Jerusalem';
}

/**
 * Synchronous elevation lookup: explicit -> known city -> localStorage cache -> fallback 0
 */
export function getElevationSync(
  lat: number,
  lng: number,
  locName?: string,
  explicitElevation?: number
): number {
  if (typeof explicitElevation === 'number' && !isNaN(explicitElevation)) {
    return Math.max(0, Math.round(explicitElevation));
  }

  const cached = getCachedElevation(lat, lng);
  if (cached !== null) {
    return Math.max(0, Math.round(cached));
  }

  const matchedCity = findMatchingCityRecord(lat, lng, locName, 5);
  if (matchedCity) {
    return Math.max(0, Math.round(matchedCity.elevation));
  }

  return 0;
}

/**
 * Fetch exact terrain elevation (Copernicus 90m DEM via Open-Meteo Elevation API)
 * and cache locally for instant synchronous reuse across Shabbat/Moadim calculations.
 */
export async function fetchElevation(
  lat: number,
  lng: number,
  locName?: string,
  gpsAltitude?: number | null
): Promise<number> {
  const matchedCity = findMatchingCityRecord(lat, lng, locName, 2.5);
  if (matchedCity && typeof matchedCity.elevation === 'number') {
    setCachedElevation(lat, lng, matchedCity.elevation);
    return Math.max(0, matchedCity.elevation);
  }

  const cached = getCachedElevation(lat, lng);
  if (cached !== null) {
    return Math.max(0, cached);
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const rawElev = Array.isArray(data?.elevation) ? data.elevation[0] : data?.elevation;
      if (typeof rawElev === 'number' && !isNaN(rawElev)) {
        const clamped = Math.max(0, Math.round(rawElev));
        setCachedElevation(lat, lng, clamped);
        return clamped;
      }
    }
  } catch {
    // Fallback gracefully
  }

  if (typeof gpsAltitude === 'number' && !isNaN(gpsAltitude) && gpsAltitude >= 0 && gpsAltitude < 4500) {
    const clampedGps = Math.round(gpsAltitude);
    setCachedElevation(lat, lng, clampedGps);
    return clampedGps;
  }

  const nearest = findMatchingCityRecord(lat, lng, locName, 12);
  return nearest ? Math.max(0, nearest.elevation) : 0;
}

/**
 * Search any settlement, village, moshav, kibbutz, or city worldwide in Hebrew
 * via Open-Meteo Geocoding API (includes exact coordinates, elevation, and timezone).
 */
export async function searchPlacesOnline(query: string): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=12&language=he&format=json`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data?.results)) return [];

    const mapped: PlaceSearchResult[] = data.results.map((item: any) => {
      const elev = typeof item.elevation === 'number' && !isNaN(item.elevation)
        ? Math.max(0, Math.round(item.elevation))
        : 0;
      const tz = typeof item.timezone === 'string' && item.timezone
        ? item.timezone
        : isCoordinateInIsrael(item.latitude, item.longitude)
          ? 'Asia/Jerusalem'
          : 'Asia/Jerusalem';
      const regionParts = [item.admin1, item.country].filter(Boolean);
      return {
        name: item.name,
        lat: item.latitude,
        lng: item.longitude,
        elevation: elev,
        timeZone: tz,
        region: regionParts.join(' · '),
        isRemote: true
      };
    });

    // Prioritize Israeli locations first, then deduplicate similar names/regions
    return mapped.sort((a, b) => {
      const aIl = isCoordinateInIsrael(a.lat, a.lng) ? 0 : 1;
      const bIl = isCoordinateInIsrael(b.lat, b.lng) ? 0 : 1;
      return aIl - bIl;
    });
  } catch {
    return [];
  }
}

/**
 * Match coordinates to closest Israeli city within 3.5km, or perform reverse geocoding in Hebrew
 */
export async function reverseGeocodeCity(lat: number, lng: number): Promise<string> {
  let closestCity = 'ישראל';
  let minDistance = Infinity;

  for (const city of ISRAELI_CITIES) {
    const dist = getDistanceFromLatLonInKm(lat, lng, city.lat, city.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closestCity = city.name;
    }
  }

  // Within 3.5km of a catalogued city/settlement, use that exact name directly
  if (minDistance <= 3.5) {
    return closestCity;
  }

  // Try Hebrew reverse geocoding for small settlements, moshavim, kibbutzim, or arbitrary points
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=he`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address;
      const resolvedName =
        addr?.city ||
        addr?.town ||
        addr?.village ||
        addr?.hamlet ||
        addr?.suburb ||
        addr?.municipality ||
        addr?.county;
      if (resolvedName) return resolvedName;
    }
  } catch {
    // ignore
  }

  if (minDistance <= 25) {
    return `אזור ${closestCity}`;
  }
  return isCoordinateInIsrael(lat, lng)
    ? closestCity
    : `נקודה (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
}

/**
 * Request device/phone geolocation using modern high-accuracy options with rapid fallback
 */
export async function getDeviceGeolocation(options?: {
  forceFresh?: boolean;
}): Promise<LocationResult> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    throw new Error('הדפדפן אינו תומך בזיהוי מיקום');
  }

  const forceFresh = Boolean(options?.forceFresh);

  const requestPosition = (posOptions: PositionOptions): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, posOptions);
    });
  };

  const watchPositionOnce = (
    posOptions: PositionOptions,
    maxWaitMs: number = 6500
  ): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      let settled = false;
      let watchId = -1;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          if (watchId !== -1) {
            try {
              navigator.geolocation.clearWatch(watchId);
            } catch {
              // ignore
            }
          }
          const timeoutErr = new Error('תם הזמן לקבלת אות GPS מדויק');
          (timeoutErr as any).code = 3;
          reject(timeoutErr);
        }
      }, maxWaitMs);

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            try {
              navigator.geolocation.clearWatch(watchId);
            } catch {
              // ignore
            }
            resolve(pos);
          }
        },
        (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            try {
              navigator.geolocation.clearWatch(watchId);
            } catch {
              // ignore
            }
            reject(err);
          }
        },
        posOptions
      );
    });
  };

  // Start primary geolocation request synchronously within the user gesture stack
  const primaryRequest = requestPosition({
    enableHighAccuracy: true,
    timeout: forceFresh ? 12000 : 9000,
    maximumAge: forceFresh ? 0 : 60000
  });

  let position: GeolocationPosition | null = null;

  // 1. Try high accuracy GPS directly from device
  try {
    position = await primaryRequest;
  } catch (err: any) {
    if (err && err.code === 1) {
      const deniedErr = new Error('הרשאת הגישה למיקום נדחתה במכשיר');
      (deniedErr as any).code = 1;
      throw deniedErr;
    }

    // 2. Wake up device GPS via watchPosition (helps when cold-start GPS times out on Android/iOS)
    try {
      position = await watchPositionOnce(
        {
          enableHighAccuracy: true,
          timeout: 6500,
          maximumAge: 0
        },
        6500
      );
    } catch (watchErr: any) {
      if (watchErr && watchErr.code === 1) {
        const deniedErr = new Error('הרשאת הגישה למיקום נדחתה במכשיר');
        (deniedErr as any).code = 1;
        throw deniedErr;
      }

      // 3. Fallback to standard network/WiFi/Cell location (fresh when requested manually)
      try {
        position = await requestPosition({
          enableHighAccuracy: false,
          timeout: 7000,
          maximumAge: forceFresh ? 0 : 300000
        });
      } catch (fallbackErr: any) {
        if (fallbackErr && fallbackErr.code === 1) {
          const deniedErr = new Error('הרשאת הגישה למיקום נדחתה במכשיר');
          (deniedErr as any).code = 1;
          throw deniedErr;
        }
        const unavailableErr = new Error('לא הצלחנו לקלוט אות מיקום מדויק מהמכשיר. ודא ששירותי המיקום דולקים ונסה שוב.');
        (unavailableErr as any).code = fallbackErr?.code || 2;
        throw unavailableErr;
      }
    }
  }

  if (!position || !position.coords) {
    throw new Error('לא התקבלו נתוני מיקום תקינים');
  }

  const { latitude: lat, longitude: lng, accuracy, altitude } = position.coords;

  const [cityName, elevation] = await Promise.all([
    reverseGeocodeCity(lat, lng),
    fetchElevation(lat, lng, undefined, altitude)
  ]);

  const timeZone = getLocationTimeZone(lat, lng, cityName);
  setCachedTimeZone(lat, lng, timeZone);

  return {
    lat,
    lng,
    name: cityName,
    isGps: true,
    accuracyMeters: accuracy,
    elevation,
    timeZone
  };
}

/**
 * Fallback to IP-based location if GPS is unavailable
 */
export async function fetchLocationByIP(): Promise<LocationResult | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data.latitude && data.longitude) {
        const [cityName, elevation] = await Promise.all([
          reverseGeocodeCity(data.latitude, data.longitude),
          fetchElevation(data.latitude, data.longitude)
        ]);
        const timeZone = getLocationTimeZone(
          data.latitude,
          data.longitude,
          cityName || data.city,
          typeof data.timezone === 'string' ? data.timezone : undefined
        );
        setCachedTimeZone(data.latitude, data.longitude, timeZone);
        return {
          lat: data.latitude,
          lng: data.longitude,
          name: cityName || data.city || 'ישראל',
          isGps: false,
          elevation,
          timeZone
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}
