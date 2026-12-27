/**
 * Halachic Conditions Engine - Sephardic & Eretz Yisrael Custom
 * 
 * Implements strict rules for:
 * 1. Birkat HaShanim (Barech Aleinu / Barechenu)
 * 2. Ya'aleh VeYavo (Rosh Chodesh, Pesach, Sukkot)
 * 3. Aseret Yemei Teshuva additions & changes (Amida, Kaddish, Avinu Malkeinu, Shir Hamaalot)
 * 4. Al HaNissim (Chanukah, Purim / Shushan Purim)
 * 5. Fasts & Ta'aniot (Aneinu, Nachem on 9 B'Av)
 * 6. Tachanun, Yehi Shem, and Vidui rules
 * 7. Date transitions at Sunset and Tzeit HaKochavim
 */

import { ZmanimTimes, isMotzaeiShabbatWindow, getDateTimePartsInZone } from './zmanim';
import { getOmerDayForHebrewDate, OMER_DAYS_COUNT_TEXTS, getOmerHebrewDate } from './sefiratHaOmer';
import { getJerusalemTime } from './hebrewDate';
import { getLocationTimeZone } from './location';

export type HebrewMonthName =
  | 'Tishri'
  | 'Heshvan'
  | 'Kislev'
  | 'Tevet'
  | 'Shevat'
  | 'Adar'
  | 'Adar I'
  | 'Adar II'
  | 'Nisan'
  | 'Iyar'
  | 'Sivan'
  | 'Tamuz'
  | 'Av'
  | 'Elul';

export interface HebrewCalendarDetails {
  day: number; // 1 to 30
  month: HebrewMonthName;
  monthHe: string;
  year: number; // e.g. 5786
  isLeapYear: boolean;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday ... 5 = Friday, 6 = Shabbat
  isJerusalem: boolean;
  hebrewDateStr: string; // e.g. "כ׳ באלול תשפ״ו"
}

export interface HalachicState {
  // Calendar context
  calendar: HebrewCalendarDetails;
  prayer: 'mincha' | 'arvit';
  isNight: boolean; // after sunset / tzeit

  // 1. ברכת השנים
  birkatHaShanim: 'barech_aleinu' | 'barechenu';
  birkatHaShanimLabel: string;
  birkatHaShanimRule: string;

  // 2. יעלה ויבא
  yaalehVeyavo: {
    active: boolean;
    occasion: 'rosh_chodesh' | 'pesach' | 'sukkot' | null;
    title: string;
    holidayToken: string; // e.g. "רֹאשׁ הַחֹדֶשׁ הַזֶּה"
  };

  // 3. תוספות עשרת ימי תשובה
  aseretYemeiTeshuva: boolean;
  kaddishLeelaLeela: boolean;
  kaddishOsehHaShalom: boolean;

  // 4. על הניסים
  alHaNissim: {
    active: boolean;
    occasion: 'chanukah' | 'purim' | 'shushan_purim' | null;
    title: string;
  };

  // 5. תעניות וצומות (עננו, נחם)
  fastDay: {
    isFast: boolean;
    fastName: string;
    sayAneinu: boolean; // In Mincha
    sayNachem: boolean; // In Mincha of 9 B'Av
  };

  // 6. תחנון ויהי שם
  tachanun: {
    sayTachanun: boolean; // true = say Vidui + 13 Midot + Nefilat Apayim; false = say Yehi Shem only
    omissionReason: string | null;
    sayAvinuMalkeinu: boolean;
    sayBedtimeVidui?: boolean; // Whether Vidui is recited in Bedtime Shema tonight
    bedtimeViduiOmissionReason?: string | null;
  };

  // Other specific additions
  barkhiNafshi: boolean; // Arvit on Rosh Chodesh
  isMotzeiShabbat: boolean; // Motzaei Shabbat window (Tzeit HaKochavim to Alot 90 min)
  ataChonantanu: boolean; // Motzaei Shabbat Arvit
  isFridayMincha: boolean; // Friday Mincha: Hashem Malach Ge'ut Lavesh

  // Sefirat HaOmer (16 Nisan to 5 Sivan in Arvit)
  sefiratHaOmer: {
    isActive: boolean;
    omerDay: number | null;
    dayText: string;
    hebrewDateStr: string;
  };

  // Chanukah (25 Kislev to 2/3 Tevet)
  chanukah: {
    isActive: boolean;
    day: number | null;
    dayName: string;
  };

  // Badges for top header display
  badges: Array<{
    id: string;
    label: string;
    type: 'gold' | 'blue' | 'purple' | 'amber' | 'emerald' | 'rose' | 'teal' | 'indigo';
    tooltip?: string;
  }>;
}

/**
 * Checks if a Hebrew year is a leap year (19-year Metonic cycle)
 */
export function isHebrewLeapYear(hebrewYear: number): boolean {
  return (7 * hebrewYear + 1) % 19 < 7;
}

/**
 * Map Intl English month name to typed HebrewMonthName
 */
