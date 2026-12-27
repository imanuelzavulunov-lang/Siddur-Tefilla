import { stripAllNikud } from './textCleaner';
export { stripAllNikud };

// שירות תאריכים עבריים ולועזיים

const HEBREW_DAYS = [
  'יום ראשון',
  'יום שני',
  'יום שלישי',
  'יום רביעי',
  'יום חמישי',
  'יום שישי',
  'יום שבת'
];

const GREGORIAN_MONTHS_HE = [
  'בינואר',
  'בפברואר',
  'במרץ',
  'באפריל',
  'במאי',
  'ביוני',
  'ביולי',
  'באוגוסט',
  'בספטמבר',
  'באוקטובר',
  'בנובמבר',
  'בדצמבר'
];

export interface FormattedDateInfo {
  dayName: string; // e.g. "יום שישי"
  hebrewDate: string; // e.g. "כ״ב באלול תשפ״ו"
  gregorianDate: string; // e.g. "4 בספטמבר 2026"
  hebrewDay?: number; // 1 to 30
  hebrewYear?: number; // e.g. 5787
  isRoshChodesh?: boolean; // true on day 1 or day 30 (א or ל)
}

export interface JerusalemTimeInfo {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hours: number; // 0-23
  minutes: number; // 0-59
  seconds: number; // 0-59
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  isoDate: string; // YYYY-MM-DD
}

/**
 * Returns current date and time components in Jerusalem timezone (Asia/Jerusalem).
 * Ensures accuracy in Israel regardless of server, container or browser timezone.
 */
export function getJerusalemTime(d: Date = new Date()): JerusalemTimeInfo {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jerusalem',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'short',
      hour12: false
    });
    const parts = formatter.formatToParts(d);
    const partMap: Record<string, string> = {};
    for (const p of parts) {
      partMap[p.type] = p.value;
    }
    const year = parseInt(partMap.year, 10) || d.getFullYear();
    const month = parseInt(partMap.month, 10) || (d.getMonth() + 1);
    const day = parseInt(partMap.day, 10) || d.getDate();
    let hours = parseInt(partMap.hour, 10);
    if (isNaN(hours)) hours = d.getHours();
    if (hours === 24) hours = 0;
    const minutes = parseInt(partMap.minute, 10) || d.getMinutes();
    const seconds = parseInt(partMap.second, 10) || d.getSeconds();
    const weekdayMap: Record<string, number> = {
      Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6
    };
    const dayOfWeek = weekdayMap[partMap.weekday] ?? d.getDay();
    const mm = month.toString().padStart(2, '0');
    const dd = day.toString().padStart(2, '0');
    return {
      year,
      month,
      day,
      hours,
      minutes,
      seconds,
      dayOfWeek,
      isoDate: `${year}-${mm}-${dd}`
    };
  } catch {
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const mm = month.toString().padStart(2, '0');
    const dd = day.toString().padStart(2, '0');
    return {
      year,
      month,
      day,
      hours: d.getHours(),
      minutes: d.getMinutes(),
      seconds: d.getSeconds(),
      dayOfWeek: d.getDay(),
      isoDate: `${year}-${mm}-${dd}`
    };
  }
}

/**
 * Returns numeric Hebrew day of month (1 to 30) using Intl Hebrew calendar
 */
export function getHebrewDayNumber(date: Date = new Date()): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-u-ca-hebrew', {
      timeZone: 'Asia/Jerusalem',
      day: 'numeric'
    }).format(date);
    const day = parseInt(formatted, 10);
    if (!isNaN(day) && day >= 1 && day <= 30) return day;
  } catch {}
  return 0;
}

/**
 * Returns numeric Hebrew year (e.g. 5787) using Intl Hebrew calendar
 */
export function getHebrewYearNumber(date: Date = new Date()): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-u-ca-hebrew', {
      timeZone: 'Asia/Jerusalem',
      year: 'numeric'
    }).format(date);
    const year = parseInt(formatted, 10);
    if (!isNaN(year) && year > 3000) return year;
  } catch {}
  return 5787;
}

