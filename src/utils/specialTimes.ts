import { calculateLocalZmanim, getDateTimePartsInZone, ZmanimTimes } from './zmanim';
import { getJerusalemTime } from './hebrewDate';
import { findMatchingCityRecord, fetchElevation, getElevationSync, getLocationTimeZone, isCoordinateInIsrael } from './location';
import { getFallbackParasha } from '../data/parshiot';
import { HebrewCalendar, HDate } from '@hebcal/core';

export interface ShabbatTimes {
  parasha: string;
  specialShabbat?: string;
  fridayDateStr: string;
  shabbatDateStr: string;
  candleLighting: string;
  candleLightingMinutes: number;
  candleRuleNote: string;
  sunsetFriday: string;
  sunsetShabbat: string;
  havdalah: string;
  havdalahRT: string;
  isFriday: boolean;
  isShabbat: boolean;
  statusTitle?: string;
  statusSubtitle?: string;
  countdownText?: string;
}

export interface FastTimeItem {
  id: string;
  name: string;
  hebrewDateStr: string;
  gregorianDateStr: string;
  gregorianDate: Date;
  startTime: string;
  startLabel: string;
  endTime: string;
  endLabel: string;
  endTimeRT?: string;
  isMajor: boolean; // Yom Kippur, Tisha B'Av
  customsNotes: string;
  isToday: boolean;
  isUpcoming: boolean;
  daysUntil: number;
  countdownText?: string;
}

export interface HolidayTimeItem {
  id: string;
  name: string;
  isYomTov: boolean;
  hebrewDateStr: string;
  gregorianDateStr: string;
  gregorianDate: Date;
  entryTime: string;
  entryLabel: string;
  exitTime: string;
  exitLabel: string;
  exitTimeRT?: string;
  specialNotes?: string;
  chametzTimes?: {
    sofAchilatChametzMga: string;
    sofAchilatChametzGra: string;
    biurChametz: string;
  };
  chanukahTimes?: {
    candleNumber: number;
    candleName: string;
    lightingTime: string;
    lightingLabel: string;
    minBurnUntilTime: string;
    minBurnLabel: string;
    tzeitTime: string;
    isFridayLighting: boolean;
    isMotzaeiShabbatLighting: boolean;
    shabbatCandleDeadline?: string;
    isLightingToday: boolean;
  };
  isToday: boolean;
  isUpcoming: boolean;
  daysUntil: number;
  countdownText?: string;
  hideDateSubtitle?: boolean;
}

export interface SpecialTimesData {
  shabbat: ShabbatTimes;
  fasts: FastTimeItem[];
  holidays: HolidayTimeItem[];
  activeToday?: {
    type: 'shabbat' | 'fast' | 'holiday';
    title: string;
    subtitle: string;
    entryOrStart: string;
    exitOrEnd: string;
    exitRT?: string;
  } | null;
  lastUpdated: Date;
}

/**
 * מנהג הדלקת נרות בערי ישראל ובעולם (לפי לוח הרבנות הראשית ואתר ישיבה):
 * ירושלים וסביבותיה ופתח תקווה: 40 דקות לפני השקיעה
 * חיפה, קריות, נשר, טירת כרמל וזכרון יעקב: 30 דקות לפני השקיעה
 * באר שבע ואילת: 20 דקות לפני השקיעה
 * שאר ערי ויישובי ארץ ישראל: 22 דקות לפני השקיעה
 * חו״ל: 18 דקות לפני השקיעה
 */
export function getCandleLightingOffsetMinutes(
  cityName: string = '',
  lat?: number,
  lng?: number
): number {
  const matched =
    typeof lat === 'number' && typeof lng === 'number'
      ? findMatchingCityRecord(lat, lng, cityName, 6)
      : findMatchingCityRecord(32.3, 34.85, cityName, 0);

  if (matched && typeof matched.candleOffset === 'number') {
    return matched.candleOffset;
  }

  const c = cityName.trim();
  if (
    c.includes('ירושלים') ||
    c.includes('פתח תקווה') ||
    c.includes('בית שמש') ||
    c.includes('ביתר') ||
    c.includes('מעלה אדומים') ||
    c.includes('מבשרת ציון') ||
    c.includes('גבעת זאב') ||
    c.includes('אפרת') ||
    c.includes('קריית ארבע') ||
    c.includes('מודיעין עילית')
  ) {
    return 40;
  }
  if (
    c.includes('חיפה') ||
    c.includes('קריית אתא') ||
    c.includes('קריית מוצקין') ||
    c.includes('קריית ביאליק') ||
    c.includes('קריית ים') ||
    c.includes('קריית חיים') ||
    c.includes('נשר') ||
    c.includes('טירת כרמל') ||
    c.includes('זכרון יעקב') ||
    c.includes('רכסים')
  ) {
    return 30;
  }
  if (c.includes('באר שבע') || c.includes('עומר') || c.includes('אילת')) {
    return 20;
  }
  if (typeof lat === 'number' && typeof lng === 'number' && !isCoordinateInIsrael(lat, lng)) {
    return 18;
  }
  return 22;
}

/**
 * Format total minutes from midnight to HH:MM
 */