export function normalizeHebrewMonth(rawMonth: string): HebrewMonthName {
  const m = rawMonth.trim();
  if (m.includes('Tishri') || m.includes('Tishrei')) return 'Tishri';
  if (m.includes('Heshvan') || m.includes('Cheshvan')) return 'Heshvan';
  if (m.includes('Kislev')) return 'Kislev';
  if (m.includes('Tevet')) return 'Tevet';
  if (m.includes('Shevat') || m.includes('Shvat')) return 'Shevat';
  if (m.includes('Adar II') || m.includes('Adar 2')) return 'Adar II';
  if (m.includes('Adar I') || m.includes('Adar 1')) return 'Adar I';
  if (m.includes('Adar')) return 'Adar';
  if (m.includes('Nisan') || m.includes('Nissan')) return 'Nisan';
  if (m.includes('Iyar') || m.includes('Iyyar')) return 'Iyar';
  if (m.includes('Sivan')) return 'Sivan';
  if (m.includes('Tamuz') || m.includes('Tammuz')) return 'Tamuz';
  if (m.includes('Av')) return 'Av';
  if (m.includes('Elul')) return 'Elul';
  return 'Tishri';
}

/**
 * Get Hebrew Month Name in Hebrew
 */
export function getHebrewMonthHebrew(month: HebrewMonthName): string {
  switch (month) {
    case 'Tishri': return 'תשרי';
    case 'Heshvan': return 'חשוון';
    case 'Kislev': return 'כסלו';
    case 'Tevet': return 'טבת';
    case 'Shevat': return 'שבט';
    case 'Adar': return 'אדר';
    case 'Adar I': return 'אדר א׳';
    case 'Adar II': return 'אדר ב׳';
    case 'Nisan': return 'ניסן';
    case 'Iyar': return 'אייר';
    case 'Sivan': return 'סיוון';
    case 'Tamuz': return 'תמוז';
    case 'Av': return 'אב';
    case 'Elul': return 'אלול';
  }
}

/**
 * Parses time string "HH:MM" into fractional hours (e.g. "19:30" => 19.5)
 */
function parseTimeToHours(timeStr?: string): number | null {
  if (!timeStr || !timeStr.includes(':')) return null;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m)) return null;
  return h + m / 60;
}

/**
 * Determines whether the current moment is after Tzeit HaKochavim / Sunset
 */
export function isCurrentlyNight(date: Date, zmanim?: ZmanimTimes | null): boolean {
  const jt = getJerusalemTime(date);
  const currentHours = jt.hours + jt.minutes / 60 + jt.seconds / 3600;

  if (zmanim) {
    // If tzeit is provided, nightfall officially begins at Tzeit HaKochavim (halachic night)
    const tzeitH = parseTimeToHours(zmanim.tzeitHaKochavim);
    if (tzeitH !== null) {
      // Early morning before sunrise (00:00 to sunrise) is also night in Hebrew calendar
      const sunriseH = parseTimeToHours(zmanim.sunrise) ?? 6.0;
      if (currentHours < sunriseH) return true;
      if (currentHours >= tzeitH) return true;
      return false;
    }

    const sunsetH = parseTimeToHours(zmanim.sunset);
    if (sunsetH !== null) {
      const sunriseH = parseTimeToHours(zmanim.sunrise) ?? 6.0;
      if (currentHours < sunriseH) return true;
      if (currentHours >= sunsetH) return true;
      return false;
    }
  }

  // Default fallback for Israel (sunset ~18:00 in autumn/winter)
  if (currentHours < 5.5 || currentHours >= 18.0) return true;
  return false;
}

/**
 * Resolves the effective Gregorian target Date for the given prayer ('mincha' vs 'arvit').
 * - In Jewish halacha, when it is NIGHT (between sunset / Tzeit HaKochavim and midnight),
 *   the Jewish day has ALREADY advanced to the next secular calendar day (D+1).
 *   Therefore, any prayer viewed/evaluated at night targets D+1.
 * - For Arvit viewed during daytime: targets the upcoming evening/night (D+1).
 * - For Mincha/Shacharit viewed during daytime: targets current day (D).
 * - Between midnight 00:00 and sunrise: secular date has already rolled to D+1, so target is already correct.
 */
export function getPrayerTargetDate(
  date: Date,
  prayer: 'mincha' | 'arvit',
  zmanim?: ZmanimTimes | null
): Date {
  const target = new Date(date);
  const jt = getJerusalemTime(date);
  const currentHours = jt.hours + jt.minutes / 60;
  const isNight = isCurrentlyNight(date, zmanim);

  // If it is halachically night between sunset and midnight (e.g. 17:30 to 23:59),
  // the Jewish calendar date has ALREADY advanced to the next secular calendar day D+1!
  if (isNight && currentHours >= 17.0) {
    target.setDate(target.getDate() + 1);
    return target;
  }

  // Daytime prayer logic:
  // Arvit is always prayed at night. If viewed during daytime before sunset,
  // target the upcoming evening/night which belongs to the next Jewish day.
  if (prayer === 'arvit' && !isNight && currentHours >= 5.0) {
    target.setDate(target.getDate() + 1);
    return target;
  }

  // Between 00:00 midnight and sunrise, the secular date has already rolled over at midnight
  // to D+1, which already matches the current Jewish day.
  return target;
}