/**
 * Parses a Hebrew gematria year token (e.g. "תשפ״ז" or "ה׳תשפ״ז") into its numeric year (e.g. 5787)
 */
export function parseHebrewYearToNumber(yearStr: string): number | null {
  const clean = yearStr.replace(/[^א-ת]/g, '');
  if (!clean) return null;
  const values: Record<string, number> = {
    א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9,
    י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50,
    ס: 60, ע: 70, פ: 80, ף: 80, צ: 90, ץ: 90,
    ק: 100, ר: 200, ש: 300, ת: 400
  };
  let startIndex = 0;
  if (clean.startsWith('הת')) {
    startIndex = 1;
  }
  let sum = 0;
  for (let i = startIndex; i < clean.length; i++) {
    const val = values[clean[i]];
    if (!val) return null;
    sum += val;
  }
  if (sum <= 0) return null;
  return sum < 1000 ? 5000 + sum : sum;
}

/**
 * Replaces the Hebrew year in a Hebrew date string with its numeric year (e.g. "ה׳ בכסלו תשפ״ז" -> "ה׳ בכסלו 5787")
 */
export function formatHebrewDateWithNumericYear(hebrewDate: string, hebrewYear?: number): string {
  const trimmed = (hebrewDate || '').trim();
  if (!trimmed) return trimmed;
  const tokens = trimmed.split(/\s+/);
  if (tokens.length === 0) return trimmed;
  const lastToken = tokens[tokens.length - 1];
  const resolvedYear =
    hebrewYear && hebrewYear > 3000
      ? hebrewYear
      : /^\d{4}$/.test(lastToken)
        ? parseInt(lastToken, 10)
        : parseHebrewYearToNumber(lastToken) ?? getHebrewYearNumber(new Date());

  if (tokens.length >= 2 && /^ה[׳']?$/.test(tokens[tokens.length - 2])) {
    return [...tokens.slice(0, -2), String(resolvedYear)].join(' ');
  }
  return [...tokens.slice(0, -1), String(resolvedYear)].join(' ');
}

/**
 * Checks if the given date is Rosh Chodesh (dates 1 or 30 of the Hebrew month: א or ל)
 */
export function isHebrewRoshChodesh(dateInfo?: FormattedDateInfo | null): boolean {
  if (!dateInfo) return false;
  if (typeof dateInfo.isRoshChodesh === 'boolean') {
    return dateInfo.isRoshChodesh;
  }
  const clean = (dateInfo.hebrewDate || '').trim();
  const isTishri = clean.includes('תשרי');
  if (dateInfo.hebrewDay === 30 || (dateInfo.hebrewDay === 1 && !isTishri)) {
    return true;
  }
  // Fallback: check first token of hebrewDate string (starts with א, ל, 1, or 30)
  const firstWord = clean.split(/\s+/)[0]?.replace(/[^א-ת0-9]/g, '');
  if (firstWord === 'ל' || firstWord === '30') return true;
  if ((firstWord === 'א' || firstWord === '1') && !isTishri) return true;
  return false;
}

// Convert numbers to Hebrew numerals
export function toHebrewNumeral(num: number): string {
  const letters: [number, string][] = [
    [400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'],
    [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'],
    [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'],
    [10, 'י'], [9, 'ט'], [8, 'ח'], [7, 'ז'],
    [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'],
    [2, 'ב'], [1, 'א']
  ];

  if (num === 15) return 'ט״ו';
  if (num === 16) return 'ט״ז';

  let remaining = num;
  let result = '';

  for (const [val, letter] of letters) {
    while (remaining >= val) {
      result += letter;
      remaining -= val;
    }
  }

  // Format with Gershayim or Geresh
  if (result.length === 1) {
    return `${result}׳`;
  }
  if (result.length > 1) {
    return `${result.slice(0, -1)}״${result.slice(-1)}`;
  }
  return result;
}

export function formatGregorianDateHe(date: Date = new Date()): string {
  const jt = getJerusalemTime(date);
  const month = GREGORIAN_MONTHS_HE[jt.month - 1];
  return `${jt.day} ${month} ${jt.year}`;
}

export function getHebrewDayName(date: Date = new Date()): string {
  const jt = getJerusalemTime(date);
  return HEBREW_DAYS[jt.dayOfWeek];
}

/**
 * Fetch Hebrew Date from Hebcal API or fallback to Intl.DateTimeFormat
 * In Halacha, the Jewish day starts at Tzeit HaKochavim (evening).
 * If isAfterTzeit is true (between Tzeit and 00:00 midnight), calculate Hebrew date for the next Jewish day.
 * The Gregorian date and secular day name (dayName) change strictly after 00:00:00 midnight.
 */
export async function getHebrewDateInfo(
  date: Date = new Date(),
  isAfterTzeit: boolean = false
): Promise<FormattedDateInfo> {
  const jtNow = getJerusalemTime(date);
  const hebrewTargetDate = new Date(date);
  if (isAfterTzeit) {
    // Increment to the next day for the Hebrew calendar only (at Tzeit HaKochavim)
    hebrewTargetDate.setDate(hebrewTargetDate.getDate() + 1);
  }
  const jtTarget = getJerusalemTime(hebrewTargetDate);

  // The secular day of the week and Gregorian date change strictly after 12:00 midnight (00:00:00)
  const dayName = HEBREW_DAYS[jtNow.dayOfWeek];
  const gregorianDate = `${jtNow.day} ${GREGORIAN_MONTHS_HE[jtNow.month - 1]} ${jtNow.year}`;

  // Calculate hebrew day & year directly using Intl as standard
  const intlDay = getHebrewDayNumber(hebrewTargetDate);
  const intlYear = getHebrewYearNumber(hebrewTargetDate);

  const gy = jtTarget.year;
  const gm = jtTarget.month;
  const gd = jtTarget.day;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(
      `https://www.hebcal.com/converter?cfg=json&gy=${gy}&gm=${gm}&gd=${gd}&g2h=1`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data.hebrew) {
        const hd = typeof data.hd === 'number' ? data.hd : intlDay;
        const hy = typeof data.hy === 'number' ? data.hy : intlYear;
        const isRoshChodesh = hd === 30 || (hd === 1 && !data.hebrew?.includes('תשרי'));
        return {
          dayName,
          hebrewDate: stripAllNikud(data.hebrew),
          gregorianDate,
          hebrewDay: hd,
          hebrewYear: hy,
          isRoshChodesh
        };
      }
    }
  } catch {
    // API network fail or timeout - fallback to Intl
  }

  // Robust Native Intl fallback
  try {
    const formatter = new Intl.DateTimeFormat('he-u-ca-hebrew', {
      timeZone: 'Asia/Jerusalem',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const parts = formatter.format(hebrewTargetDate);
    const isRoshChodesh = intlDay === 30 || (intlDay === 1 && !parts.includes('תשרי'));
    return {
      dayName,
      hebrewDate: stripAllNikud(parts),
      gregorianDate,
      hebrewDay: intlDay,
      hebrewYear: intlYear,
      isRoshChodesh
    };
  } catch {
    const isRoshChodesh = intlDay === 30 || (intlDay === 1 && !hebrewTargetDate.toLocaleString('en-u-ca-hebrew').includes('Tishri'));
    return {
      dayName,
      hebrewDate: isAfterTzeit ? "ו' באלול תשפ\"ו" : "ה' באלול תשפ\"ו",
      gregorianDate,
      hebrewDay: intlDay,
      hebrewYear: intlYear,
      isRoshChodesh
    };
  }
}
