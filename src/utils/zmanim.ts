import { GeoLocation, ComplexZmanimCalendar, NOAACalculator, DateTime } from 'kosher-zmanim';

type ZmanDateTime = InstanceType<typeof DateTime>;
import {
  findMatchingCityRecord,
  getElevationSync,
  fetchElevation,
  getLocationTimeZone,
  isCoordinateInIsrael
} from './location';

// מנוע חישוב זמני היום בהלכה בתקן אתר ישיבה / חזון שמים / לוח בכורי יוסף
// מבוסס על חישובי NOAA מדויקים, גובה טופוגרפי, זוויות שמש מתחת לאופק, ואופק אסטרונומי מישורי לשעות זמניות

export interface ZmanimTimes {
  alot90min?: string; // עלות השחר 90 ד' (מע' - 19.75°)
  alot72min?: string; // עלות השחר 72 ד'
  alotHaShachar: string; // עלות השחר
  tzitzitVTefillin?: string; // זמן טלית ותפילין (משיכיר - 11.5°)
  misheyakir?: string; // תאימות לאחור
  sunrise: string; // הנץ החמה (מותאם גובה ואופק נראה)
  sofZmanShmaMga?: string; // סוף זמן קריאת שמע (מג"א)
  sofZmanShmaGra: string; // סוף זמן קריאת שמע (הגר"א)
  sofZmanTfillaMga?: string; // סוף זמן תפילה (מג"א)
  sofZmanTfilla: string; // סוף זמן תפילה (הגר"א)
  chatzot: string; // חצות היום והלילה
  minchaGedola: string; // מנחה גדולה
  shaahAsirit?: string; // שעה עשירית
  minchaKetana: string; // מנחה קטנה
  plagHaMincha: string; // פלג המנחה
  sunset: string; // שקיעת החמה (מותאמת גובה ואופק נראה)
  tzeitHaKochavim: string; // צאת הכוכבים
  tzeitFasts?: string; // סיום צומות (צאת הכוכבים)
  tzeitShabbat?: string; // צאת השבת והחג (8.5° מתחת לאופק)
  tzeitRabbeinuTam?: string; // צאת הכוכבים לר"ת (72 דק')
  chatzotLayla?: string; // חצות לילה
  rawTimesDate?: {
    sunriseDate: Date;
    sunsetDate: Date;
    tzeitDate: Date;
    chatzotDate: Date;
    minchaGedolaDate: Date;
    plagDate: Date;
  };
  locationName: string;
  isGps?: boolean;
  latitude?: number;
  longitude?: number;
  elevation?: number;
  timeZone?: string;
  lastUpdated?: Date;
}

export const NETANYA_COORDS = {
  latitude: 32.3215,
  longitude: 34.8532,
  name: 'נתניה'
};

export const JERUSALEM_COORDS = {
  latitude: 31.7767,
  longitude: 35.2345,
  name: 'ירושלים'
};

export const TEL_AVIV_COORDS = {
  latitude: 32.0853,
  longitude: 34.7818,
  name: 'תל אביב - יפו'
};

export interface LocationDateTimeParts {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  isoDate: string;
  timeZone: string;
}

/**
 * Returns local date & time components in any IANA timezone accurately
 */
export function getDateTimePartsInZone(
  date: Date = new Date(),
  timeZone: string = 'Asia/Jerusalem'
): LocationDateTimeParts {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'short',
      hour12: false
    });
    const parts = formatter.formatToParts(date);
    const map: Record<string, string> = {};
    for (const p of parts) {
      map[p.type] = p.value;
    }
    const year = parseInt(map.year, 10) || date.getFullYear();
    const month = parseInt(map.month, 10) || date.getMonth() + 1;
    const day = parseInt(map.day, 10) || date.getDate();
    let hours = parseInt(map.hour, 10);
    if (isNaN(hours)) hours = date.getHours();
    if (hours === 24) hours = 0;
    const minutes = parseInt(map.minute, 10) || date.getMinutes();
    const seconds = parseInt(map.second, 10) || date.getSeconds();
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6
    };
    const dayOfWeek = weekdayMap[map.weekday] ?? date.getDay();
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');

    return {
      year,
      month,
      day,
      hours,
      minutes,
      seconds,
      dayOfWeek,
      isoDate: `${year}-${mm}-${dd}`,
      timeZone
    };
  } catch {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return {
      year,
      month,
      day,
      hours: date.getHours(),
      minutes: date.getMinutes(),
      seconds: date.getSeconds(),
      dayOfWeek: date.getDay(),
      isoDate: `${year}-${mm}-${dd}`,
      timeZone
    };
  }
}