function formatMinutesToHHMM(totalMinutes: number): string {
  let m = Math.round(totalMinutes);
  m = ((m % 1440) + 1440) % 1440;
  const hours = Math.floor(m / 60).toString().padStart(2, '0');
  const minutes = (m % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Safely parse YYYY-MM-DD or ISO string to local noon (12:00:00) to avoid timezone shifts across midnight
 */
function parseDateStrToNoon(str: string): Date {
  const cleanStr = str.split('T')[0];
  const parts = cleanStr.split('-').map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  }
  const d = new Date(str);
  d.setHours(12, 0, 0, 0);
  return d;
}

/**
 * מחזיר את זמני השבת הקרובה/הנוכחית לפי קואורדינטות והעיר
 */
export function formatDateYYYYMMDD(d: Date): string {
  const jt = getJerusalemTime(d);
  const mm = jt.month.toString().padStart(2, '0');
  const dd = jt.day.toString().padStart(2, '0');
  return `${jt.year}-${mm}-${dd}`;
}

/**
 * מחזיר את זמני השבת הקרובה/הנוכחית לפי קואורדינטות והעיר
 * הפרשה מתעדכנת אוטומטית בכל שבת בשקיעה לפרשת השבוע הבא
 */
export function calculateShabbatTimes(
  lat: number,
  lng: number,
  locName: string = 'נתניה',
  currentDate: Date = new Date(),
  parashaOverride?: string,
  specialShabbatOverride?: string,
  options?: { elevation?: number; timeZone?: string }
): ShabbatTimes {
  const timeZone = getLocationTimeZone(lat, lng, locName, options?.timeZone);
  const elevation = getElevationSync(lat, lng, locName, options?.elevation);
  const zOpts = { elevation, timeZone };
  const jt = getDateTimePartsInZone(currentDate, timeZone);
  const dayOfWeek = jt.dayOfWeek; // 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat

  // Check if today is Saturday and whether Shabbat sunset has arrived:
  let isPastShabbatSunset = false;
  let shabbatSunsetMinutes = 18 * 60 + 30;
  if (dayOfWeek === 6) {
    const todayZmanim = calculateLocalZmanim(lat, lng, currentDate, locName, false, zOpts);
    if (todayZmanim.sunset && todayZmanim.sunset !== '--:--') {
      const [h, m] = todayZmanim.sunset.split(':').map(Number);
      if (!isNaN(h) && !isNaN(m)) {
        shabbatSunsetMinutes = h * 60 + m;
      }
    }
    const currentMinutes = jt.hours * 60 + jt.minutes;
    if (currentMinutes >= shabbatSunsetMinutes) {
      isPastShabbatSunset = true;
    }
  }

  let fridayDate: Date;
  let shabbatDate: Date;
  let isFriday = false;
  let isShabbat = false;

  if (dayOfWeek === 6 && isPastShabbatSunset) {
    fridayDate = new Date(currentDate);
    fridayDate.setDate(currentDate.getDate() + 6);
    fridayDate.setHours(12, 0, 0, 0);

    shabbatDate = new Date(fridayDate);
    shabbatDate.setDate(fridayDate.getDate() + 1);
    shabbatDate.setHours(12, 0, 0, 0);

    isFriday = false;
    isShabbat = false;
  } else if (dayOfWeek === 6) {
    fridayDate = new Date(currentDate);
    fridayDate.setDate(currentDate.getDate() - 1);
    fridayDate.setHours(12, 0, 0, 0);

    shabbatDate = new Date(currentDate);
    shabbatDate.setHours(12, 0, 0, 0);

    isFriday = false;
    isShabbat = true;
  } else {
    const daysToFriday = 5 - dayOfWeek;
    fridayDate = new Date(currentDate);
    fridayDate.setDate(currentDate.getDate() + daysToFriday);
    fridayDate.setHours(12, 0, 0, 0);

    shabbatDate = new Date(fridayDate);
    shabbatDate.setDate(fridayDate.getDate() + 1);
    shabbatDate.setHours(12, 0, 0, 0);

    isFriday = dayOfWeek === 5;
    isShabbat = false;
  }

  const fridayZmanim = calculateLocalZmanim(lat, lng, fridayDate, locName, false, zOpts);
  const shabbatZmanim = calculateLocalZmanim(lat, lng, shabbatDate, locName, false, zOpts);

  const candleMinutes = getCandleLightingOffsetMinutes(locName, lat, lng);

  let fridaySunsetMinutes = 18 * 60 + 30;
  if (fridayZmanim.sunset && fridayZmanim.sunset !== '--:--') {
    const [h, m] = fridayZmanim.sunset.split(':').map(Number);
    if (!isNaN(h) && !isNaN(m)) {
      fridaySunsetMinutes = h * 60 + m;
    }
  }

  const candleLightingMinutes = fridaySunsetMinutes - candleMinutes;
  const candleLightingTime = formatMinutesToHHMM(candleLightingMinutes);

  let targetShabbatSunsetMinutes = 18 * 60 + 30;
  if (shabbatZmanim.sunset && shabbatZmanim.sunset !== '--:--') {
    const [h, m] = shabbatZmanim.sunset.split(':').map(Number);
    if (!isNaN(h) && !isNaN(m)) {
      targetShabbatSunsetMinutes = h * 60 + m;
    }
  }

  // צאת השבת בתקן אתר ישיבה / חזון שמים (8.5° מתחת לאופק)
  let havdalahMinutes = targetShabbatSunsetMinutes + 37;
  if (shabbatZmanim.tzeitShabbat && shabbatZmanim.tzeitShabbat !== '--:--') {
    const [h, m] = shabbatZmanim.tzeitShabbat.split(':').map(Number);
    if (!isNaN(h) && !isNaN(m)) {
      havdalahMinutes = h * 60 + m;
    }
  }
  const havdalahTime = shabbatZmanim.tzeitShabbat && shabbatZmanim.tzeitShabbat !== '--:--'
    ? shabbatZmanim.tzeitShabbat
    : formatMinutesToHHMM(havdalahMinutes);
  const havdalahRTTime = shabbatZmanim.tzeitRabbeinuTam && shabbatZmanim.tzeitRabbeinuTam !== '--:--'
    ? shabbatZmanim.tzeitRabbeinuTam
    : formatMinutesToHHMM(targetShabbatSunsetMinutes + 72);

  let candleRuleNote = `${candleMinutes} דק׳ לפני השקיעה`;
  if (candleMinutes === 40 && locName.includes('פתח תקווה')) {
    candleRuleNote = 'מנהג פתח תקווה (40 דק׳ לפני השקיעה)';
  } else if (candleMinutes === 40) {
    candleRuleNote = 'מנהג ירושלים וסביבותיה (40 דק׳ לפני השקיעה)';
  } else if (candleMinutes === 30) {
    candleRuleNote = 'מנהג חיפה והסביבה (30 דק׳ לפני השקיעה)';
  } else if (candleMinutes === 18) {
    candleRuleNote = '18 דק׳ לפני השקיעה';
  }

  // Live status / countdown
  let statusTitle = '';
  let statusSubtitle = '';
  let countdownText = '';

  const nowMinutes = jt.hours * 60 + jt.minutes;
  if (isFriday) {
    statusTitle = 'היום ערב שבת קודש';
    if (nowMinutes < candleLightingMinutes) {
      const diff = candleLightingMinutes - nowMinutes;
      const hrs = Math.floor(diff / 60);
      const mins = diff % 60;
      countdownText = hrs > 0 ? `עוד ${hrs} שעות ו-${mins} דק׳` : `עוד ${mins} דקות`;
      statusSubtitle = `כניסת שבת ב-${candleLightingTime} (${countdownText})`;
    } else if (nowMinutes < fridaySunsetMinutes) {
      statusSubtitle = `הגיע זמן הדלקת נרות (${candleLightingTime}), שקיעה ב-${fridayZmanim.sunset}`;
    } else {
      statusSubtitle = 'שבת קודש נכנסה! שבת שלום ומבורך';
    }
  } else if (isShabbat) {
    statusTitle = 'היום שבת קודש';
    if (nowMinutes < havdalahMinutes) {
      const diff = havdalahMinutes - nowMinutes;
      const hrs = Math.floor(diff / 60);
      const mins = diff % 60;
      countdownText = hrs > 0 ? `עוד ${hrs} שעות ו-${mins} דק׳` : `עוד ${mins} דק׳`;
      statusSubtitle = `יציאת השבת ב-${havdalahTime} (${countdownText})`;
    } else {
      statusSubtitle = `שבוע טוב ומבורך! צאת שבת חל ב-${havdalahTime}`;
    }
  }

  const fridayJt = getJerusalemTime(fridayDate);
  const shabbatJt = getJerusalemTime(shabbatDate);

  const fridayDateStr = `${fridayJt.day} ב${formatMonthHe(fridayJt.month)}`;
  const shabbatDateStr = `${shabbatJt.day} ב${formatMonthHe(shabbatJt.month)}`;

  // Determine accurate Parasha:
  const shabbatIso = formatDateYYYYMMDD(shabbatDate);
  const fallbackParasha = getFallbackParasha(shabbatIso);
  const finalParasha =
    parashaOverride && parashaOverride !== 'פרשת השבוע'
      ? parashaOverride
      : (fallbackParasha || 'פרשת השבוע');

  return {
    parasha: finalParasha,
    specialShabbat: specialShabbatOverride,
    fridayDateStr,
    shabbatDateStr,
    candleLighting: candleLightingTime,
    candleLightingMinutes: candleMinutes,
    candleRuleNote,
    sunsetFriday: fridayZmanim.sunset,
    sunsetShabbat: shabbatZmanim.sunset,
    havdalah: havdalahTime,
    havdalahRT: havdalahRTTime,
    isFriday,
    isShabbat,
    statusTitle,
    statusSubtitle,
    countdownText
  };
}

function formatMonthHe(monthNum: number): string {
  const months = [
    'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
    'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'
  ];
  return months[monthNum - 1] || '';
}

function formatShortDayHe(dayOfWeek: number): string {
  const days = ['יום א׳', 'יום ב׳', 'יום ג׳', 'יום ד׳', 'יום ה׳', 'יום ו׳', 'שבת'];
  return days[dayOfWeek] || '';
}

/**
 * מחזיר את כל אירועי מעגל השנה היהודית לשנה העברית הנוכחית והבאה
 * בדיוק אסטרונומי מלא מלוח השנה העברי הרשמי
 */
export function getHebrewCalendarEvents(now: Date = new Date()): any[] {
  try {
    const hNow = new HDate(now);
    const thisYear = hNow.getFullYear();
    const ev1 = HebrewCalendar.calendar({ year: thisYear, isHebrewYear: true, il: true });
    const ev2 = HebrewCalendar.calendar({ year: thisYear + 1, isHebrewYear: true, il: true });
    return [...ev1, ...ev2];
  } catch {
    return [];
  }
}

/**
 * רשימת ששת הצומות המלאה של מעגל השנה היהודית
 * מחושבת בדיוק לפי שנת הלוח העברי (כולל דחיות שבת) וזמני השמש במיקום המשתמש
 */
export function buildFastsList(
  lat: number,
  lng: number,
  locName: string = 'נתניה',
  currentDate: Date = new Date(),
  cachedHebcalItems?: any[],
  options?: { elevation?: number; timeZone?: string }
): FastTimeItem[] {
  const timeZone = getLocationTimeZone(lat, lng, locName, options?.timeZone);
  const elevation = getElevationSync(lat, lng, locName, options?.elevation);
  const zOpts = { elevation, timeZone };
  const now = currentDate;
  const currentYear = now.getFullYear();
  const nowMidnight = new Date(now);
  nowMidnight.setHours(0, 0, 0, 0);

  const events = getHebrewCalendarEvents(now);

  const fastDefs = [
    {
      id: 'gedalia',
      name: 'צום גדליה',
      hebrewDateStr: 'ג׳ בתשרי',
      defaultDateStr: `${currentYear}-09-14`,
      isMajor: false,
      match: (e: any) => e.desc?.includes('Tzom Gedaliah'),
      customsNotes: 'צום קל. מותר ברחיצה, סיכה ונעילת הסנדל. עדות המזרח אומרים ״עננו״ בתפילת מנחה.'
    },
    {
      id: 'yom_kippur',
      name: 'יום הכיפורים',
      hebrewDateStr: 'י׳ בתשרי',
      defaultDateStr: `${currentYear}-09-21`,
      isMajor: true,
      match: (e: any) => e.desc?.includes('Yom Kippur'),
      customsNotes: 'חמישה עינויים: אכילה ושתיה, רחיצה, סיכה, נעילת הסנדל ותשמיש. שבת שבתון מעינויי התורה.'
    },
    {
      id: 'tevet',
      name: 'צום עשרה בטבת',
      hebrewDateStr: 'י׳ בטבת',
      defaultDateStr: `${currentYear}-12-20`,
      isMajor: false,
      match: (e: any) => e.desc?.includes('Asara B\'Tevet'),
      customsNotes: 'זכר למצור על ירושלים. צום קל. עננו במנחה.'
    },
    {
      id: 'esther',
      name: 'תענית אסתר',
      hebrewDateStr: 'י״ג באדר',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-03-02`,
      isMajor: false,
      match: (e: any) => e.desc?.includes('Ta\'anit Esther'),
      customsNotes: 'זכר לתענית בימי מרדכי ואסתר. עננו במנחה, נתינת זכר למחצית השקל.'
    },
    {
      id: 'tamuz',
      name: 'צום שבעה עשר בתמוז',
      hebrewDateStr: 'י״ז בתמוז',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-07-02`,
      isMajor: false,
      match: (e: any) => e.desc?.includes('Tzom Tammuz'),
      customsNotes: 'תחילת ימי בין המצרים. הובקעה העיר ירושלים. עננו במנחה.'
    },
    {
      id: 'av',
      name: 'צום תשעה באב',
      hebrewDateStr: 'ט׳ באב',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-07-23`,
      isMajor: true,
      match: (e: any) => e.desc === 'Tish\'a B\'Av' || e.desc?.includes('Tish\'a B\'Av (observed)'),
      customsNotes: 'חורבן בית ראשון ושני. חמישה עינויים משקיעת החמה, קריאת איכה וקינות, טלית ותפילין במנחה.'
    }
  ];

  return fastDefs.map((def) => {
    let fastDate: Date | null = null;

    if (events.length > 0) {
      const matches = events.filter(def.match);
      const target = matches.find((e: any) => {
        const d = e.getDate().greg();
        d.setHours(12, 0, 0, 0);
        return (d.getTime() - nowMidnight.getTime()) >= -1 * 86400000;
      }) || matches[matches.length - 1];

      if (target) {
        fastDate = target.getDate().greg();
        fastDate.setHours(12, 0, 0, 0);
      }
    }

    // Fallback to cached items from Hebcal API or default
    if (!fastDate && cachedHebcalItems && cachedHebcalItems.length > 0) {
      const match = cachedHebcalItems.find((item) => {
        const title = (item.title || '') + ' ' + (item.memo || '') + ' ' + (item.hebrew || '');
        if (title.includes('Erev ') || title.includes('ערב ') || item.category === 'candles' || item.category === 'havdalah') {
          return false;
        }
        if (def.id === 'gedalia' && title.includes('Gedalia')) return true;
        if (def.id === 'yom_kippur' && title.includes('Yom Kippur')) return true;
        if (def.id === 'tevet' && (title.includes('Tevet') || title.includes('עשרה בטבת'))) return true;
        if (def.id === 'esther' && (title.includes('Esther') || title.includes('אסתר'))) return true;
        if (def.id === 'tamuz' && (title.includes('Tammuz') || title.includes('תמוז'))) return true;
        if (def.id === 'av' && (title.includes('Tish’a') || title.includes('תשעה באב'))) return true;
        return false;
      });
      if (match && match.date) {
        fastDate = parseDateStrToNoon(match.date);
      }
    }

    if (!fastDate) {
      fastDate = parseDateStrToNoon(def.defaultDateStr);
    }

    const fastZmanim = calculateLocalZmanim(lat, lng, fastDate, locName, false, zOpts);

    let startTime = '';
    let startLabel = '';
    let endTime = '';
    let endLabel = '';
    let endTimeRT = '';

    if (def.isMajor) {
      // 24-hour fasts (Yom Kippur, 9 B'Av)
      if (def.id === 'yom_kippur') {
        const erevKippurDate = new Date(fastDate);
        erevKippurDate.setDate(fastDate.getDate() - 1);
        const erevZmanim = calculateLocalZmanim(lat, lng, erevKippurDate, locName, false, zOpts);
        const candleOffset = getCandleLightingOffsetMinutes(locName, lat, lng);

        let erevSunsetMinutes = 18 * 60 + 41;
        if (erevZmanim.sunset && erevZmanim.sunset !== '--:--') {
          const [h, m] = erevZmanim.sunset.split(':').map(Number);
          if (!isNaN(h) && !isNaN(m)) erevSunsetMinutes = h * 60 + m;
        }

        startTime = formatMinutesToHHMM(erevSunsetMinutes - candleOffset);
        startLabel = 'כניסת הצום והדלקת נרות';
        endTime = fastZmanim.tzeitShabbat || fastZmanim.tzeitHaKochavim;
        endLabel = 'צאת הצום ומוצאי יום כיפור';
        endTimeRT = fastZmanim.tzeitRabbeinuTam || '';
      } else {
        // Tisha B'Av starts at Sunset of Erev 9 Av, ends at Tzeit HaKochavim per Edot HaMizrach
        const erevAvDate = new Date(fastDate);
        erevAvDate.setDate(fastDate.getDate() - 1);
        const erevAvZmanim = calculateLocalZmanim(lat, lng, erevAvDate, locName, false, zOpts);

        startTime = erevAvZmanim.sunset;
        startLabel = 'כניסת הצום (שקיעת החמה)';
        endTime = fastZmanim.tzeitHaKochavim;
        endLabel = 'צאת הצום (צאת הכוכבים)';
        endTimeRT = fastZmanim.tzeitRabbeinuTam || '';
      }
    } else {
      // Minor daytime fasts: Alot 72 min to Tzeit HaKochavim per Edot HaMizrach
      startTime = fastZmanim.alot72min || fastZmanim.alotHaShachar;
      startLabel = 'כניסת הצום (עלות השחר)';
      endTime = fastZmanim.tzeitHaKochavim;
      endLabel = 'צאת הצום (צאת הכוכבים)';
      endTimeRT = fastZmanim.tzeitRabbeinuTam || '';
    }

    const itemMidnight = new Date(fastDate);
    itemMidnight.setHours(0, 0, 0, 0);

    const diffDays = Math.round((itemMidnight.getTime() - nowMidnight.getTime()) / (1000 * 60 * 60 * 24));
    // For 24h fasts (Yom Kippur, 9 Av), diffDays === 1 is Erev Fast (fast starts today!)
    const isErevToday = (def.id === 'yom_kippur' || def.id === 'av') && diffDays === 1;
    const isFastDayToday = diffDays === 0;
    const isToday = isErevToday || isFastDayToday;
    const isUpcoming = diffDays > 0 && diffDays <= 45;

    let countdownText = '';
    if (isErevToday) {
      countdownText = def.id === 'yom_kippur' ? 'היום ערב יום כיפור - כניסת הצום!' : 'היום כניסת הצום בשקיעה!';
    } else if (isFastDayToday) {
      countdownText = 'היום יום הצום!';
    } else if (diffDays === 1) {
      countdownText = 'מחר!';
    } else if (diffDays > 1) {
      countdownText = `בעוד ${diffDays} ימים`;
    }

    const fJt = getJerusalemTime(fastDate);
    const gregorianDateStr = `${formatShortDayHe(fJt.dayOfWeek)}, ${fJt.day} ב${formatMonthHe(fJt.month)}`;

    return {
      id: def.id,
      name: def.name,
      hebrewDateStr: def.hebrewDateStr,
      gregorianDateStr,
      gregorianDate: fastDate,
      startTime,
      startLabel,
      endTime,
      endLabel,
      endTimeRT,
      isMajor: def.isMajor,
      customsNotes: def.customsNotes,
      isToday,
      isUpcoming,
      daysUntil: diffDays,
      countdownText
    };
  });
}

/**
 * רשימת כל חגי ישראל ומועדי השנה עם זמני כניסה ויציאה מדויקים
 * כולל חנוכה, פורים, פסח, שבועות, ראש השנה, סוכות ושמחת תורה
 */
export function buildHolidaysList(
  lat: number,
  lng: number,
  locName: string = 'נתניה',
  currentDate: Date = new Date(),
  cachedHebcalItems?: any[],
  options?: { elevation?: number; timeZone?: string }
): HolidayTimeItem[] {
  const timeZone = getLocationTimeZone(lat, lng, locName, options?.timeZone);
  const elevation = getElevationSync(lat, lng, locName, options?.elevation);
  const zOpts = { elevation, timeZone };
  const now = currentDate;
  const currentYear = now.getFullYear();
  const nowMidnight = new Date(now);
  nowMidnight.setHours(0, 0, 0, 0);

  const events = getHebrewCalendarEvents(now);

  const holidayDefs: Array<{
    id: string;
    name: string;
    isYomTov: boolean;
    hebrewDateStr: string;
    defaultDateStr: string;
    match: (e: any) => boolean;
    isMultiDay: number;
    hasChametzTimes?: boolean;
    specialNotes: string;
  }> = [
    {
      id: 'rosh_hashanah',
      name: 'ראש השנה (יומיים)',
      isYomTov: true,
      hebrewDateStr: 'א׳-ב׳ בתשרי',
      defaultDateStr: `${currentYear}-09-12`,
      match: (e: any) => (e.desc?.includes('Rosh Hashana') && !e.desc?.includes('II') && !e.desc?.includes('Erev') && !e.desc?.includes('Behemot') && !e.desc?.includes('Ilanot')),
      isMultiDay: 2,
      specialNotes: 'הדלקת נרות בערב החג. תקיעת שופר, סימני החג בליל ראש השנה, תשליך.'
    },
    {
      id: 'sukkot',
      name: 'חג הסוכות (חג ראשון)',
      isYomTov: true,
      hebrewDateStr: 'ט״ו בתשרי',
      defaultDateStr: `${currentYear}-09-26`,
      match: (e: any) => e.desc?.startsWith('Sukkot I'),
      isMultiDay: 1,
      specialNotes: 'ישיבה בסוכה ונטילת ארבעת המינים (לולב, אתרוג, הדסים וערבות).'
    },
    {
      id: 'simchat_torah',
      name: 'שמיני עצרת ושמחת תורה',
      isYomTov: true,
      hebrewDateStr: 'כ״ב בתשרי',
      defaultDateStr: `${currentYear}-10-03`,
      match: (e: any) => e.desc?.startsWith('Shmini Atzeret'),
      isMultiDay: 1,
      specialNotes: 'הקפות שמחת תורה, סיום והתחלת קריאת התורה, תפילת הגשם (משיב הרוח ומוריד הגשם).'
    },
    {
      id: 'chanukah',
      name: 'חנוכה',
      isYomTov: false,
      hebrewDateStr: 'כ״ה בכסלו - ב׳/ג׳ בטבת',
      defaultDateStr: `${currentYear}-12-05`,
      match: (e: any) => e.desc?.includes('Chanukah: 1 Candle'),
      isMultiDay: 8,
      specialNotes: 'הדלקת נרות חנוכה, אמירת על הניסים בתפילה ובברכת המזון, והלל שלם בכל יום.'
    },
    {
      id: 'tu_bishvat',
      name: 'ט״ו בשבט',
      isYomTov: false,
      hebrewDateStr: 'ט״ו בשבט',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-01-23`,
      match: (e: any) => e.desc === 'Tu BiShvat',
      isMultiDay: 1,
      specialNotes: 'ראש השנה לאילנות. נוהגים לאכול מפירות שנשתבחה בהם ארץ ישראל.'
    },
    {
      id: 'purim',
      name: 'פורים',
      isYomTov: false,
      hebrewDateStr: 'י״ד באדר',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-03-14`,
      match: (e: any) => e.desc === 'Purim' || e.desc === 'Purim (observed)',
      isMultiDay: 1,
      specialNotes: 'מקרא מגילה בלילה וביום, משלוח מנות איש לרעהו, מתנות לאביונים, משתה ושמחה, אמירת על הניסים.'
    },
    {
      id: 'pesach_first',
      name: 'פסח (חג ראשון)',
      isYomTov: true,
      hebrewDateStr: 'ט״ו בניסן',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-04-15`,
      match: (e: any) => e.desc?.startsWith('Pesach I'),
      isMultiDay: 1,
      hasChametzTimes: true,
      specialNotes: 'ליל הסדר, אכילת מצה ומרור, סיפור יציאת מצרים, תפילת הטל (מוריד הטל).'
    },
    {
      id: 'pesach_seventh',
      name: 'שביעי של פסח',
      isYomTov: true,
      hebrewDateStr: 'כ״א בניסן',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-04-21`,
      match: (e: any) => e.desc?.startsWith('Pesach VII'),
      isMultiDay: 1,
      specialNotes: 'זכר לבקיעת ים סוף, אמירת שירת הים.'
    },
    {
      id: 'lag_baomer',
      name: 'ל״ג בעומר',
      isYomTov: false,
      hebrewDateStr: 'י״ח באייר',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-05-25`,
      match: (e: any) => e.desc === 'Lag BaOmer',
      isMultiDay: 1,
      specialNotes: 'הילולת התנא רבי שמעון בר יוחאי זיע״א. אין אומרים תחנון.'
    },
    {
      id: 'shavuot',
      name: 'חג השבועות',
      isYomTov: true,
      hebrewDateStr: 'ו׳ בסיוון',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-05-22`,
      match: (e: any) => e.desc?.startsWith('Shavuot'),
      isMultiDay: 1,
      specialNotes: 'חג מתן תורה. תיקון ליל שבועות, אכילת מאכלי חלב, קריאת האזהרות ומגילת רות.'
    },
    {
      id: 'tu_bav',
      name: 'ט״ו באב',
      isYomTov: false,
      hebrewDateStr: 'ט״ו באב',
      defaultDateStr: `${currentYear + (now.getMonth() > 8 ? 1 : 0)}-08-18`,
      match: (e: any) => e.desc === 'Tu B\'Av',
      isMultiDay: 1,
      specialNotes: 'יום שמחה בישראל. אין אומרים תחנון.'
    }
  ];

  return holidayDefs.map((def) => {
    let holidayDate: Date;
    let erevDate: Date;
    let exitDate: Date;

    if (events.length > 0) {
      const matches = events.filter(def.match);
      const target = matches.find((e: any) => {
        const d = e.getDate().greg();
        d.setHours(12, 0, 0, 0);
        const offset = def.id === 'chanukah' ? -8 : (def.id === 'rosh_hashanah' ? -2 : -1);
        return (d.getTime() - nowMidnight.getTime()) >= offset * 86400000;
      }) || matches[matches.length - 1];

      if (target) {
        if (def.id === 'chanukah') {
          erevDate = target.getDate().greg();
          erevDate.setHours(12, 0, 0, 0);
          holidayDate = new Date(erevDate);
          holidayDate.setDate(holidayDate.getDate() + 1);
          exitDate = new Date(erevDate);
          exitDate.setDate(exitDate.getDate() + 8);
        } else {
          holidayDate = target.getDate().greg();
          holidayDate.setHours(12, 0, 0, 0);
          erevDate = new Date(holidayDate);
          erevDate.setDate(holidayDate.getDate() - 1);
          exitDate = new Date(holidayDate);
          if (def.isMultiDay > 1) {
            exitDate.setDate(holidayDate.getDate() + (def.isMultiDay - 1));
          }
        }
      } else {
        holidayDate = parseDateStrToNoon(def.defaultDateStr);
        erevDate = new Date(holidayDate);
        erevDate.setDate(holidayDate.getDate() - 1);
        exitDate = new Date(holidayDate);
        if (def.isMultiDay > 1) {
          exitDate.setDate(holidayDate.getDate() + (def.isMultiDay - 1));
        }
      }
    } else {
      holidayDate = parseDateStrToNoon(def.defaultDateStr);
      erevDate = new Date(holidayDate);
      erevDate.setDate(holidayDate.getDate() - 1);
      exitDate = new Date(holidayDate);
      if (def.isMultiDay > 1) {
        exitDate.setDate(holidayDate.getDate() + (def.isMultiDay - 1));
      }
    }

    let entryTime = '';
    let entryLabel = '';
    let exitTime = '';
    let exitLabel = '';
    let exitTimeRT: string | undefined;
    let chametzTimes: HolidayTimeItem['chametzTimes'];
    let chanukahTimes: HolidayTimeItem['chanukahTimes'];

    const erevMidnight = new Date(erevDate);
    erevMidnight.setHours(0, 0, 0, 0);
    const holidayMidnight = new Date(holidayDate);
    holidayMidnight.setHours(0, 0, 0, 0);
    const exitMidnight = new Date(exitDate);
    exitMidnight.setHours(0, 0, 0, 0);

    if (def.isYomTov) {
      const erevZmanim = calculateLocalZmanim(lat, lng, erevDate, locName, false, zOpts);
      const exitZmanim = calculateLocalZmanim(lat, lng, exitDate, locName, false, zOpts);
      const candleOffset = getCandleLightingOffsetMinutes(locName, lat, lng);

      let erevSunsetMinutes = 18 * 60 + 30;
      if (erevZmanim.sunset && erevZmanim.sunset !== '--:--') {
        const [h, m] = erevZmanim.sunset.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) erevSunsetMinutes = h * 60 + m;
      }

      entryTime = formatMinutesToHHMM(erevSunsetMinutes - candleOffset);
      entryLabel = 'כניסת החג והדלקת נרות';
      exitTime = exitZmanim.tzeitShabbat || exitZmanim.tzeitHaKochavim;
      exitLabel = 'צאת החג / הבדלה';
      exitTimeRT = exitZmanim.tzeitRabbeinuTam;

      if (def.hasChametzTimes) {
        chametzTimes = {
          sofAchilatChametzMga: erevZmanim.sofZmanShmaMga || '09:55',
          sofAchilatChametzGra: erevZmanim.sofZmanShmaGra || '10:20',
          biurChametz: erevZmanim.sofZmanTfilla || '11:25'
        };
      }
    } else if (def.id === 'chanukah') {
      const candleNames = [
        '',
        'נר ראשון',
        'נר שני',
        'נר שלישי',
        'נר רביעי',
        'נר חמישי',
        'נר שישי',
        'נר שביעי',
        'נר שמיני'
      ];

      const daysSinceErev = Math.round((nowMidnight.getTime() - erevMidnight.getTime()) / (1000 * 60 * 60 * 24));
      const isWithinLightingDays = daysSinceErev >= 0 && daysSinceErev <= 7;
      const candleNumber = isWithinLightingDays ? daysSinceErev + 1 : 1;
      const candleName = candleNames[candleNumber] || 'נר ראשון';

      const targetLightingDate = isWithinLightingDays ? new Date(now) : new Date(erevDate);
      targetLightingDate.setHours(12, 0, 0, 0);

      const cZmanim = calculateLocalZmanim(lat, lng, targetLightingDate, locName, false, zOpts);
      const cJt = getDateTimePartsInZone(targetLightingDate, timeZone);
      const candleOffset = getCandleLightingOffsetMinutes(locName, lat, lng);

      let sunsetMin = 16 * 60 + 40;
      if (cZmanim.sunset && cZmanim.sunset !== '--:--') {
        const [h, m] = cZmanim.sunset.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) sunsetMin = h * 60 + m;
      }

      let tzeitMin = sunsetMin + 20;
      if (cZmanim.tzeitHaKochavim && cZmanim.tzeitHaKochavim !== '--:--') {
        const [h, m] = cZmanim.tzeitHaKochavim.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) tzeitMin = h * 60 + m;
      }

      let havdalahMin = sunsetMin + 37;
      if (cZmanim.tzeitShabbat && cZmanim.tzeitShabbat !== '--:--') {
        const [h, m] = cZmanim.tzeitShabbat.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) havdalahMin = h * 60 + m;
      }

      const isFridayLighting = cJt.dayOfWeek === 5;
      const isMotzaeiShabbatLighting = cJt.dayOfWeek === 6;
      const tzeitTimeStr = formatMinutesToHHMM(tzeitMin);
      const shabbatCandleDeadline = formatMinutesToHHMM(sunsetMin - candleOffset);
      const havdalahStr = formatMinutesToHHMM(havdalahMin);

      const lightingTime = isFridayLighting
        ? shabbatCandleDeadline
        : isMotzaeiShabbatLighting
          ? havdalahStr
          : tzeitTimeStr;

      const lightingLabel = isFridayLighting
        ? `הדלקת ${candleName} (בערב שבת – לפני שבת)`
        : isMotzaeiShabbatLighting
          ? `הדלקת ${candleName} (במוצ״ש – צאת השבת)`
          : `הדלקת ${candleName} (צאת הכוכבים)`;

      const minBurnUntilMinutes = isMotzaeiShabbatLighting ? havdalahMin + 30 : tzeitMin + 30;
      const minBurnUntilTime = formatMinutesToHHMM(minBurnUntilMinutes);
      const minBurnLabel = isMotzaeiShabbatLighting
        ? 'בעירת הנרות לפחות עד (30 דק׳ ממוצ״ש)'
        : 'בעירת הנרות לפחות עד (30 דק׳ מצאת הכוכבים)';

      chanukahTimes = {
        candleNumber,
        candleName,
        lightingTime,
        lightingLabel,
        minBurnUntilTime,
        minBurnLabel,
        tzeitTime: tzeitTimeStr,
        isFridayLighting,
        isMotzaeiShabbatLighting,
        shabbatCandleDeadline: isFridayLighting ? shabbatCandleDeadline : undefined,
        isLightingToday: isWithinLightingDays
      };

      entryTime = lightingTime;
      entryLabel = lightingLabel;
      exitTime = minBurnUntilTime;
      exitLabel = minBurnLabel;
    }

    let isToday = false;
    let diffDays = 0;
    let countdownText = '';
    let hideDateSubtitle = false;

    if (def.isYomTov) {
      diffDays = Math.round((erevMidnight.getTime() - nowMidnight.getTime()) / (1000 * 60 * 60 * 24));
      const isErevToday = diffDays === 0;
      const isChagToday = diffDays < 0 && nowMidnight.getTime() <= exitMidnight.getTime();
      isToday = isErevToday || isChagToday;

      if (isErevToday) {
        countdownText = 'היום ערב חג - הדלקת נרות!';
      } else if (isChagToday) {
        countdownText = 'היום חג!';
      } else if (diffDays === 1) {
        countdownText = 'מחר ערב חג!';
      } else if (diffDays > 1) {
        countdownText = `בעוד ${diffDays} ימים`;
      }
    } else if (def.id === 'chanukah') {
      diffDays = Math.round((holidayMidnight.getTime() - nowMidnight.getTime()) / (1000 * 60 * 60 * 24));
      const daysSinceErev = Math.round((nowMidnight.getTime() - erevMidnight.getTime()) / (1000 * 60 * 60 * 24));
      const isErevChanukahToday = daysSinceErev === 0;
      const isChagToday =
        nowMidnight.getTime() >= holidayMidnight.getTime() &&
        nowMidnight.getTime() <= exitMidnight.getTime();
      isToday = isErevChanukahToday || isChagToday;

      if (isErevChanukahToday) {
        countdownText = 'הערב הדלקת נר ראשון של חנוכה!';
      } else if (isChagToday && chanukahTimes) {
        const dayLabels = ['', 'יום א׳', 'יום ב׳', 'יום ג׳', 'יום ד׳', 'יום ה׳', 'יום ו׳', 'יום ז׳', 'זאת חנוכה'];
        const dayIndex = Math.round((nowMidnight.getTime() - holidayMidnight.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const dayBadge = dayLabels[dayIndex] || '';
        hideDateSubtitle = dayIndex > 1;
        countdownText = chanukahTimes.isLightingToday
          ? `חנוכה (${dayBadge}) · הערב ${chanukahTimes.candleName}`
          : `היום ${dayBadge} (חנוכה)`;
      } else if (daysSinceErev === -1) {
        countdownText = 'מחר בערב נר ראשון!';
      } else if (diffDays === 1) {
        countdownText = 'מחר!';
      } else if (diffDays > 1) {
        countdownText = `בעוד ${diffDays} ימים`;
      }
    } else {
      diffDays = Math.round((holidayMidnight.getTime() - nowMidnight.getTime()) / (1000 * 60 * 60 * 24));
      const isChagToday =
        nowMidnight.getTime() >= holidayMidnight.getTime() &&
        nowMidnight.getTime() <= exitMidnight.getTime();
      isToday = isChagToday;

      if (isChagToday) {
        countdownText = `היום ${def.name}!`;
      } else if (diffDays === 1) {
        countdownText = 'מחר!';
      } else if (diffDays > 1) {
        countdownText = `בעוד ${diffDays} ימים`;
      }
    }

    const isUpcoming = !isToday && diffDays > 0 && diffDays <= 45;

    const hJt = getJerusalemTime(holidayDate);
    const gregorianDateStr = `${formatShortDayHe(hJt.dayOfWeek)}, ${hJt.day} ב${formatMonthHe(hJt.month)}`;

    return {
      id: def.id,
      name: def.name,
      isYomTov: def.isYomTov,
      hebrewDateStr: def.hebrewDateStr,
      gregorianDateStr,
      gregorianDate: holidayDate,
      entryTime,
      entryLabel,
      exitTime,
      exitLabel,
      exitTimeRT,
      specialNotes: def.specialNotes,
      chametzTimes,
      chanukahTimes,
      isToday,
      isUpcoming,
      daysUntil: diffDays,
      countdownText,
      hideDateSubtitle
    };
  });
}

/**
 * שליפת כל זמני השבתות, הצומות והחגים יחד,
 * עם סנכרון רשמי מ-Hebcal ומנוע החישוב האסטרונומי
 */
export async function fetchSpecialTimes(
  lat: number,
  lng: number,
  locName: string = 'נתניה',
  currentDate: Date = new Date(),
  options?: { elevation?: number; timeZone?: string }
): Promise<SpecialTimesData> {
  const timeZone = getLocationTimeZone(lat, lng, locName, options?.timeZone);
  let elevation = options?.elevation;
  if (typeof elevation !== 'number' || isNaN(elevation)) {
    try {
      elevation = await fetchElevation(lat, lng, locName);
    } catch {
      elevation = getElevationSync(lat, lng, locName);
    }
  }
  const zOpts = { elevation, timeZone };
  const jt = getDateTimePartsInZone(currentDate, timeZone);

  let isPastShabbatSunset = false;
  if (jt.dayOfWeek === 6) {
    const todayZmanim = calculateLocalZmanim(lat, lng, currentDate, locName, false, zOpts);
    let sMin = 18 * 60 + 30;
    if (todayZmanim.sunset && todayZmanim.sunset !== '--:--') {
      const [h, m] = todayZmanim.sunset.split(':').map(Number);
      if (!isNaN(h) && !isNaN(m)) sMin = h * 60 + m;
    }
    if ((jt.hours * 60 + jt.minutes) >= sMin) {
      isPastShabbatSunset = true;
    }
  }

  let daysToFriday = 5 - jt.dayOfWeek;
  if (jt.dayOfWeek === 6) {
    daysToFriday = isPastShabbatSunset ? 6 : -1;
  }

  const targetFriday = new Date(currentDate);
  targetFriday.setDate(currentDate.getDate() + daysToFriday);
  targetFriday.setHours(12, 0, 0, 0);

  const targetShabbat = new Date(targetFriday);
  targetShabbat.setDate(targetFriday.getDate() + 1);
  targetShabbat.setHours(12, 0, 0, 0);

  const shabbatIso = formatDateYYYYMMDD(targetShabbat);
  let parashaName = getFallbackParasha(shabbatIso) || 'פרשת השבוע';
  let specialShabbat: string | undefined;
  let cachedItems: any[] = [];

  const candleOffset = getCandleLightingOffsetMinutes(locName, lat, lng);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const gy = targetFriday.getFullYear();
    const gm = targetFriday.getMonth() + 1;
    const gd = targetFriday.getDate();

    const res = await fetch(
      `https://www.hebcal.com/shabbat?cfg=json&latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&tzid=${encodeURIComponent(timeZone)}&b=${candleOffset}&m=50&gy=${gy}&gm=${gm}&gd=${gd}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.items)) {
        cachedItems = data.items;
        const parashaItem = data.items.find((i: any) => i.category === 'parashat');
        if (parashaItem) {
          parashaName = parashaItem.hebrew || parashaItem.title || parashaName;
        }
        const shabbatItem = data.items.find(
          (i: any) => i.category === 'holiday' && i.subcat === 'shabbat'
        );
        if (shabbatItem) {
          specialShabbat = shabbatItem.hebrew || shabbatItem.title;
        }
      }
    }
  } catch {
    // Graceful offline fallback
  }

  const shabbat = calculateShabbatTimes(lat, lng, locName, currentDate, parashaName, specialShabbat, zOpts);
  const fasts = buildFastsList(lat, lng, locName, currentDate, cachedItems, zOpts);
  const holidays = buildHolidaysList(lat, lng, locName, currentDate, cachedItems, zOpts);

  // Check if today has a special active event: Fast, Shabbat, or Holiday
  let activeToday: SpecialTimesData['activeToday'] = null;

  const todayFast = fasts.find((f) => f.isToday);
  if (todayFast) {
    let fastTitle = `${todayFast.name} חל היום!`;
    if (todayFast.countdownText.includes('ערב')) {
      fastTitle = todayFast.id === 'yom_kippur' ? 'היום ערב יום כיפור - כניסת הצום!' : `היום ערב ${todayFast.name}!`;
    }
    activeToday = {
      type: 'fast',
      title: fastTitle,
      subtitle: todayFast.customsNotes,
      entryOrStart: todayFast.startTime,
      exitOrEnd: todayFast.endTime,
      exitRT: todayFast.endTimeRT
    };
  } else if (shabbat.isFriday) {
    activeToday = {
      type: 'shabbat',
      title: `היום ערב שבת קודש - ${shabbat.parasha}`,
      subtitle: shabbat.statusSubtitle || `כניסת שבת ב-${shabbat.candleLighting}`,
      entryOrStart: shabbat.candleLighting,
      exitOrEnd: shabbat.havdalah,
      exitRT: shabbat.havdalahRT
    };
  } else if (shabbat.isShabbat) {
    activeToday = {
      type: 'shabbat',
      title: `היום שבת קודש - ${shabbat.parasha}`,
      subtitle: shabbat.statusSubtitle || `צאת השבת ב-${shabbat.havdalah}`,
      entryOrStart: shabbat.candleLighting,
      exitOrEnd: shabbat.havdalah,
      exitRT: shabbat.havdalahRT
    };
  } else {
    const todayHoliday = holidays.find((h) => h.isToday && h.isYomTov);
    if (todayHoliday) {
      let holidayTitle = `${todayHoliday.name} חל היום!`;
      if ((todayHoliday.countdownText || '').includes('ערב')) {
        holidayTitle = `היום ערב ${todayHoliday.name} - כניסת החג!`;
      }
      activeToday = {
        type: 'holiday',
        title: holidayTitle,
        subtitle: todayHoliday.specialNotes || '',
        entryOrStart: todayHoliday.entryTime,
        exitOrEnd: todayHoliday.exitTime,
        exitRT: todayHoliday.exitTimeRT
      };
    }
  }

  return {
    shabbat,
    fasts,
    holidays,
    activeToday,
    lastUpdated: new Date()
  };
}