/**
 * Extracts Hebrew calendar details for a specific Gregorian date
 */
export function getHebrewCalendarForDate(
  date: Date,
  locationName: string = ''
): HebrewCalendarDetails {
  const parts = new Intl.DateTimeFormat('en-u-ca-hebrew', {
    timeZone: 'Asia/Jerusalem',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).formatToParts(date);

  const day = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
  const rawMonth = parts.find((p) => p.type === 'month')?.value || 'Tishri';
  const year = parseInt(parts.find((p) => p.type === 'year')?.value || '5786', 10);

  const month = normalizeHebrewMonth(rawMonth);
  const monthHe = getHebrewMonthHebrew(month);
  const isLeapYear = isHebrewLeapYear(year);
  const dayOfWeek = date.getDay();

  // Hebrew formatted date string using he-u-ca-hebrew
  let hebrewDateStr = '';
  try {
    const heParts = new Intl.DateTimeFormat('he-u-ca-hebrew', {
      timeZone: 'Asia/Jerusalem',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
    hebrewDateStr = heParts;
  } catch {
    hebrewDateStr = `${day} ב${monthHe} ${year}`;
  }

  const isJerusalem =
    locationName.includes('ירושלים') ||
    locationName.toLowerCase().includes('jerusalem');

  return {
    day,
    month,
    monthHe,
    year,
    isLeapYear,
    dayOfWeek,
    isJerusalem,
    hebrewDateStr
  };
}

const CHANUKAH_DAY_NAMES = [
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

/**
 * Computes Chanukah day (1 to 8) for a given Hebrew date (handles 29 vs 30 Kislev)
 */
export function getChanukahDayForHebrewDate(
  date: Date,
  month: HebrewMonthName,
  hDay: number
): number | null {
  if (month === 'Kislev' && hDay >= 25 && hDay <= 30) {
    return hDay - 24;
  }
  if (month === 'Tevet') {
    if (hDay < 1 || hDay > 3) return null;
    try {
      const checkDate = new Date(date);
      checkDate.setDate(checkDate.getDate() - hDay); // last day of Kislev
      const p = new Intl.DateTimeFormat('en-u-ca-hebrew', {
        timeZone: 'Asia/Jerusalem',
        day: 'numeric'
      }).format(checkDate);
      if (p === '29') {
        return 5 + hDay;
      }
      return hDay <= 2 ? 6 + hDay : null;
    } catch {
      return hDay <= 2 ? 6 + hDay : null;
    }
  }
  return null;
}

/**
 * Checks whether a given Tevet date is the 8th day of Chanukah (handles 29 vs 30 Kislev)
 */
function isTevetChanukah(date: Date, hDay: number): boolean {
  return getChanukahDayForHebrewDate(date, 'Tevet', hDay) !== null;
}

/**
 * Calculates the complete, deterministic Halachic prayer state.
 */
export function calculateHalachicState(
  date: Date = new Date(),
  prayer: 'mincha' | 'arvit' = 'mincha',
  zmanim?: ZmanimTimes | null,
  locationName: string = 'נתניה'
): HalachicState {
  const targetDate = getPrayerTargetDate(date, prayer, zmanim);
  const calendar = getHebrewCalendarForDate(targetDate, locationName);
  const isNight = isCurrentlyNight(date, zmanim);

  const { day, month, dayOfWeek, isJerusalem } = calendar;

  // ==========================================
  // 1. ברכת השנים (ברך עלינו / ברכנו)
  // "ברך עלינו": מליל ז' בחשוון (ערבית) ועד תפילת מנחה של ערב פסח (י"ד בניסן) כולל.
  // "ברכנו": מליל א' דפסח (ערבית של ט"ו בניסן) ועד תפילת מנחה של ששת ימי חשוון (ו' בחשוון) כולל.
  // ==========================================
  let birkatHaShanim: 'barech_aleinu' | 'barechenu' = 'barechenu';
  let birkatHaShanimLabel = 'בָּרְכֵנוּ (קיץ)';
  let birkatHaShanimRule = 'מליל ט״ו בניסן ועד מנחה של ו׳ בחשוון: ברכנו';

  if (month === 'Heshvan') {
    if (day > 6) {
      birkatHaShanim = 'barech_aleinu';
    } else {
      birkatHaShanim = 'barechenu';
    }
  } else if (
    month === 'Kislev' ||
    month === 'Tevet' ||
    month === 'Shevat' ||
    month === 'Adar' ||
    month === 'Adar I' ||
    month === 'Adar II'
  ) {
    birkatHaShanim = 'barech_aleinu';
  } else if (month === 'Nisan') {
    if (day < 14) {
      birkatHaShanim = 'barech_aleinu';
    } else if (day === 14) {
      // 14 Nisan Mincha is the last prayer with Barech Aleinu!
      // Arvit of 15 Nisan (which enters on the evening of 14 Nisan) is already Leil HaSeder -> Barechenu!
      birkatHaShanim = prayer === 'mincha' ? 'barech_aleinu' : 'barechenu';
    } else {
      birkatHaShanim = 'barechenu';
    }
  } else {
    // Iyar, Sivan, Tamuz, Av, Elul, Tishri
    birkatHaShanim = 'barechenu';
  }

  if (birkatHaShanim === 'barech_aleinu') {
    birkatHaShanimLabel = 'בָּרֵךְ עָלֵינוּ (חורף - שאלת גשמים)';
    birkatHaShanimRule = 'מליל ז׳ בחשוון ועד מנחה של ערב פסח: ברך עלינו (ותן טל ומטר לברכה)';
  } else {
    birkatHaShanimLabel = 'בָּרְכֵנוּ (קיץ)';
    birkatHaShanimRule = 'מליל א׳ דפסח ועד מנחה של ו׳ בחשוון: ברכנו (ותן ברכה)';
  }

  // ==========================================
  // 2. יעלה ויבא (ברכת רצה)
  // ראש חודש: מליל ראש חודש (ל' או א') ועד מנחה של ראש חודש כולל.
  // פסח: מליל ט"ו בניסן ועד מנחה של כ"א בניסן כולל.
  // סוכות: מליל ט"ו בתשרי ועד מנחה של כ"ב בתשרי כולל.
  // ==========================================
  let yaalehActive = false;
  let yaalehOccasion: 'rosh_chodesh' | 'pesach' | 'sukkot' | null = null;
  let yaalehTitle = '';
  let yaalehToken = '';

  // Rosh Chodesh (day 30 of any month, or day 1 of any month except 1 Tishri which is Rosh Hashanah)
  if (day === 30 || (day === 1 && month !== 'Tishri')) {
    yaalehActive = true;
    yaalehOccasion = 'rosh_chodesh';
    yaalehTitle = 'יעלה ויבא - ראש חודש';
    yaalehToken = 'בְּיוֹם רֹאשׁ הַחֹדֶשׁ הַזֶּה';
  }
  // Pesach (15 to 21 Nisan)
  else if (month === 'Nisan' && day >= 15 && day <= 21) {
    yaalehActive = true;
    yaalehOccasion = 'pesach';
    yaalehTitle = 'יעלה ויבא - חג המצות (פסח)';
    yaalehToken = 'בְּיוֹם חַג הַמַּצּוֹת הַזֶּה. בְּיוֹם מִקְרָא קֹדֶשׁ הַזֶּה:';
  }
  // Sukkot & Shemini Atzeret (15 to 22 Tishri)
  else if (month === 'Tishri' && day >= 15 && day <= 22) {
    yaalehActive = true;
    yaalehOccasion = 'sukkot';
    if (day === 22) {
      yaalehTitle = 'יעלה ויבא - שמיני עצרת ושמחת תורה';
      yaalehToken = 'בְּיוֹם שְׁמִינִי חַג עֲצֶרֶת הַזֶּה';
    } else {
      yaalehTitle = 'יעלה ויבא - חג הסוכות';
      yaalehToken = 'בְּיוֹם חַג הַסֻּכּוֹת הַזֶּה. בְּיוֹם מִקְרָא קֹדֶשׁ הַזֶּה:';
    }
  }

  // ==========================================
  // 3. תוספות עשרת ימי תשובה
  // מליל א' דראש השנה (א' בתשרי) ועד תפילת מנחה של יום הכיפורים (י' בתשרי) כולל.
  // ==========================================
  const aseretYemeiTeshuva = month === 'Tishri' && day >= 1 && day <= 10;
  const kaddishLeelaLeela = aseretYemeiTeshuva;
  const kaddishOsehHaShalom = aseretYemeiTeshuva;

  // ==========================================
  // 4. על הניסים (ברכת הודאה)
  // חנוכה: מליל כ"ה בכסלו ועד מנחה של ב' או ג' בטבת כולל.
  // פורים: י"ד באדר (פרזים) או ט"ו באדר (ירושלים/שושן פורים). במעוברת: באדר ב' בלבד!
  // ==========================================
  let alHaNissimActive = false;
  let alHaNissimOccasion: 'chanukah' | 'purim' | 'shushan_purim' | null = null;
  let alHaNissimTitle = '';

  // Chanukah
  const chanukahDay = getChanukahDayForHebrewDate(targetDate, month, day);
  const isChanukah = chanukahDay !== null;
  if (isChanukah) {
    alHaNissimActive = true;
    alHaNissimOccasion = 'chanukah';
    alHaNissimTitle = 'על הנסים - חנוכה';
  }

  // Purim (In leap year, applies in Adar II only!)
  const isPurimMonth = calendar.isLeapYear ? month === 'Adar II' : month === 'Adar';
  if (isPurimMonth) {
    if (day === 14) {
      if (!isJerusalem) {
        alHaNissimActive = true;
        alHaNissimOccasion = 'purim';
        alHaNissimTitle = 'על הנסים - פורים';
      }
    } else if (day === 15) {
      if (isJerusalem) {
        alHaNissimActive = true;
        alHaNissimOccasion = 'shushan_purim';
        alHaNissimTitle = 'על הנסים - שושן פורים (ירושלים)';
      }
    }
  }

  // ==========================================
  // 5. תעניות וצומות (עננו, נחם)
  // צום גדליה: ג' בתשרי (אם שבת - נדחה ל-ד').
  // עשרה בטבת: י' בטבת.
  // תענית אסתר: י"ג באדר (אם שבת - מוקדם ליום ה', י"א באדר).
  // י"ז בתמוז: י"ז בתמוז (אם שבת - נדחה ל-י"ח בתמוז).
  // ט' באב: ט' באב (אם שבת - נדחה ל-י' באב).
  // "נחם": במנחה של תשעה באב בלבד!
  // ==========================================
  let isFast = false;
  let fastName = '';
  let sayNachem = false;

  // Tzom Gedalya
  if (month === 'Tishri') {
    if (day === 3 && dayOfWeek !== 6) {
      isFast = true;
      fastName = 'צום גדליה';
    } else if (day === 4 && dayOfWeek === 0) {
      isFast = true;
      fastName = 'צום גדליה (נדחה)';
    }
  }
  // Asara BeTevet
  else if (month === 'Tevet' && day === 10) {
    isFast = true;
    fastName = 'צום עשרה בטבת';
  }
  // Ta'anit Esther
  else if (isPurimMonth) {
    if (day === 13 && dayOfWeek !== 6) {
      isFast = true;
      fastName = 'תענית אסתר';
    } else if (day === 11 && dayOfWeek === 4) {
      // Postponed earlier to Thursday 11 Adar
      isFast = true;
      fastName = 'תענית אסתר (מוקדמת)';
    }
  }
  // 17 Tammuz
  else if (month === 'Tamuz') {
    if (day === 17 && dayOfWeek !== 6) {
      isFast = true;
      fastName = 'צום שבעה עשר בתמוז';
    } else if (day === 18 && dayOfWeek === 0) {
      isFast = true;
      fastName = 'צום שבעה עשר בתמוז (נדחה)';
    }
  }
  // 9 Av
  else if (month === 'Av') {
    if (day === 9 && dayOfWeek !== 6) {
      isFast = true;
      fastName = 'צום תשעה באב';
      if (prayer === 'mincha') sayNachem = true;
    } else if (day === 10 && dayOfWeek === 0) {
      isFast = true;
      fastName = 'צום תשעה באב (נדחה)';
      if (prayer === 'mincha') sayNachem = true;
    }
  }

  // Aneinu is said in Mincha of fast days (individual in Shomea Tefilla)
  const sayAneinu = isFast && prayer === 'mincha';

  // ==========================================
  // 6. תחנון, "יהי שם" ווידוי
  // מנהג עדות המזרח בארץ ישראל
  // ==========================================
  let sayTachanun = true;
  let omissionReason: string | null = null;

  if (prayer === 'arvit') {
    sayTachanun = false;
    omissionReason = 'אין אומרים תחנון בערבית';
  } else if (dayOfWeek === 6) {
    // Shabbat
    sayTachanun = false;
    omissionReason = 'שבת קודש';
  } else if (dayOfWeek === 5) {
    // Friday Mincha - ALWAYS omitted in Sephardic halacha!
    sayTachanun = false;
    omissionReason = 'ערב שבת';
  } else if (month === 'Nisan') {
    // All of Nisan
    sayTachanun = false;
    omissionReason = 'חודש ניסן';
  } else if (day === 30 || (day === 1 && month !== 'Tishri')) {
    // Rosh Chodesh
    sayTachanun = false;
    omissionReason = 'ראש חודש';
  } else if (day === 29 && month !== 'Elul') {
    // Erev Rosh Chodesh in Mincha
    sayTachanun = false;
    omissionReason = 'ערב ראש חודש';
  } else if (month === 'Kislev' && (day >= 25 || day === 24)) {
    // Chanukah & Erev Chanukah Mincha
    sayTachanun = false;
    omissionReason = day === 24 ? 'ערב חנוכה' : 'חנוכה';
  } else if (month === 'Tevet' && isTevetChanukah(targetDate, day)) {
    // Chanukah
    sayTachanun = false;
    omissionReason = 'חנוכה';
  } else if (month === 'Shevat' && (day === 14 || day === 15)) {
    // Tu BiShvat & Erev Tu BiShvat Mincha
    sayTachanun = false;
    omissionReason = day === 14 ? 'ערב ט״ו בשבט' : 'ט״ו בשבט';
  } else if (calendar.isLeapYear && month === 'Adar I' && (day === 13 || day === 14 || day === 15)) {
    // Purim Katan & Shushan Purim Katan
    sayTachanun = false;
    omissionReason = 'פורים קטן';
  } else if (isPurimMonth && (day === 14 || day === 15)) {
    // Purim & Shushan Purim
    sayTachanun = false;
    omissionReason = day === 14 ? 'פורים' : 'שושן פורים';
  } else if (isPurimMonth && day === 13 && !isFast) {
    // Erev Purim (when not Ta'anit Esther, e.g. when moved to 11 Adar)
    sayTachanun = false;
    omissionReason = 'ערב פורים';
  } else if (month === 'Iyar' && (day === 3 || day === 4 || day === 5 || day === 6)) {
    // Yom HaZikaron / Yom HaAtzmaut (Israel custom)
    sayTachanun = false;
    omissionReason = 'יום העצמאות';
  } else if (month === 'Iyar' && (day === 13 || day === 14)) {
    // Pesach Sheni
    sayTachanun = false;
    omissionReason = day === 13 ? 'ערב פסח שני' : 'פסח שני';
  } else if (month === 'Iyar' && (day === 17 || day === 18)) {
    // Lag BaOmer
    sayTachanun = false;
    omissionReason = day === 17 ? 'ערב ל״ג בעומר' : 'ל״ג בעומר';
  } else if (month === 'Iyar' && (day === 27 || day === 28)) {
    // Yom Yerushalayim
    sayTachanun = false;
    omissionReason = 'יום ירושלים';
  } else if (month === 'Sivan' && day >= 1 && day <= 12) {
    // 1 to 12 Sivan (Shavuot + Yemei Tashlumin)
    sayTachanun = false;
    omissionReason = 'ימי התשלומים שלאחר שבועות';
  } else if (month === 'Av' && day === 8) {
    // Erev Tisha B'Av Mincha
    sayTachanun = false;
    omissionReason = 'ערב תשעה באב';
  } else if (month === 'Av' && (day === 9 || (day === 10 && dayOfWeek === 0))) {
    // Tisha B'Av (called Moed)
    sayTachanun = false;
    omissionReason = 'תשעה באב';
  } else if (month === 'Av' && (day === 14 || day === 15)) {
    // Tu B'Av & Erev Tu B'Av Mincha
    sayTachanun = false;
    omissionReason = day === 14 ? 'ערב ט״ו באב' : 'ט״ו באב';
  } else if (month === 'Elul' && day === 29) {
    // Erev Rosh Hashana Mincha
    sayTachanun = false;
    omissionReason = 'ערב ראש השנה';
  } else if (month === 'Tishri' && (day === 1 || day === 2)) {
    // Rosh Hashana
    sayTachanun = false;
    omissionReason = 'ראש השנה';
  } else if (month === 'Tishri' && day === 9) {
    // Erev Yom Kippur Mincha
    sayTachanun = false;
    omissionReason = 'ערב יום הכיפורים';
  } else if (month === 'Tishri' && day >= 10 && day <= 30) {
    // From Yom Kippur through end of Tishri (Sukkot, Chol HaMoed, Simchat Torah, Isru Chag)
    sayTachanun = false;
    omissionReason = 'חודש תשרי (מיום הכיפורים ואילך)';
  }

  // Motzaei Shabbat window: מצאת הכוכבים במוצאי שבת ועד עלות השחר 90 ד' (מע') בבוקר יום ראשון
  const isMotzeiShabbat = isMotzaeiShabbatWindow(date, zmanim);

  // בדיקת היום והשעה בפועל לפי אזור הזמן של המיקום עבור חצות הלילה של מוצאי שבת
  const tz =
    zmanim?.timeZone ||
    (typeof zmanim?.latitude === 'number' && typeof zmanim?.longitude === 'number'
      ? getLocationTimeZone(zmanim.latitude, zmanim.longitude, zmanim.locationName)
      : 'Asia/Jerusalem');
  const jt = getDateTimePartsInZone(date, tz);
  const currentJsDay = jt.dayOfWeek;
  const currentMinutes = jt.hours * 60 + jt.minutes;

  const chatzotLaylaHours = parseTimeToHours(zmanim?.chatzotLayla);
  const chatzotLaylaMinutes =
    chatzotLaylaHours !== null ? Math.round(chatzotLaylaHours * 60) : 23 * 60 + 45;

  // מוצאי שבת לפני חצות הלילה:
  // - בשבת בערב (מצאת הכוכבים ועד חצות הלילה): אם חצות לפני 24:00 בודקים שטרם הגיע; אם חצות אחרי 24:00 (קיץ), כל הערב לפני 24:00 הוא לפני חצות.
  // - בראשון לפנות בוקר: אם חצות הלילה ההלכתי חל אחרי 24:00 (כגון 00:40 בקיץ) וטרם הגיע.
  const isMotzeiShabbatBeforeChatzot =
    isMotzeiShabbat &&
    ((currentJsDay === 6 &&
      (chatzotLaylaMinutes < 20 * 60 || currentMinutes < chatzotLaylaMinutes)) ||
      (currentJsDay === 0 &&
        chatzotLaylaMinutes < 4 * 60 &&
        currentMinutes < chatzotLaylaMinutes));

  // Bedtime Shema Vidui:
  // Said every regular weekday night (including Thursday night / Leil Shishi).
  // Omitted on Shabbat (Friday night & Shabbat day), on Motzaei Shabbat BEFORE Chatzot Layla,
  // and on Yom Tov, Rosh Chodesh, Nisan, etc.
  // Recited on Motzaei Shabbat ONLY AFTER Chatzot Layla (unless another omission applies).
  let sayBedtimeVidui = true;
  let bedtimeViduiOmissionReason: string | null = null;
  if (dayOfWeek === 6 || (currentJsDay === 6 && !isMotzeiShabbat)) {
    // Friday night (entering Shabbat) & Shabbat day
    sayBedtimeVidui = false;
    bedtimeViduiOmissionReason = 'שבת קודש';
  } else if (isMotzeiShabbatBeforeChatzot) {
    // Motzaei Shabbat before Chatzot Layla
    sayBedtimeVidui = false;
    bedtimeViduiOmissionReason = 'מוצאי שבת לפני חצות הלילה';
  } else if (
    omissionReason &&
    omissionReason !== 'ערב שבת' &&
    omissionReason !== 'אין אומרים תחנון בערבית'
  ) {
    sayBedtimeVidui = false;
    bedtimeViduiOmissionReason = omissionReason;
  }

  // Avinu Malkeinu in Mincha:
  // Said on weekdays during Aseret Yemei Teshuva (days 3 to 8 Tishri) and public fast days.
  // Not said on Friday Mincha, not on Shabbat, not on Erev Yom Kippur.
  let sayAvinuMalkeinu = false;
  if (prayer === 'mincha' && dayOfWeek !== 5 && dayOfWeek !== 6) {
    if (aseretYemeiTeshuva && day >= 3 && day <= 8) {
      sayAvinuMalkeinu = true;
    } else if (isFast && month !== 'Av') {
      sayAvinuMalkeinu = true;
    }
  }

  // Barkhi Nafshi in Arvit (Rosh Chodesh: day 30 or day 1 except 1 Tishri)
  const isRoshChodeshDay = day === 30 || (day === 1 && month !== 'Tishri');
  const barkhiNafshi = isRoshChodeshDay && prayer === 'arvit';

  // Ata Chonantanu (רק בתפילת ערבית במוצאי שבת בטווח המדויק)
  const ataChonantanu = prayer === 'arvit' && isMotzeiShabbat;

  // Friday or Erev Chag Mincha: Hashem Malach Ge'ut Lavesh instead of Lamnatzeach
  const isErevChag =
    (month === 'Elul' && day === 29) || // ערב ראש השנה
    (month === 'Tishri' && day === 9) || // ערב יום הכיפורים
    (month === 'Tishri' && day === 14) || // ערב סוכות
    (month === 'Tishri' && day === 21) || // הושענא רבה - ערב שמיני עצרת / שמחת תורה
    (month === 'Nisan' && day === 14) || // ערב פסח
    (month === 'Nisan' && day === 20) || // ערב שביעי של פסח
    (month === 'Sivan' && day === 5); // ערב שבועות
  const isFridayMincha = prayer === 'mincha' && (dayOfWeek === 5 || isErevChag);

  // Generate badges for UI according to user specifications:
  // מוריד הטל / משיב הרוח, ברכנו / ברך עלינו, יעלה ויבוא, חג (ושם החג),
  // צום (ושם הצום), חול המועד, עשרת ימי תשובה, מוצאי שבת, תחנון / יהי שם, על הניסים
  const badges: HalachicState['badges'] = [];

  // 1. מוריד הטל / משיב הרוח
  const isWinterGevurot =
    month === 'Heshvan' ||
    month === 'Kislev' ||
    month === 'Tevet' ||
    month === 'Shevat' ||
    month === 'Adar' ||
    month === 'Adar I' ||
    month === 'Adar II' ||
    (month === 'Tishri' && day >= 22) ||
    (month === 'Nisan' && day < 15);

  badges.push({
    id: 'gevurot',
    label: isWinterGevurot ? 'משיב הרוח' : 'מוריד הטל',
    type: 'blue',
    tooltip: isWinterGevurot ? 'משיב הרוח ומוריד הגשם' : 'מוריד הטל'
  });

  // 2. ברכנו / ברך עלינו
  badges.push({
    id: 'birkat-hashanim',
    label: birkatHaShanim === 'barech_aleinu' ? 'ברך עלינו' : 'ברכנו',
    type: 'emerald',
    tooltip: birkatHaShanimRule
  });

  // 3. יעלה ויבוא
  if (yaalehActive) {
    badges.push({
      id: 'yaaleh-veyavo',
      label: 'יעלה ויבוא',
      type: 'gold',
      tooltip: yaalehTitle
    });
  }

  // 4. חג (ושם החג)
  let chagName: string | null = null;
  if (month === 'Tishri') {
    if (day === 1 || day === 2) chagName = 'ראש השנה';
    else if (day === 10) chagName = 'יום הכיפורים';
    else if (day === 15) chagName = 'סוכות';
    else if (day === 22) chagName = 'שמחת תורה';
  } else if (month === 'Nisan') {
    if (day === 15) chagName = 'פסח';
    else if (day === 21) chagName = 'שביעי של פסח';
  } else if (month === 'Sivan') {
    if (day === 6) chagName = 'שבועות';
  }

  if (chagName) {
    badges.push({
      id: 'chag',
      label: `חג (${chagName})`,
      type: 'gold',
      tooltip: `חג ${chagName}`
    });
  }

  // 5. צום (ושם הצום)
  if (isFast) {
    const cleanFast = fastName
      .replace(/^צום\s+/, '')
      .replace(/\s*\(נדחה\)/, '')
      .replace(/\s*\(מוקדמת\)/, '');
    badges.push({
      id: 'fast-day',
      label: `צום (${cleanFast})`,
      type: 'rose',
      tooltip: fastName
    });
  }

  // 6. חול המועד
  const isCholHamoed =
    (month === 'Nisan' && day >= 16 && day <= 20) ||
    (month === 'Tishri' && day >= 16 && day <= 21);

  if (isCholHamoed) {
    badges.push({
      id: 'chol-hamoed',
      label: 'חול המועד',
      type: 'teal',
      tooltip: month === 'Nisan' ? 'חול המועד פסח' : 'חול המועד סוכות'
    });
  }

  // 7. עשרת ימי תשובה
  if (aseretYemeiTeshuva) {
    badges.push({
      id: 'aseret-yemei-teshuva',
      label: 'עשרת ימי תשובה',
      type: 'purple',
      tooltip: 'זכרנו לחיים, מי כמוך, המלך הקדוש, המלך המשפט'
    });
  }

  // 8. מוצאי שבת (מצאת הכוכבים במוצאי שבת ועד עלות השחר 90 ד' מעלות)
  if (prayer === 'arvit' && isMotzeiShabbat) {
    badges.push({
      id: 'motzei-shabbat',
      label: 'מוצאי שבת',
      type: 'indigo',
      tooltip: 'אתה חוננתנו בתפילת העמידה, שובה ויושב בסתר עליון, ואתה קדוש וברוך אלוהינו'
    });
  }

  // 8b. מנחה של ערב שבת / ערב חג
  if (isFridayMincha) {
    badges.push({
      id: 'friday-mincha',
      label: dayOfWeek === 5 ? 'ערב שבת' : 'ערב חג',
      type: 'indigo',
      tooltip:
        dayOfWeek === 5
          ? 'מנחה של ערב שבת - ה׳ מָלָךְ גֵּאוּת לָבֵשׁ במקום למנצח בנגינות'
          : 'מנחה של ערב חג - ה׳ מָלָךְ גֵּאוּת לָבֵשׁ במקום למנצח בנגינות'
    });
  }

  // 9. תחנון / יהי שם (בתפילת מנחה)
  if (prayer === 'mincha') {
    if (sayTachanun) {
      badges.push({
        id: 'tachanun',
        label: 'תחנון',
        type: 'amber',
        tooltip: 'אומרים וידוי ונפילת אפים'
      });
    } else {
      badges.push({
        id: 'yehi-shem',
        label: 'יהי שם',
        type: 'purple',
        tooltip: omissionReason ? `ללא תחנון (${omissionReason}) - אומרים יהי שם` : 'אומרים יהי שם'
      });
    }
  }

  // 10. על הניסים
  if (alHaNissimActive) {
    badges.push({
      id: 'al-hanissim',
      label: 'על הניסים',
      type: 'gold',
      tooltip: alHaNissimTitle
    });
  }

  // 11. ספירת העומר (מליל ט״ז בניסן ועד ה׳ בסיוון בתפילת ערבית)
  const omerDay = getOmerDayForHebrewDate(month, day);
  const isOmerActive = omerDay !== null && prayer === 'arvit';
  const omerDayText = omerDay ? OMER_DAYS_COUNT_TEXTS[omerDay - 1] : '';
  const omerHebrewDateStr = omerDay ? getOmerHebrewDate(omerDay) : '';

  if (isOmerActive && omerDay) {
    badges.push({
      id: 'sefirat-haomer',
      label: `ספירת העומר (יום ${omerDay})`,
      type: 'teal',
      tooltip: `${omerHebrewDateStr}: ${omerDayText}`
    });
  }

  return {
    calendar,
    prayer,
    isNight,
    birkatHaShanim,
    birkatHaShanimLabel,
    birkatHaShanimRule,
    yaalehVeyavo: {
      active: yaalehActive,
      occasion: yaalehOccasion,
      title: yaalehTitle,
      holidayToken: yaalehToken
    },
    aseretYemeiTeshuva,
    kaddishLeelaLeela,
    kaddishOsehHaShalom,
    alHaNissim: {
      active: alHaNissimActive,
      occasion: alHaNissimOccasion,
      title: alHaNissimTitle
    },
    fastDay: {
      isFast,
      fastName,
      sayAneinu,
      sayNachem
    },
    tachanun: {
      sayTachanun,
      omissionReason,
      sayAvinuMalkeinu,
      sayBedtimeVidui,
      bedtimeViduiOmissionReason
    },
    barkhiNafshi,
    isMotzeiShabbat,
    ataChonantanu,
    isFridayMincha,
    sefiratHaOmer: {
      isActive: isOmerActive,
      omerDay,
      dayText: omerDayText,
      hebrewDateStr: omerHebrewDateStr
    },
    chanukah: {
      isActive: isChanukah,
      day: chanukahDay,
      dayName: chanukahDay ? CHANUKAH_DAY_NAMES[chanukahDay] || '' : ''
    },
    badges
  };
}