/**
 * Format a Luxon DateTime (or JS Date) to HH:MM in target timezone with exact halachic rounding
 */
function formatLuxonToHHMM(
  dt: ZmanDateTime | null | undefined,
  mode: 'round' | 'floor' = 'round',
  timeZone: string = 'Asia/Jerusalem'
): string {
  if (!dt || !dt.isValid) return '--:--';
  const ms = dt.toMillis();
  const adjustedMs =
    mode === 'floor'
      ? Math.floor(ms / 60000) * 60000
      : Math.round(ms / 60000) * 60000;
  const zoned = DateTime.fromMillis(adjustedMs, { zone: timeZone });
  return zoned.toFormat('HH:mm');
}

function maxLuxon(a: ZmanDateTime | null | undefined, b: ZmanDateTime | null | undefined): ZmanDateTime | null {
  if (a && a.isValid && b && b.isValid) {
    return a.toMillis() >= b.toMillis() ? a : b;
  }
  if (a && a.isValid) return a;
  if (b && b.isValid) return b;
  return null;
}

/**
 * מנוע חישוב אסטרונומי והלכתי מקומי מדויק בתקן אתר ישיבה / חזון שמים:
 * - חישוב NOAA דרך kosher-zmanim
 * - שעות זמניות, חצות, מנחה ופלג המנחה על בסיס הנץ ושקיעה אסטרונומיים (מישור הים 90.833°)
 * - הנץ החמה ושקיעה מותאמים לגובה טופוגרפי ולאופק נראה (בכורי יוסף)
 * - עלות השחר (19.75° / 72 דק'), משיכיר (11.5° / 10.5°), צאת הכוכבים (4.8° / מינימום 18 דק'),
 *   צאת צומות (כצאת הכוכבים) וצאת שבת וחג (8.5°)
 */