export interface SpecialZmanimRow {
  label: string;
  time: string;
  isSpecial: boolean;
  highlightType: 'fast' | 'shabbat' | 'holiday';
}

export function getFastShortName(name: string): string {
  if (name.includes('גדליה')) return 'גדליה';
  if (name.includes('כיפורים') || name.includes('כיפור')) return 'יום כיפור';
  if (name.includes('טבת')) return 'עשרה בטבת';
  if (name.includes('אסתר')) return 'אסתר';
  if (name.includes('תמוז')) return 'י״ז בתמוז';
  if (name.includes('אב')) return 'תשעה באב';
  return name.replace(/^צום\s+/, '').replace(/^תענית\s+/, '');
}

export function getTodaySpecialZmanimRows(specialTimes: SpecialTimesData): SpecialZmanimRow[] {
  const rows: SpecialZmanimRow[] = [];

  // 1. Fast Day (צום)
  const todayFast = specialTimes.fasts.find((f) => f.isToday);
  if (todayFast) {
    const isYK = todayFast.id === 'yom_kippur';
    rows.push({
      label: isYK ? 'כניסת הצום והדלקת נרות' : (todayFast.startLabel || 'כניסת הצום'),
      time: todayFast.startTime,
      isSpecial: true,
      highlightType: 'fast'
    });
    rows.push({
      label: isYK ? 'צאת הצום ומוצאי יום כיפור' : (todayFast.endLabel || 'צאת הצום'),
      time: todayFast.endTime,
      isSpecial: true,
      highlightType: 'fast'
    });
    if (todayFast.endTimeRT) {
      rows.push({
        label: isYK ? 'צאת יום כיפור לרבנו תם' : 'צאת הצום לרבנו תם',
        time: todayFast.endTimeRT,
        isSpecial: true,
        highlightType: 'fast'
      });
    }
  }

  // 2. Holiday / Erev Holiday (יום טוב / ערב חג - רק לחגי יום טוב שיש בהם הדלקת נרות והבדלה)
  const todayHoliday = specialTimes.holidays.find((h) => h.isToday && h.isYomTov);
  if (todayHoliday && (!todayFast || todayFast.id !== 'yom_kippur')) {
    if (todayHoliday.chametzTimes) {
      rows.push({
        label: 'סוף זמן אכילת חמץ למג״א',
        time: todayHoliday.chametzTimes.sofAchilatChametzMga,
        isSpecial: true,
        highlightType: 'holiday'
      });
      rows.push({
        label: 'סוף זמן אכילת חמץ לגר״א',
        time: todayHoliday.chametzTimes.sofAchilatChametzGra,
        isSpecial: true,
        highlightType: 'holiday'
      });
      rows.push({
        label: 'סוף זמן ביעור חמץ',
        time: todayHoliday.chametzTimes.biurChametz,
        isSpecial: true,
        highlightType: 'holiday'
      });
    }
    if (todayHoliday.entryTime && todayHoliday.entryTime !== '--:--') {
      rows.push({
        label: `כניסת החג והדלקת נרות (${todayHoliday.name})`,
        time: todayHoliday.entryTime,
        isSpecial: true,
        highlightType: 'holiday'
      });
    }
    if (todayHoliday.exitTime && todayHoliday.exitTime !== '--:--') {
      rows.push({
        label: `צאת החג והבדלה (${todayHoliday.name})`,
        time: todayHoliday.exitTime,
        isSpecial: true,
        highlightType: 'holiday'
      });
    }
    if (todayHoliday.exitTimeRT && todayHoliday.exitTimeRT !== '--:--') {
      rows.push({
        label: `צאת החג לרבנו תם (${todayHoliday.name})`,
        time: todayHoliday.exitTimeRT,
        isSpecial: true,
        highlightType: 'holiday'
      });
    }
  }

  // 2.5 Chanukah Candle Lighting (חנוכה – הדלקת נרות וזמן בעירה נדרש)
  const todayChanukah = specialTimes.holidays.find(
    (h) => h.id === 'chanukah' && h.isToday && h.chanukahTimes?.isLightingToday
  );
  if (todayChanukah?.chanukahTimes) {
    const ct = todayChanukah.chanukahTimes;
    rows.push({
      label: ct.lightingLabel,
      time: ct.lightingTime,
      isSpecial: true,
      highlightType: 'holiday'
    });
    rows.push({
      label: ct.minBurnLabel,
      time: ct.minBurnUntilTime,
      isSpecial: true,
      highlightType: 'holiday'
    });
  }

  // 3. Friday (יום שישי / ערב שבת)
  if (specialTimes.shabbat.isFriday) {
    rows.push({
      label: `כניסת השבת (${specialTimes.shabbat.parasha})`,
      time: specialTimes.shabbat.candleLighting,
      isSpecial: true,
      highlightType: 'shabbat'
    });
    rows.push({
      label: 'יציאת השבת (מוצאי שבת)',
      time: specialTimes.shabbat.havdalah,
      isSpecial: true,
      highlightType: 'shabbat'
    });
    if (specialTimes.shabbat.havdalahRT) {
      rows.push({
        label: 'צאת השבת לרבנו תם',
        time: specialTimes.shabbat.havdalahRT,
        isSpecial: true,
        highlightType: 'shabbat'
      });
    }
  }

  // 4. Shabbat (שבת קודש)
  if (specialTimes.shabbat.isShabbat) {
    rows.push({
      label: `יציאת השבת והבדלה (${specialTimes.shabbat.parasha})`,
      time: specialTimes.shabbat.havdalah,
      isSpecial: true,
      highlightType: 'shabbat'
    });
    if (specialTimes.shabbat.havdalahRT) {
      rows.push({
        label: 'צאת השבת לרבנו תם',
        time: specialTimes.shabbat.havdalahRT,
        isSpecial: true,
        highlightType: 'shabbat'
      });
    }
  }

  return rows;
}