export function calculateLocalZmanim(
  lat: number = NETANYA_COORDS.latitude,
  lng: number = NETANYA_COORDS.longitude,
  date: Date = new Date(),
  locName: string = 'נתניה',
  isGps: boolean = false,
  options?: { elevation?: number; timeZone?: string }
): ZmanimTimes {
  const timeZone = getLocationTimeZone(lat, lng, locName, options?.timeZone);
  const elevation = getElevationSync(lat, lng, locName, options?.elevation);
  const matchedCity = findMatchingCityRecord(lat, lng, locName, 7);

  const sunriseElev = Math.max(0, matchedCity?.sunriseHorizonElev ?? elevation);
  const sunsetElev = Math.max(0, matchedCity?.sunsetHorizonElev ?? elevation);
  const misheyakirAngle = matchedCity?.misheyakirAngle ?? 11.5;

  const tzParts = getDateTimePartsInZone(date, timeZone);
  const targetLuxonDate = DateTime.fromObject(
    { year: tzParts.year, month: tzParts.month, day: tzParts.day },
    { zone: timeZone }
  );

  const calc = new NOAACalculator();

  const seaGeo = new GeoLocation(locName, lat, lng, 0, timeZone);
  const seaCal = new ComplexZmanimCalendar(seaGeo);
  seaCal.setAstronomicalCalculator(calc);
  seaCal.setDate(targetLuxonDate);

  const sunriseCal =
    sunriseElev === 0
      ? seaCal
      : (() => {
          const g = new GeoLocation(locName, lat, lng, sunriseElev, timeZone);
          const c = new ComplexZmanimCalendar(g);
          c.setAstronomicalCalculator(calc);
          c.setDate(targetLuxonDate);
          return c;
        })();

  const sunsetCal =
    sunsetElev === 0
      ? seaCal
      : sunsetElev === sunriseElev
        ? sunriseCal
        : (() => {
            const g = new GeoLocation(locName, lat, lng, sunsetElev, timeZone);
            const c = new ComplexZmanimCalendar(g);
            c.setAstronomicalCalculator(calc);
            c.setDate(targetLuxonDate);
            return c;
          })();

  // זמנים אסטרונומיים מישוריים (בסיס שעות זמניות לפי אתר ישיבה / הרב חיים קלר)
  const seaSunrise = seaCal.getSeaLevelSunrise();
  const seaSunset = seaCal.getSeaLevelSunset();

  // הנץ ושקיעה נראים/מותאמי גובה
  const visibleSunrise = sunriseCal.getSunrise() || seaSunrise;
  const visibleSunset = sunsetCal.getSunset() || seaSunset;

  // עלות השחר א' (19.75° - כ-90 דקות בעונה השווה, לחומרא)
  const alot90Dt = seaCal.getSunriseOffsetByDegrees(90 + 19.75) || seaCal.getAlos90();
  // עלות השחר ב' (72 דקות לפני הנץ האסטרונומי - לקולא ולחומרא באתר ישיבה)
  const alot72Dt = seaCal.getAlos72();

  // זמן טלית ותפילין (משיכיר - 11.5° מתחת לאופק, או 10.5° במודיעין עילית וזכרון יעקב)
  const misheyakirDt = seaCal.getSunriseOffsetByDegrees(90 + misheyakirAngle) || seaCal.getMisheyakir11Point5Degrees();

  // סוף זמן קריאת שמע ותפילה (גר"א ומג"א על בסיס יום אסטרונומי לפי ישיבה)
  const sofShmaGraDt = seaCal.getSofZmanShmaGRA();
  const sofShmaMgaDt = seaCal.getSofZmanShmaMGA();
  const sofTfillaGraDt = seaCal.getSofZmanTfilaGRA();
  const sofTfillaMgaDt = seaCal.getSofZmanTfilaMGA();

  // חצות, מנחה, שעה עשירית, פלג המנחה
  const chatzotDt = seaCal.getChatzos();
  const minchaGedolaDt = seaCal.getMinchaGedolaGreaterThan30() || seaCal.getMinchaGedola();

  let shaahAsiritDt: ZmanDateTime | null = null;
  if (seaSunrise && seaSunset && seaSunrise.isValid && seaSunset.isValid) {
    const shaahZmanitMs = (seaSunset.toMillis() - seaSunrise.toMillis()) / 12;
    shaahAsiritDt = DateTime.fromMillis(seaSunrise.toMillis() + 9 * shaahZmanitMs, { zone: timeZone });
  }

  const minchaKetanaDt = seaCal.getMinchaKetana(seaSunrise, seaSunset);
  const plagDt = seaCal.getPlagHamincha(seaSunrise, seaSunset);

  // צאת הכוכבים:
  // בישראל (תקן אתר ישיבה): מינימום 20 דק' אחר השקיעה הנראית או 4.65° מתחת לאופק (מעוגל מטה)
  // בחו"ל (דוגמת מילאנו/אירופה/צפון אמריקה): 6.05° מתחת לאופק (או 20 דק' אחר השקיעה הנראית)
  const inIsrael = isCoordinateInIsrael(lat, lng);
  const tzeitDeg = seaCal.getSunsetOffsetByDegrees(90 + (inIsrael ? 4.65 : 6.05));
  const tzeit20AfterVisible = visibleSunset ? visibleSunset.plus({ minutes: 20 }) : null;
  const tzeitDt = maxLuxon(tzeitDeg, tzeit20AfterVisible);

  // צאת השבת והחג באתר ישיבה / חזון שמים (8.5° מתחת לאופק, ולפחות 34 דק' אחר השקיעה הנראית)
  const tzeitShabbatDeg = seaCal.getSunsetOffsetByDegrees(90 + 8.5);
  const tzeitShabbatMin = visibleSunset ? visibleSunset.plus({ minutes: 34 }) : null;
  const tzeitShabbatDt = maxLuxon(tzeitShabbatDeg, tzeitShabbatMin);

  // צאת הכוכבים לרבנו תם (72 דקות אחר השקיעה הנראית)
  const tzeitRTDt = visibleSunset ? visibleSunset.plus({ minutes: 72 }) : seaCal.getTzais72();

  // חצות לילה
  const chatzotLaylaDt = chatzotDt ? chatzotDt.plus({ hours: 12 }) : null;

  const toJsDate = (dt: ZmanDateTime | null | undefined, fallbackOffsetMin: number): Date => {
    if (dt && dt.isValid) return new Date(dt.toMillis());
    const d = new Date(date);
    d.setHours(Math.floor(fallbackOffsetMin / 60), fallbackOffsetMin % 60, 0, 0);
    return d;
  };

  const tzitzitStr = formatLuxonToHHMM(misheyakirDt, 'round', timeZone);
  const alot72Str = formatLuxonToHHMM(alot72Dt, 'floor', timeZone);
  const tzeitStr = formatLuxonToHHMM(tzeitDt, inIsrael ? 'floor' : 'round', timeZone);

  return {
    alot90min: formatLuxonToHHMM(alot90Dt, 'round', timeZone),
    alot72min: alot72Str,
    alotHaShachar: alot72Str,
    tzitzitVTefillin: tzitzitStr,
    misheyakir: tzitzitStr,
    sunrise: formatLuxonToHHMM(visibleSunrise, 'round', timeZone),
    sofZmanShmaMga: formatLuxonToHHMM(sofShmaMgaDt, 'floor', timeZone),
    sofZmanShmaGra: formatLuxonToHHMM(sofShmaGraDt, 'floor', timeZone),
    sofZmanTfillaMga: formatLuxonToHHMM(sofTfillaMgaDt, 'floor', timeZone),
    sofZmanTfilla: formatLuxonToHHMM(sofTfillaGraDt, 'floor', timeZone),
    chatzot: formatLuxonToHHMM(chatzotDt, 'round', timeZone),
    minchaGedola: formatLuxonToHHMM(minchaGedolaDt, 'round', timeZone),
    shaahAsirit: formatLuxonToHHMM(shaahAsiritDt, 'round', timeZone),
    minchaKetana: formatLuxonToHHMM(minchaKetanaDt, 'round', timeZone),
    plagHaMincha: formatLuxonToHHMM(plagDt, 'round', timeZone),
    sunset: formatLuxonToHHMM(visibleSunset, 'round', timeZone),
    tzeitHaKochavim: tzeitStr,
    tzeitFasts: tzeitStr,
    tzeitShabbat: formatLuxonToHHMM(tzeitShabbatDt, 'round', timeZone),
    tzeitRabbeinuTam: formatLuxonToHHMM(tzeitRTDt, 'round', timeZone),
    chatzotLayla: formatLuxonToHHMM(chatzotLaylaDt, 'round', timeZone),
    rawTimesDate: {
      sunriseDate: toJsDate(visibleSunrise, 6 * 60),
      sunsetDate: toJsDate(visibleSunset, 18 * 60),
      tzeitDate: toJsDate(tzeitDt, 18 * 60 + 20),
      chatzotDate: toJsDate(chatzotDt, 12 * 60),
      minchaGedolaDate: toJsDate(minchaGedolaDt, 12 * 60 + 30),
      plagDate: toJsDate(plagDt, 16 * 60 + 45)
    },
    locationName: locName,
    isGps,
    latitude: lat,
    longitude: lng,
    elevation,
    timeZone,
    lastUpdated: new Date()
  };
}

/**
 * חישוב אסינכרוני של זמני היום עם שליפה אוטומטית של הגובה הטופוגרפי המדויק של המיקום
 * (Copernicus DEM) ושמירתו במטמון מקומי עבור חישובים עתידיים.
 */
export async function fetchZmanim(
  lat: number,
  lng: number,
  locName: string = 'נתניה',
  date: Date = new Date(),
  isGps: boolean = false,
  options?: { elevation?: number; timeZone?: string }
): Promise<ZmanimTimes> {
  const timeZone = getLocationTimeZone(lat, lng, locName, options?.timeZone);

  let resolvedElevation = options?.elevation;
  if (typeof resolvedElevation !== 'number' || isNaN(resolvedElevation)) {
    try {
      resolvedElevation = await fetchElevation(lat, lng, locName);
    } catch {
      resolvedElevation = getElevationSync(lat, lng, locName);
    }
  }

  return calculateLocalZmanim(lat, lng, date, locName, isGps, {
    elevation: resolvedElevation,
    timeZone
  });
}

function getLocationTimeContext(
  date: Date = new Date(),
  zmanim?: ZmanimTimes | null
) {
  const tz =
    zmanim?.timeZone ||
    (typeof zmanim?.latitude === 'number' && typeof zmanim?.longitude === 'number'
      ? getLocationTimeZone(zmanim.latitude, zmanim.longitude, zmanim.locationName)
      : 'Asia/Jerusalem');

  const parts = getDateTimePartsInZone(date, tz);
  const currentMinutes = parts.hours * 60 + parts.minutes + parts.seconds / 60;

  return {
    currentMinutes,
    year: parts.year,
    month: parts.month,
    day: parts.day,
    dayOfWeek: parts.dayOfWeek,
    timeZone: tz
  };
}

/**
 * בודק האם הזמן הנוכחי נמצא בטווח מוצאי שבת:
 * מצאת הכוכבים במוצאי שבת ועד עלות השחר 90 ד' (מע') בבוקר יום ראשון.
 */
export function isMotzaeiShabbatWindow(
  date: Date = new Date(),
  zmanim?: ZmanimTimes | null
): boolean {
  const { currentMinutes, dayOfWeek } = getLocationTimeContext(date, zmanim);

  if (dayOfWeek !== 6 && dayOfWeek !== 0) {
    return false;
  }

  const tzeitMinutes = parseZmanMinutes(zmanim?.tzeitHaKochavim, 19 * 60 + 30);
  const alot90Minutes = parseZmanMinutes(zmanim?.alot90min || zmanim?.alotHaShachar, 4 * 60 + 30);

  if (dayOfWeek === 6) {
    return currentMinutes >= tzeitMinutes;
  }

  if (dayOfWeek === 0) {
    return currentMinutes < alot90Minutes;
  }

  return false;
}

/**
 * בודק האם הזמן הנוכחי הוא לאחר צאת הכוכבים ועד עלות השחר של מחרת (זמן תפילת ערבית).
 */
export function isPastTzeitHaKochavim(
  date: Date = new Date(),
  zmanim?: ZmanimTimes | null
): boolean {
  const { currentMinutes } = getLocationTimeContext(date, zmanim);
  const tzeitMinutes = parseZmanMinutes(zmanim?.tzeitHaKochavim, 18 * 60);
  const alotMinutes = parseZmanMinutes(zmanim?.alotHaShachar || zmanim?.alot72min, 5 * 60 + 15);

  if (currentMinutes >= tzeitMinutes) {
    return true;
  }

  if (currentMinutes < alotMinutes) {
    return true;
  }

  return false;
}

export interface AutoThemeWindowInfo {
  isNight: boolean;
  windowId: string;
  alotMinutes: number;
  tzeitMinutes: number;
}

export interface AutoPrayerWindowInfo {
  prayer: 'shachar' | 'mincha' | 'arvit' | 'kriat_shema';
  windowId: string;
}

function parseZmanMinutes(timeStr: string | undefined, fallbackMinutes: number): number {
  if (timeStr && timeStr !== '--:--') {
    const parts = timeStr.split(':');
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (!isNaN(h) && !isNaN(m)) {
      return h * 60 + m;
    }
  }
  return fallbackMinutes;
}

function formatDateKey(y: number, m: number, d: number): string {
  const dt = new Date(Date.UTC(y, m - 1, d));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * מחזיר את תפילת ברירת המחדל המתאימה לזמן הנוכחי ומזהה ייחודי לחלון:
 * - מעלות השחר עד סוף זמן תפילה לגר״א: ברכות השחר ('shachar')
 * - מסוף זמן תפילה לגר״א עד צאת הכוכבים: מנחה ('mincha')
 * - מצאת הכוכבים עד שעה 23:00: ערבית ('arvit')
 * - משעה 23:00 ועד עלות השחר שלמחרת: קריאת שמע שעל המיטה ('kriat_shema')
 */
export function getAutoPrayerWindow(
  date: Date = new Date(),
  zmanim?: ZmanimTimes | null
): AutoPrayerWindowInfo {
  const { currentMinutes, year, month, day } = getLocationTimeContext(date, zmanim);

  const alotMinutes = parseZmanMinutes(zmanim?.alotHaShachar || zmanim?.alot72min, 5 * 60 + 15);
  const sofTfillaGraMinutes = parseZmanMinutes(zmanim?.sofZmanTfilla, 9 * 60 + 45);
  const tzeitMinutes = parseZmanMinutes(zmanim?.tzeitHaKochavim, 18 * 60);
  const bedtimeStartMinutes = 23 * 60;

  const todayKey = formatDateKey(year, month, day);

  if (currentMinutes >= bedtimeStartMinutes || currentMinutes < alotMinutes) {
    const nightDateKey =
      currentMinutes >= bedtimeStartMinutes
        ? formatDateKey(year, month, day + 1)
        : todayKey;
    return {
      prayer: 'kriat_shema',
      windowId: `${nightDateKey}:kriat_shema`
    };
  }

  if (currentMinutes >= alotMinutes && currentMinutes < sofTfillaGraMinutes) {
    return {
      prayer: 'shachar',
      windowId: `${todayKey}:shachar`
    };
  }

  if (currentMinutes >= sofTfillaGraMinutes && currentMinutes < tzeitMinutes) {
    return {
      prayer: 'mincha',
      windowId: `${todayKey}:mincha`
    };
  }

  return {
    prayer: 'arvit',
    windowId: `${todayKey}:arvit`
  };
}

/**
 * מחזיר מידע על חלון התצוגה האוטומטי הנוכחי (יום / לילה) ומזהה ייחודי לחלון:
 * - לילה (מצב כהה): משעה 21:00 ועד עלות השחר שלמחרת (night-YYYY-MM-DD של הבוקר)
 * - יום (מצב בהיר): מעלות השחר ועד שעה 21:00 (day-YYYY-MM-DD)
 */
export function getAutoThemeWindow(
  date: Date = new Date(),
  zmanim?: ZmanimTimes | null
): AutoThemeWindowInfo {
  const { currentMinutes, year, month, day } = getLocationTimeContext(date, zmanim);

  const alotMinutes = parseZmanMinutes(zmanim?.alotHaShachar || zmanim?.alot72min, 5 * 60 + 15);
  const tzeitMinutes = parseZmanMinutes(zmanim?.tzeitHaKochavim, 18 * 60);
  const nightStartMinutes = 21 * 60;

  const isBeforeAlot = currentMinutes >= 0 && currentMinutes < alotMinutes;
  const isNightAfter21 = currentMinutes >= nightStartMinutes;
  const isNight = isBeforeAlot || isNightAfter21;

  let windowId: string;
  if (isNight) {
    const nightDateKey = isNightAfter21
      ? formatDateKey(year, month, day + 1)
      : formatDateKey(year, month, day);
    windowId = `night-${nightDateKey}`;
  } else {
    windowId = `day-${formatDateKey(year, month, day)}`;
  }

  return {
    isNight,
    windowId,
    alotMinutes,
    tzeitMinutes
  };
}

/**
 * בודק האם הזמן הנוכחי נמצא בטווח מצב כהה האוטומטי:
 * - משעה 21:00 ועד עלות השחר: מצב כהה (Dark Mode).
 * - מעלות השחר ועד שעה 21:00: מצב בהיר (Light Mode).
 */
export function isNightAutoDarkWindow(
  date: Date = new Date(),
  zmanim?: ZmanimTimes | null
): boolean {
  return getAutoThemeWindow(date, zmanim).isNight;
}
