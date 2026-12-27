import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PrayerData } from '../data/prayers';
import { cleanSiddurText, stripAllNikud } from '../utils/textCleaner';
import { HeaderBadge } from './TopHeader';
import { AppTheme } from '../types/theme';

export type TextSize = 'small' | 'medium' | 'large';
export type SiddurFont = 'frank-ruhl' | 'noto-serif' | 'assistant';
export type LineSpacing = 'tight' | 'normal' | 'relaxed';

interface PrayerReaderProps {
  prayer: PrayerData;
  textSize: TextSize;
  selectedFont: SiddurFont;
  lineSpacing: LineSpacing;
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  isSmartMode?: boolean;
  badges?: HeaderBadge[];
  isNightTimeMincha?: boolean;
  onOpenDisplaySettings?: () => void;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Generates a normalized anchor string for any prayer paragraph.
 * Strips nikud, punctuation, and parentheses to produce a stable key (up to 4 words).
 */
export function getParagraphAnchor(text: string): string {
  const withoutNikud = text
    .replace(/[\u0591-\u05BD\u05BF-\u05C2\u05C4-\u05C7]/g, '')
    .replace(/[()[\]{}־.,:;״"'/\\!?-]/g, ' ')
    .trim();
  const words = withoutNikud.split(/\s+/).filter(Boolean).slice(0, 4);
  return words.join('-');
}

/**
 * Extracts a semantic liturgical topic/blessing key from prayer text.
 * Used for reliable scroll preservation across Smart Mode toggles (where paragraphs may merge or shift).
 */
export function getParagraphTopic(text: string): string {
  const clean = text
    .replace(/[\u0591-\u05BD\u05BF-\u05C2\u05C4-\u05C7]/g, '')
    .replace(/[()[\]{}־.,:;״"'/\\!?-]/g, ' ');

  if (/מודים/i.test(clean) || /הודאות/i.test(clean) || /הטוב כי לא כלו/i.test(clean) || /ועל כלם/i.test(clean) || /ועל כולם/i.test(clean) || /ועל הנסים/i.test(clean) || /ועל הניסים/i.test(clean) || /על הנסים/i.test(clean) || /על הניסים/i.test(clean)) {
    return 'modim';
  }
  if (/שים שלום/i.test(clean) || /שלום רב/i.test(clean)) {
    return 'shalom';
  }
  if (/אלהי נצור/i.test(clean) || /יהיו לרצון/i.test(clean) || /עושה שלום/i.test(clean)) {
    return 'elohai_netzor';
  }
  if (/רצה יהוה/i.test(clean) || /יעלה ויב[וא]/i.test(clean) || /המחזיר שכינתו/i.test(clean)) {
    return 'retzei';
  }
  if (/שמע קולנו/i.test(clean) || /שומע תפלה/i.test(clean) || /שומע תפילה/i.test(clean)) {
    return 'shema_kolenu';
  }
  if (/את צמח דוד/i.test(clean)) {
    return 'tzemach_david';
  }
  if (/תשכון בתוך ירושלים/i.test(clean) || /בונה ירושלים/i.test(clean)) {
    return 'yerushalayim';
  }
  if (/על הצדיקים/i.test(clean)) {
    return 'tzaddikim';
  }
  if (/למינים/i.test(clean) || /ולמלשינים/i.test(clean)) {
    return 'minim';
  }
  if (/השיבה שופטינו/i.test(clean)) {
    return 'mishpat';
  }
  if (/תקע בשופר/i.test(clean)) {
    return 'shofar';
  }
  if (/ברכנו/i.test(clean) || /ברך עלינו/i.test(clean) || /רוה פני תבל/i.test(clean)) {
    return 'birkat_hashanim';
  }
  if (/רפאנו/i.test(clean)) {
    return 'refaenu';
  }
  if (/ראה נא/i.test(clean) || /גואל ישראל/i.test(clean) || /עננו/i.test(clean)) {
    return 'geula';
  }
  if (/סלח לנו/i.test(clean)) {
    return 'selicha';
  }
  if (/השיבנו/i.test(clean)) {
    return 'teshuva';
  }
  if (/אתה חונן/i.test(clean)) {
    return 'daat';
  }
  if (/אתה קדוש/i.test(clean) || /האל הקדוש/i.test(clean) || /המלך הקדוש/i.test(clean)) {
    return 'kedushat_hashem';
  }
  if (/קדוש קדוש קדוש/i.test(clean) || /נקדישך/i.test(clean) || /כתר יתנו/i.test(clean)) {
    return 'kedusha';
  }
  if (/אתה גבור/i.test(clean) || /מחיה המתים/i.test(clean) || /משיב הרוח/i.test(clean)) {
    return 'gevurot';
  }
  if (/אדני שפתי/i.test(clean) || /מגן אברהם/i.test(clean) || /זכרנו לחיים/i.test(clean)) {
    return 'avot';
  }
  if (/אשרי יושבי/i.test(clean) || /יהי חסדך/i.test(clean)) {
    return 'ashrei';
  }
  if (/יתגדל ויתקדש/i.test(clean)) {
    return 'kaddish';
  }
  if (/ויעבר יהוה/i.test(clean) || /אל מלך/i.test(clean) || /חטאנו צורנו/i.test(clean) || /נפילת אפים/i.test(clean) || /רחום וחנון/i.test(clean)) {
    return 'tachanun';
  }
  if (/עלינו לשבח/i.test(clean) || /על כן נקוה/i.test(clean)) {
    return 'aleinu';
  }
  if (/ספירת העומר/i.test(clean) || /העומר/i.test(clean) || /ספירה/i.test(clean)) {
    return 'sefirat_haomer';
  }
  if (/הדלקת נר/i.test(clean) || /הנרות הללו/i.test(clean) || /מעוז צור/i.test(clean) || /חנוכת הבית/i.test(clean)) {
    return 'chanukah_candles';
  }
  return '';
}

/**
 * Clean Siddur paragraph rendering:
 * 1. Bold designated opening words:
 *    - "אַשְׁרֵי יוֹשְׁבֵי" (both words)
 *    - "בָּרְכִי נַפְשִׁי" (both words)
 *    - "וְעַל כֻּלָּם" (both words)
 *    - "תִּכּוֹן"
 *    - "אָנָּא"
 *    - "לְדָוִד"
 *    - "לַמְנַצֵּחַ"
 *    - All blessing paragraphs in Shemoneh Esreh (Amida)
 * 2. Renders parenthesized text and instructions in smaller font size and muted styling
 */
const FormattedParagraph: React.FC<{
  text: string;
  isDarkMode?: boolean;
  currentTheme?: AppTheme;
  isSmartMode?: boolean;
  sectionId?: string;
}> = React.memo(({ text, isDarkMode = false, currentTheme = isDarkMode ? 'dark' : 'classic', isSmartMode = false, sectionId }) => {
  const clean = cleanSiddurText(text);

  // Special Highlight: Sefirat HaOmer count formula (הַיּוֹם... לָעֹמֶר:)
  const isOmerCount = clean.startsWith('הַיּוֹם') && clean.includes('לָעֹמֶר');
  if (isOmerCount) {
    return (
      <div
        className={`my-4 p-4 sm:p-5 rounded-2xl border-2 text-center transition-colors shadow-xs ${
          currentTheme === 'blue-white'
            ? 'bg-[#FFFFFF] border-[#1B4985] text-[#13264A] shadow-[0_4px_16px_rgba(22,58,112,0.08)]'
            : currentTheme === 'antique'
              ? 'bg-[#DFD1B8] border-[#6B241B] text-[#2C221E] shadow-[0_4px_16px_rgba(44,34,30,0.12)]'
              : currentTheme === 'pomegranate'
                ? 'bg-[#F2E3E3] border-[#8B0000] text-[#4A1521] shadow-[0_4px_16px_rgba(139,0,0,0.1)]'
                : isDarkMode
                  ? 'bg-[#1F2538] border-[#D4AF37] text-[#FAF8F5] shadow-[0_4px_20px_rgba(212,175,55,0.15)]'
                  : 'bg-[#FFFDF9] border-[#C5A059] text-[#1E2337] shadow-[0_4px_16px_rgba(197,160,89,0.12)]'
        }`}
      >
        <p className="text-[1.22em] sm:text-[1.35em] font-extrabold font-siddur leading-snug tracking-wide text-center">
          {clean}
        </p>
      </div>
    );
  }

  // Special Highlight: Sefirat HaOmer Kabbalistic intention (מידת היום)
  const isSefirahKabbalah = clean.startsWith('(סְפִירַת הַיּוֹם:');
  if (isSefirahKabbalah) {
    const inner = clean.replace(/^\(/, '').replace(/\)$/, '').trim();
    return (
      <div className="text-center my-2">
        <span
          className={`inline-block text-[0.85em] font-semibold px-3.5 py-1 rounded-full border shadow-2xs font-assistant ${
            currentTheme === 'blue-white'
              ? 'bg-[#EEF3FA] text-[#163A70] border-[#D5E0EE]'
              : currentTheme === 'antique'
                ? 'bg-[#DFD1B8] text-[#2C221E] border-[#CBB898]'
                : currentTheme === 'pomegranate'
                  ? 'bg-[#F2E3E3] text-[#4A1521] border-[#E2C9C9]'
                  : isDarkMode
                    ? 'bg-[#181D2D] text-[#E8C868] border-[#D4AF37]/40'
                    : 'bg-[#FAF6EE] text-[#8C6D37] border-[#DECBA3]'
          }`}
        >
          {inner}
        </span>
      </div>
    );
  }

  // Special layout: Ana Bekoach (rendered neatly line-by-line)
  const isAnaBekoach = clean.startsWith('אָנָּא בְּכֹחַ');
  if (isAnaBekoach) {
    const lines = clean.split('\n');
    return (
      <div
        className={`my-3 p-3.5 sm:p-4 rounded-xl border text-center space-y-1.5 transition-colors shadow-2xs ${
          currentTheme === 'blue-white'
            ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#13264A]'
            : currentTheme === 'antique'
              ? 'bg-[#DFD1B8]/70 border-[#CBB898] text-[#2C221E]'
              : currentTheme === 'pomegranate'
                ? 'bg-[#F2E3E3]/75 border-[#E2C9C9] text-[#4A1521]'
                : isDarkMode
                  ? 'bg-[#171A27]/80 border-stone-800 text-[#FAF8F5]'
                  : 'bg-[#F9F7F2] border-[#E5DEC9] text-[#2C3246]'
        }`}
      >
        {lines.map((l, idx) => (
          <p
            key={idx}
            className={`leading-relaxed ${
              l.includes('בלחש')
                ? `text-[0.85em] opacity-85 mt-1 font-semibold ${
                    isDarkMode ? 'text-[#D4AF37]' : 'text-[#9a7432]'
                  }`
                : 'text-[0.96em]'
            }`}
          >
            {l}
          </p>
        ))}
      </div>
    );
  }

  // If the whole paragraph is in parentheses or is a halachic note (e.g. seasonal instructions / additions / Chazarat HaShatz)
  const isParenthesizedNote =
    (clean.startsWith('(') && clean.endsWith(')')) ||
    (clean.startsWith('[') && clean.endsWith(']'));
  const isHalachicNote =
    isParenthesizedNote ||
    clean.includes('לאחר חצות הלילה יברך ברכת המפיל') ||
    clean.includes('אִשָּׁה מְבָרֶכֶת בְּלֹא שֵׁם וּמַלְכוּת') ||
    clean.includes('אשה מברכת בלא שם ומלכות') ||
    clean.includes('שעשני כרצונו') ||
    clean.includes('שֶׁעָשַׂנִי כִּרְצוֹנוֹ') ||
    clean.includes('מיכאל הכהן הגדול') ||
    clean.includes('מִיכָאֵל הַכֹּהֵן הַגָּדוֹל') ||
    clean.includes('טוב לומר שלוש פעמים') ||
    clean.includes('בַּחֲנֻכָּה וּבְפוּרִים אוֹמְרִים') ||
    clean.includes('הָרַחֲמָן, הוּא יְחַדֵּשׁ עָלֵינוּ') ||
    clean.includes('הָרַחֲמָן הוּא יְחַדֵּשׁ עָלֵינוּ') ||
    clean.includes('אוֹרֵחַ מְבָרֵךְ') ||
    clean.includes('לא אומרים וידוי') ||
    clean.includes('בשבת, במועדים ובחודש ניסן') ||
    clean.includes('אם המסובים שלושה');

  if (isHalachicNote) {
    const isChazaratHaShatzSpecial =
      clean.includes('נַקְדִּישָׁךְ') ||
      clean.includes('נקדישך') ||
      clean.includes('מוֹדִים דְּרַבָּנָן') ||
      clean.includes('מודים דרבנן');

    if (isChazaratHaShatzSpecial) {
      const inner = clean.replace(/^\(/, '').replace(/\)$/, '').trim();
      const colonIdx = inner.indexOf(':');
      let instruction = '';
      let prayerText = inner;
      if (colonIdx !== -1 && colonIdx < 45) {
        instruction = inner.slice(0, colonIdx + 1).trim();
        prayerText = inner.slice(colonIdx + 1).trim();
      }

      const words = prayerText.split(' ');
      const boldWord = words[0];
      const remainder = words.slice(1).join(' ');

      return (
        <div
          className={`my-3 p-3 sm:p-3.5 rounded-xl border-[1.5px] transition-colors shadow-2xs ${
            currentTheme === 'blue-white'
              ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#13264A]'
              : currentTheme === 'antique'
                ? 'bg-[#DFD1B8]/70 border-[#CBB898] text-[#2C221E]'
                : currentTheme === 'pomegranate'
                  ? 'bg-[#F2E3E3]/75 border-[#E2C9C9] text-[#4A1521]'
                  : isDarkMode
                    ? 'bg-[#181D2D]/90 border-[#D4AF37]/30 text-[#FAF8F5]/90'
                    : 'bg-[#FAF8F2] border-[#DCD3C1] text-[#2C3246]'
          }`}
        >
          {instruction && (
            <div
              className={`text-[0.85em] font-semibold mb-1.5 flex items-center gap-1.5 ${
                isDarkMode ? 'text-[#D4AF37]' : 'text-[#9a7432]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
              <span>{instruction}</span>
            </div>
          )}
          <p className="text-[0.88em] leading-relaxed tracking-normal">
            <span className="font-bold">{boldWord} </span>
            {remainder}
          </p>
        </div>
      );
    }

    const isHeaderNotice =
      clean.includes('אומרים:') &&
      (clean.length < 300 || clean.includes('הָרַחֲמָן') || clean.includes('הרחמן'));
    return (
      <p
        className={`transition-colors tracking-normal text-[0.88em] leading-relaxed my-1.5 ${
          isHeaderNotice
            ? isDarkMode
              ? 'text-[#D4AF37] font-semibold border-r-2 border-[#D4AF37] pr-2.5 py-0.5 my-1'
              : 'text-[#9a7432] font-semibold border-r-2 border-[#9a7432] pr-2.5 py-0.5 my-1'
            : isDarkMode
              ? 'text-[#D4AF37] opacity-90 font-normal'
              : 'text-[#9a7432] opacity-95 font-normal'
        }`}
      >
        {clean}
      </p>
    );
  }

  // Parse inline parentheses and separate parts
  const parts = clean.split(/(\([^)]+\))/g);

  // Determine how many leading words to bold (bold designated opening words)
  const isShemaOpening = clean.startsWith('שְׁמַע יִשְׂרָאֵל') || clean.startsWith('שמע ישראל');
  
  // Check if this paragraph is "ובתורתך" (in Aleinu Leshabeach) to match Modim DeRabbanan font size
  const isUvetoratecha =
    clean.startsWith('וּבְתוֹרָתְךָ') ||
    clean.startsWith('ובתורתך') ||
    clean.includes('וּבְתוֹרָתְךָ יְהֹוָה אֱלֹהֵינוּ כָּתוּב לֵּאמֹר') ||
    clean.includes('ובתורתך יהוה אלהינו כתוב לאמר');

  // Check if this paragraph is "רחום וחנון" in Tachanun
  const isRachumVechanun =
    clean.startsWith('רַחוּם וְחַנּוּן') ||
    clean.startsWith('רחום וחנון');

  // Check if this paragraph is "יהי חסדך" before Ashrei
  const isYehiChasdecha =
    clean.startsWith('יְהִי חַסְדְּךָ') ||
    clean.startsWith('יהי חסדך');

  // Check if this paragraph is "בלחש: ברוך שם כבוד מלכותו" in Ana Bekoach (Bedtime Shema)
  const isAnaBekoachBaruchShem =
    (sectionId === 'ana-bekoach-al-hamita' && (clean.includes('כבוד מלכותו') || clean.includes('כְּבוֹד מַלְכוּתוֹ'))) ||
    clean.includes('בלחש: בָּרוּךְ, שֵׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד') ||
    clean.includes('בלחש: בָּרוּךְ, שֵׁם כְּבוֹד מַלְכוּתוֹ, לְעוֹלָם וָעֶד') ||
    clean.includes('בלחש: ברוך, שם כבוד מלכותו') ||
    clean.includes('בלחש: ברוך שם כבוד מלכותו');

  // Check if this paragraph is "אשרי יושבי"
  const isAshreiOpening =
    clean.startsWith('אַשְׁרֵי יוֹשְׁבֵי') ||
    clean.startsWith('אשרי יושבי');

  // Check if this paragraph is "יהי שם" in Tachanun (follows instruction note)
  const isYehiShem =
    (clean.startsWith('יְהִי שֵׁם') || clean.startsWith('יהי שם')) &&
    sectionId !== 'yehi-shem-arvit';

  const isYehiShemArvit = sectionId === 'yehi-shem-arvit';

  // Check if this paragraph is "אנא יהוה" in Tachanun (follows instruction note)
  const isAnnaHashem =
    clean.startsWith('אָנָּא יְהֹוָה') ||
    clean.startsWith('אנא יהוה') ||
    clean.startsWith('אָנָּא יְהוָה') ||
    clean.startsWith('אנא ה');

  // Check if this paragraph is "אשמנו" or "אל ארך אפים" in Tachanun
  const isAshamnu =
    clean.startsWith('אָשַׁמְנוּ') ||
    clean.startsWith('אשמנו');

  const isElErechApayim =
    clean.startsWith('אֵל אֶרֶךְ אַפַּיִם') ||
    clean.startsWith('אל ארך אפים');

  const isTachanunTightMargin = isSmartMode
    ? isAshamnu
    : (isYehiShem || isAnnaHashem || isAshamnu);

  const isAnnaHashemSpaced = isSmartMode && isAnnaHashem;

  let wordsToBoldCount = 1;
  if (isYehiChasdecha) {
    wordsToBoldCount = 0; // The introductory verse before Ashrei is plain text in identical font
  } else if (
    isAshreiOpening ||
    clean.startsWith('יְהִי שֵׁם') ||
    clean.startsWith('יהי שם') ||
    clean.startsWith('בָּרְכִי נַפְשִׁי') ||
    clean.startsWith('ברכי נפשי') ||
    clean.startsWith('וְעַל כֻּלָּם') ||
    clean.startsWith('וְעַל כֻּלָּם') ||
    clean.startsWith('ועל כולם') ||
    clean.startsWith('וְעַל כָּל') ||
    clean.startsWith('ועל כל') ||
    clean.startsWith('וְעַל הַנִּסִּים') ||
    clean.startsWith('ועל הניסים') ||
    clean.startsWith('ועל הנסים') ||
    clean.startsWith('וְאַתָּה קָדוֹשׁ') ||
    clean.startsWith('ואתה קדוש') ||
    clean.startsWith('אָבִינוּ מַלְכֵּנוּ') ||
    clean.startsWith('אבינו מלכנו') ||
    clean.startsWith('לְשֵׁם יִחוּד') ||
    clean.startsWith('לשם יחוד') ||
    clean.startsWith('שִׁיר הַמַּעֲלוֹת') ||
    clean.startsWith('שיר המעלות') ||
    clean.startsWith('הַנֵּרוֹת הַלָּלוּ') ||
    clean.startsWith('הנרות הללו') ||
    clean.startsWith('וִיהִי נֹעַם') ||
    clean.startsWith('ויהי נעם') ||
    clean.startsWith('מָעוֹז צוּר') ||
    clean.startsWith('מעוז צור')
  ) {
    wordsToBoldCount = 2; // Bold opening title words
  }

  let hasBoldedLeading = false;

  return (
    <p
      className={`whitespace-pre-line transition-colors tracking-normal ${
        isUvetoratecha ? 'text-[0.82em] leading-relaxed opacity-95' : ''
      } ${isRachumVechanun || isYehiChasdecha ? 'text-[0.8em]' : ''} ${
        isAnaBekoachBaruchShem ? 'text-[0.84em]' : ''
      } ${
        isAshreiOpening ? '-mt-3' : ''
      } ${isTachanunTightMargin ? '-mt-[15px]' : ''} ${
        isYehiShemArvit || isElErechApayim ? 'mt-0' : ''
      } ${
        isAnnaHashemSpaced ? 'mt-4 sm:mt-5 pt-1' : ''
      }`}
      style={{
        ...(isAshreiOpening ? { marginTop: '-12px' } : {}),
        ...(isTachanunTightMargin ? { marginTop: '-15px' } : {}),
        ...(isYehiShemArvit || isElErechApayim ? { marginTop: '0px' } : {}),
        ...(isAnnaHashemSpaced ? { marginTop: '18px' } : {}),
      }}
    >
      {parts.map((part, i) => {
        if (part.startsWith('(') && part.endsWith(')')) {
          // In regular mode, additions of Aseret Yemei Teshuva look like regular notes as requested.
          const isAddition =
            isSmartMode &&
            (part.includes('תוספת') ||
              part.includes('בעשרת ימי תשובה') ||
              part.includes('עשי״ת'));

          if (isAddition) {
            return (
              <span
                key={i}
                className={`inline-block my-1 px-2.5 py-1 rounded-lg border text-[0.92em] font-medium transition-colors ${
                  currentTheme === 'blue-white'
                    ? 'bg-[#EEF3FA] border-[#D5E0EE] text-[#13264A]'
                    : currentTheme === 'antique'
                      ? 'bg-[#DFD1B8] border-[#CBB898] text-[#2C221E]'
                      : currentTheme === 'pomegranate'
                        ? 'bg-[#F2E3E3] border-[#E2C9C9] text-[#4A1521]'
                        : isDarkMode
                          ? 'bg-[#1D2235] border-[#D4AF37]/40 text-[#FAF8F5]'
                          : 'bg-[#FBF8F1] border-[#DECBA3] text-[#1E2337]'
                }`}
              >
                {part}
              </span>
            );
          }

          const isBirkatHaShanimTag =
            isSmartMode &&
            (part.includes('בָּרֵךְ עָלֵינוּ') ||
              part.includes('בָּרְכֵנוּ') ||
              part.includes('ברך עלינו') ||
              part.includes('ברכנו'));

          if (isBirkatHaShanimTag) {
            return (
              <span
                key={i}
                className={`inline-block my-1 px-2.5 py-1 rounded-lg border text-[0.92em] font-medium transition-colors ${
                  isDarkMode
                    ? 'bg-emerald-950/40 border-emerald-600/40 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}
              >
                {part}
              </span>
            );
          }

          const isVoiceCue =
            part.includes('בלחש') ||
            part.includes('בקול');

          if (isVoiceCue) {
            return (
              <span
                key={i}
                className="text-[0.78em] font-normal opacity-75 inline select-none"
              >
                {part}
              </span>
            );
          }

          return (
            <span
              key={i}
              className={`text-[0.88em] opacity-90 font-normal ${
                isDarkMode ? 'text-[#D4AF37]' : 'text-[#9a7432]'
              }`}
            >
              {part}
            </span>
          );
        }

        // Bold entire Shema verse ("שמע ישראל ה' אלהינו ה' אחד")
        if (isShemaOpening && i === 0) {
          return (
            <span
              key={i}
              className={`font-bold ${
                currentTheme === 'blue-white'
                  ? 'text-[#0E1E3C]'
                  : currentTheme === 'antique'
                    ? 'text-[#2C221E]'
                    : currentTheme === 'pomegranate'
                      ? 'text-[#4A1521]'
                      : isDarkMode
                        ? 'text-[#FAF8F5]'
                        : 'text-[#111625]'
              }`}
            >
              {part}
            </span>
          );
        }

        // Bold leading word(s) if applicable
        if (wordsToBoldCount > 0 && !hasBoldedLeading && part.trim().length > 0) {
          hasBoldedLeading = true;

          const words = part.trimStart().split(' ');
          if (wordsToBoldCount === 2 && words.length >= 2) {
            const boldWords = words.slice(0, 2).join(' ');
            const remainingWords = words.slice(2).join(' ');
            const leadingSpaces = part.match(/^\s*/)?.[0] || '';
            return (
              <span
                key={i}
              >
                {leadingSpaces}
                <strong
                  className={`font-extrabold ml-1 ${
                    currentTheme === 'blue-white'
                      ? 'text-[#0E1E3C]'
                      : currentTheme === 'antique'
                        ? 'text-[#2C221E]'
                        : currentTheme === 'pomegranate'
                          ? 'text-[#4A1521]'
                          : isDarkMode
                            ? 'text-[#D4AF37]'
                            : 'text-[#111625]'
                  }`}
                >
                  {boldWords}
                </strong>
                {remainingWords ? ' ' + remainingWords : ''}
              </span>
            );
          } else {
            const firstWord = words[0];
            const remainingWords = words.slice(1).join(' ');
            const leadingSpaces = part.match(/^\s*/)?.[0] || '';
            return (
              <span
                key={i}
                className={isRachumVechanun && i === 0 ? 'text-[20px]' : undefined}
              >
                {leadingSpaces}
                <strong
                  className={`font-extrabold ml-0.5 ${
                    currentTheme === 'blue-white'
                      ? 'text-[#0E1E3C]'
                      : currentTheme === 'antique'
                        ? 'text-[#2C221E]'
                        : currentTheme === 'pomegranate'
                          ? 'text-[#4A1521]'
                          : isDarkMode
                            ? 'text-[#D4AF37]'
                            : 'text-[#111625]'
                  }`}
                >
                  {firstWord}
                </strong>
                {remainingWords ? ' ' + remainingWords : ''}
              </span>
            );
          }
        }

        return (
          <span
            key={i}
          >
            {part}
          </span>
        );
      })}
    </p>
  );
});

export const PrayerReader: React.FC<PrayerReaderProps> = ({
  prayer,
  textSize,
  selectedFont,
  lineSpacing,
  isDarkMode = false,
  currentTheme = isDarkMode ? 'dark' : 'classic',
  isSmartMode = false,
  badges = [],
  isNightTimeMincha = false,
  scrollContainerRef
}) => {
  const [activeSectionId, setActiveSectionId] = React.useState<string | null>(null);
  // State for collapsible sections
  const [expandedSections, setExpandedSections] = React.useState<Record<string, boolean>>({});

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => {
      const isCurrentlyExpanded = prev[sectionId] ?? true;
      const next = !isCurrentlyExpanded;
      if (next) {
        setTimeout(() => {
          const container = scrollContainerRef?.current;
          if (container) {
            container.scrollBy({ top: 120, behavior: 'smooth' });
          } else {
            window.scrollBy({ top: 120, behavior: 'smooth' });
          }
        }, 100);
      }
      return {
        ...prev,
        [sectionId]: next
      };
    });
  };

  // Filter sections for quick jump pills (exclude hidden, empty titles, 'leshem-yichud', 'zimun', 'kaddish', and 'pitum-haketoret')
  const quickJumpSections = prayer.sections.filter((sec) => {
    if (sec.hideQuickJump) return false;
    if (sec.showQuickJump) return true;
    if (!sec.title.trim()) return false;
    const cleanTitle = sec.title.replace(/[\u0591-\u05C7]/g, '').trim();
    if (
      sec.id === 'leshem-yichud' ||
      sec.id === 'hakhana-leshem-yichud' ||
      cleanTitle.includes('לשם יחוד')
    ) {
      return false;
    }
    if (
      sec.id === 'zimmun' ||
      sec.id === 'zimun' ||
      cleanTitle.includes('זימון')
    ) {
      return false;
    }
    if (sec.id === 'pitum-haketoret' || cleanTitle.includes('פיטום הקטורת')) {
      return false;
    }
    if (sec.id.includes('kaddish') || cleanTitle.includes('קדיש')) {
      return false;
    }
    return true;
  });

  const quickJumpBarRef = React.useRef<HTMLDivElement>(null);
  const quickJumpPillRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const isProgrammaticScrollRef = React.useRef(false);
  const programmaticScrollTimerRef = React.useRef<number | null>(null);
  const clickedSectionLockRef = React.useRef<string | null>(null);

  // Reset active section, anchor, and shortcut bar position to the very start when opening any prayer
  React.useLayoutEffect(() => {
    if (programmaticScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticScrollTimerRef.current);
      programmaticScrollTimerRef.current = null;
    }
    isProgrammaticScrollRef.current = false;
    clickedSectionLockRef.current = null;
    setActiveSectionId(null);
    currentAnchorRef.current = null;
    if (quickJumpBarRef.current) {
      const bar = quickJumpBarRef.current;
      bar.scrollLeft = 0;
      const firstId = quickJumpSections[0]?.id;
      const firstBtn = firstId ? quickJumpPillRefs.current[firstId] : null;
      if (firstBtn) {
        const padRight = parseFloat(window.getComputedStyle(bar).paddingRight) || 0;
        const delta =
          firstBtn.getBoundingClientRect().right - (bar.getBoundingClientRect().right - padRight);
        if (Math.abs(delta) > 1) {
          bar.scrollLeft += delta;
        }
      }
    }
  }, [prayer.id]);

  // Ref to track the current reading position anchor in the prayer
  const currentAnchorRef = React.useRef<{
    anchor: string;
    topicKey: string;
    sectionId: string;
    paragraphIndex: number;
    relativeProgress: number;
    offsetFromViewportTop: number;
  } | null>(null);

  const prevSmartModeRef = React.useRef(isSmartMode);
  const prevTypographyRef = React.useRef({
    textSize,
    selectedFont,
    lineSpacing
  });
  const isRestoringScrollRef = React.useRef(false);
  const restoreRafRef = React.useRef<number | null>(null);
  const restoreDoneTimerRef = React.useRef<number | null>(null);
  const sectionsContainerRef = React.useRef<HTMLDivElement>(null);
  const fontScaleRafRef = React.useRef<number | null>(null);
  const fontScaleRaf2Ref = React.useRef<number | null>(null);
  const fontScaleTimerRef = React.useRef<number | null>(null);
  const fontScaleAnimRef = React.useRef<Animation | null>(null);
  const fontScaleEndHandlerRef = React.useRef<((e: TransitionEvent) => void) | null>(null);

  React.useEffect(() => {
    return () => {
      if (fontScaleAnimRef.current) {
        try {
          fontScaleAnimRef.current.cancel();
        } catch {
          // Safe ignore
        }
        fontScaleAnimRef.current = null;
      }
      if (fontScaleRafRef.current !== null) {
        cancelAnimationFrame(fontScaleRafRef.current);
      }
      if (fontScaleRaf2Ref.current !== null) {
        cancelAnimationFrame(fontScaleRaf2Ref.current);
      }
      if (fontScaleTimerRef.current !== null) {
        window.clearTimeout(fontScaleTimerRef.current);
      }
      if (restoreRafRef.current !== null) {
        cancelAnimationFrame(restoreRafRef.current);
      }
      if (restoreDoneTimerRef.current !== null) {
        window.clearTimeout(restoreDoneTimerRef.current);
      }
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
      if (fontScaleEndHandlerRef.current && sectionsContainerRef.current) {
        sectionsContainerRef.current.removeEventListener('transitionend', fontScaleEndHandlerRef.current);
      }
    };
  }, []);

  // Helper to find which paragraph element is currently closest to the reading line
  const getVisibleAnchor = React.useCallback(() => {
    const elements = document.querySelectorAll<HTMLElement>('[data-prayer-anchor]');
    if (!elements || elements.length === 0) return null;

    const containerTop = scrollContainerRef?.current?.getBoundingClientRect().top ?? 0;
    const readingLine = containerTop + 68;
    let bestEl: HTMLElement | null = null;
    let minDistance = Infinity;

    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const rect = el.getBoundingClientRect();

      // If the paragraph directly contains the reading line, it's the exact one being read!
      if (rect.top <= readingLine && rect.bottom >= readingLine) {
        bestEl = el;
        break;
      }

      // Otherwise find element closest to reading line that is visible in viewport
      if (rect.bottom >= containerTop && rect.top <= window.innerHeight * 0.75) {
        const dist = Math.abs(rect.top - readingLine);
        if (dist < minDistance) {
          minDistance = dist;
          bestEl = el;
        }
      }
    }

    if (!bestEl) {
      for (let i = 0; i < elements.length; i++) {
        const el = elements[i];
        const rect = el.getBoundingClientRect();
        if (rect.top >= containerTop && rect.top < window.innerHeight) {
          bestEl = el;
          break;
        }
      }
    }

    if (bestEl) {
      const idx = Number(bestEl.getAttribute('data-paragraph-index') || 0);
      const total = Number(bestEl.getAttribute('data-total-paragraphs') || 1);
      return {
        anchor: bestEl.getAttribute('data-prayer-anchor') || '',
        topicKey: bestEl.getAttribute('data-topic-key') || '',
        sectionId: bestEl.getAttribute('data-section-id') || '',
        paragraphIndex: idx,
        relativeProgress: total > 1 ? idx / (total - 1) : 0,
        offsetFromViewportTop: bestEl.getBoundingClientRect().top
      };
    }
    return null;
  }, [scrollContainerRef]);

  // Prevent browser's automatic scroll restoration from causing jumps on DOM updates
  React.useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  // Single-layout scroll lock + smooth 240ms GPU transform:scale transition from right reading anchor
  React.useLayoutEffect(() => {
    const prevTextSize = prevTypographyRef.current.textSize;
    const smartModeChanged = prevSmartModeRef.current !== isSmartMode;
    const textSizeChanged = prevTextSize !== textSize;
    const otherTypographyChanged =
      prevTypographyRef.current.selectedFont !== selectedFont ||
      prevTypographyRef.current.lineSpacing !== lineSpacing;

    prevSmartModeRef.current = isSmartMode;
    prevTypographyRef.current = { textSize, selectedFont, lineSpacing };

    if (!smartModeChanged && !textSizeChanged && !otherTypographyChanged) {
      return;
    }

    if (fontScaleAnimRef.current) {
      try {
        fontScaleAnimRef.current.cancel();
      } catch {
        // Safe ignore
      }
      fontScaleAnimRef.current = null;
    }
    if (fontScaleRafRef.current !== null) {
      cancelAnimationFrame(fontScaleRafRef.current);
      fontScaleRafRef.current = null;
    }
    if (fontScaleRaf2Ref.current !== null) {
      cancelAnimationFrame(fontScaleRaf2Ref.current);
      fontScaleRaf2Ref.current = null;
    }
    if (fontScaleTimerRef.current !== null) {
      window.clearTimeout(fontScaleTimerRef.current);
      fontScaleTimerRef.current = null;
    }
    if (restoreRafRef.current !== null) {
      cancelAnimationFrame(restoreRafRef.current);
      restoreRafRef.current = null;
    }
    if (restoreDoneTimerRef.current !== null) {
      window.clearTimeout(restoreDoneTimerRef.current);
      restoreDoneTimerRef.current = null;
    }

    const sectionsEl = sectionsContainerRef.current;
    if (fontScaleEndHandlerRef.current && sectionsEl) {
      sectionsEl.removeEventListener('transitionend', fontScaleEndHandlerRef.current);
      fontScaleEndHandlerRef.current = null;
    }
    // Clear any in-flight inline transform before measuring DOM rects
    if (sectionsEl) {
      sectionsEl.style.transition = 'none';
      sectionsEl.style.transform = '';
      sectionsEl.style.transformOrigin = '';
      sectionsEl.style.opacity = '';
      sectionsEl.style.willChange = '';
    }

    const container = scrollContainerRef?.current;
    const currentScrollTop = container ? container.scrollTop : window.scrollY;
    const isAtTop = currentScrollTop <= 15;

    const escapeAttr = (val: string) =>
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(val)
        : val.replace(/["\\]/g, '\\$&');

    const pickClosestByProgress = (
      candidates: NodeListOf<HTMLElement>,
      targetProgress: number
    ): HTMLElement | null => {
      if (!candidates || candidates.length === 0) return null;
      if (candidates.length === 1) return candidates[0];
      let best = candidates[0];
      let bestDiff = Infinity;
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        const idx = Number(el.getAttribute('data-paragraph-index') || 0);
        const total = Number(el.getAttribute('data-total-paragraphs') || 1);
        const prog = total > 1 ? idx / (total - 1) : 0;
        const diff = Math.abs(prog - targetProgress);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = el;
        }
      }
      return best;
    };

    const findTargetAnchorElement = (
      anchorInfo: NonNullable<typeof currentAnchorRef.current>
    ): { el: HTMLElement | null; isExact: boolean } => {
      const secId = anchorInfo.sectionId ? escapeAttr(anchorInfo.sectionId) : '';
      const anchorAttr = anchorInfo.anchor ? escapeAttr(anchorInfo.anchor) : '';
      const topicAttr = anchorInfo.topicKey ? escapeAttr(anchorInfo.topicKey) : '';
      const hasSameSection = Boolean(anchorInfo.sectionId && document.getElementById(anchorInfo.sectionId));

      // 1. When typography changes (not Smart Mode), exact section + paragraph index is guaranteed identical
      if (!smartModeChanged && secId) {
        const exactIdxEl = document.querySelector<HTMLElement>(
          `[data-section-id="${secId}"][data-paragraph-index="${anchorInfo.paragraphIndex}"]`
        );
        if (exactIdxEl) return { el: exactIdxEl, isExact: true };
      }

      // 2. Always search STRICTLY within the same section first so repeating prayers (Kaddish, Berachot, Yehi Ratzon)
      // never jump to an earlier section in the Siddur
      if (hasSameSection && secId) {
        if (anchorAttr) {
          const sameSecAnchor = pickClosestByProgress(
            document.querySelectorAll<HTMLElement>(
              `[data-section-id="${secId}"][data-prayer-anchor="${anchorAttr}"]`
            ),
            anchorInfo.relativeProgress
          );
          if (sameSecAnchor) return { el: sameSecAnchor, isExact: true };
        }

        if (topicAttr) {
          const sameSecTopic = pickClosestByProgress(
            document.querySelectorAll<HTMLElement>(
              `[data-section-id="${secId}"][data-topic-key="${topicAttr}"]`
            ),
            anchorInfo.relativeProgress
          );
          if (sameSecTopic) return { el: sameSecTopic, isExact: false };
        }

        if (anchorInfo.anchor) {
          const firstTwoWords = anchorInfo.anchor.split('-').slice(0, 2).join('-');
          if (firstTwoWords) {
            const sameSecPrefix = pickClosestByProgress(
              document.querySelectorAll<HTMLElement>(
                `[data-section-id="${secId}"][data-prayer-anchor^="${escapeAttr(firstTwoWords)}"]`
              ),
              anchorInfo.relativeProgress
            );
            if (sameSecPrefix) return { el: sameSecPrefix, isExact: false };
          }
        }

        // Proportional fallback within the exact same section (e.g., when a conditional note disappears in Smart Mode)
        const sectionParas = document.querySelectorAll<HTMLElement>(
          `[data-section-id="${secId}"][data-paragraph-index]`
        );
        if (sectionParas && sectionParas.length > 0) {
          const targetIdx = Math.min(
            sectionParas.length - 1,
            Math.max(0, Math.round(anchorInfo.relativeProgress * (sectionParas.length - 1)))
          );
          return { el: sectionParas[targetIdx], isExact: false };
        }

        const secHeader = document.getElementById(anchorInfo.sectionId);
        if (secHeader) return { el: secHeader, isExact: false };
      }

      // 3. Only if the entire section was replaced/removed (e.g., lamnatzeach <-> mizmor-leyom-hashishi),
      // allow global lookup by exact anchor or liturgical topic (never by broad 2-word prefix)
      if (anchorAttr) {
        const globalExact = document.querySelector<HTMLElement>(
          `[data-prayer-anchor="${anchorAttr}"]`
        );
        if (globalExact) return { el: globalExact, isExact: true };
      }

      if (topicAttr) {
        const globalTopic = document.querySelector<HTMLElement>(
          `[data-topic-key="${topicAttr}"]`
        );
        if (globalTopic) return { el: globalTopic, isExact: false };
      }

      return { el: null, isExact: false };
    };

    const restore = (anchorOverride: typeof currentAnchorRef.current | null): HTMLElement | null => {
      if (isAtTop) return null;

      const anchorToRestore = anchorOverride;
      if (!anchorToRestore) return null;

      const { el: targetEl, isExact } = findTargetAnchorElement(anchorToRestore);
      if (targetEl) {
        const containerTop = container ? container.getBoundingClientRect().top : 0;
        const desiredTop = isExact
          ? anchorToRestore.offsetFromViewportTop
          : Math.max(containerTop + 60, anchorToRestore.offsetFromViewportTop);
        const rect = targetEl.getBoundingClientRect();
        const delta = rect.top - desiredTop;
        if (Math.abs(delta) > 1) {
          if (container) {
            container.scrollTop = Math.max(0, Math.round(container.scrollTop + delta));
          } else {
            const currentScroll = window.scrollY || document.documentElement.scrollTop;
            window.scrollTo({
              top: Math.max(0, Math.round(currentScroll + delta)),
              behavior: 'instant' as ScrollBehavior
            });
          }
        }
      }
      return targetEl;
    };

    let lockedAnchorEl: HTMLElement | null = null;
    let anchorSnapshot: typeof currentAnchorRef.current = null;

    if (isAtTop) {
      currentAnchorRef.current = null;
      if (container) {
        container.scrollTop = 0;
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
      if (!textSizeChanged || smartModeChanged || otherTypographyChanged || !sectionsEl) {
        isRestoringScrollRef.current = false;
        return;
      }
    } else {
      anchorSnapshot = currentAnchorRef.current;
      isRestoringScrollRef.current = true;
      lockedAnchorEl = restore(anchorSnapshot);
    }

    if (textSizeChanged && !smartModeChanged && !otherTypographyChanged && sectionsEl) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        const settledAnchor = isAtTop ? null : getVisibleAnchor();
        if (settledAnchor) {
          currentAnchorRef.current = settledAnchor;
        }
        isRestoringScrollRef.current = false;
        return;
      }

      const isSmallUp = window.innerWidth >= 640;
      const sizeToPx = (size: TextSize) =>
        size === 'small' ? (isSmallUp ? 22 : 20) : size === 'large' ? (isSmallUp ? 31 : 28) : (isSmallUp ? 26 : 24);

      const startScale = sizeToPx(prevTextSize) / sizeToPx(textSize);
      const sectionsRect = sectionsEl.getBoundingClientRect();
      const containerTop = container ? container.getBoundingClientRect().top : 0;
      const readingLine = containerTop + 68;
      const originY = isAtTop
        ? 0
        : lockedAnchorEl && lockedAnchorEl.isConnected
          ? Math.max(0, Math.round(lockedAnchorEl.getBoundingClientRect().top - sectionsRect.top))
          : Math.max(0, Math.round(readingLine - sectionsRect.top));

      sectionsEl.style.transition = '';
      sectionsEl.style.transformOrigin = `right ${originY}px`;
      sectionsEl.style.willChange = 'transform, opacity';

      const finishAnimation = () => {
        if (fontScaleTimerRef.current !== null) {
          window.clearTimeout(fontScaleTimerRef.current);
          fontScaleTimerRef.current = null;
        }
        const doneEl = sectionsContainerRef.current;
        if (doneEl) {
          if (fontScaleEndHandlerRef.current) {
            doneEl.removeEventListener('transitionend', fontScaleEndHandlerRef.current);
            fontScaleEndHandlerRef.current = null;
          }
          doneEl.style.transition = '';
          doneEl.style.transform = '';
          doneEl.style.transformOrigin = '';
          doneEl.style.opacity = '';
          doneEl.style.willChange = '';
        }
        if (!isAtTop) {
          const settledAnchor = getVisibleAnchor();
          if (settledAnchor) {
            currentAnchorRef.current = settledAnchor;
          }
        }
        isRestoringScrollRef.current = false;
      };

      // Primary: Web Animations API runs cleanly on compositor across iOS Safari, Android Chrome & Desktop
      if (typeof sectionsEl.animate === 'function') {
        try {
          const anim = sectionsEl.animate(
            [
              { transform: `scale(${startScale.toFixed(4)})`, opacity: 0.84 },
              { transform: 'scale(1)', opacity: 1 }
            ],
            {
              duration: 260,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'none'
            }
          );
          fontScaleAnimRef.current = anim;
          anim.onfinish = () => {
            if (fontScaleAnimRef.current !== anim) return;
            fontScaleAnimRef.current = null;
            finishAnimation();
          };
          anim.oncancel = () => {
            if (fontScaleAnimRef.current !== anim) return;
            fontScaleAnimRef.current = null;
          };
          fontScaleTimerRef.current = window.setTimeout(() => {
            if (fontScaleAnimRef.current === anim) {
              fontScaleAnimRef.current = null;
              finishAnimation();
            }
          }, 320);
          return;
        } catch {
          fontScaleAnimRef.current = null;
        }
      }

      // Fallback: double-rAF guarantees initial scale frame commits before CSS transition begins
      sectionsEl.style.transition = 'none';
      sectionsEl.style.transform = `scale(${startScale.toFixed(4)})`;
      sectionsEl.style.opacity = '0.84';
      void sectionsEl.offsetWidth;

      fontScaleRafRef.current = requestAnimationFrame(() => {
        fontScaleRafRef.current = null;
        fontScaleRaf2Ref.current = requestAnimationFrame(() => {
          fontScaleRaf2Ref.current = null;
          const el = sectionsContainerRef.current;
          if (!el) return;

          el.style.transition =
            'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)';
          el.style.transform = 'scale(1)';
          el.style.opacity = '1';

          const onTransitionEnd = (e: TransitionEvent) => {
            if (e.target === el && e.propertyName === 'transform') {
              finishAnimation();
            }
          };

          fontScaleEndHandlerRef.current = onTransitionEnd;
          el.addEventListener('transitionend', onTransitionEnd);
          fontScaleTimerRef.current = window.setTimeout(finishAnimation, 300);
        });
      });
      return;
    }

    restoreRafRef.current = requestAnimationFrame(() => {
      restoreRafRef.current = null;
      restore(anchorSnapshot);
      const settledAnchor = getVisibleAnchor();
      if (settledAnchor) {
        currentAnchorRef.current = settledAnchor;
      }
      restoreDoneTimerRef.current = window.setTimeout(() => {
        restoreDoneTimerRef.current = null;
        isRestoringScrollRef.current = false;
      }, 80);
    });
  }, [isSmartMode, textSize, selectedFont, lineSpacing, prayer, getVisibleAnchor, scrollContainerRef]);

  // Automatically shift quick-jump shortcut pills horizontally in RTL when overflowing (mobile)
  React.useEffect(() => {
    const bar = quickJumpBarRef.current;
    if (!bar || bar.scrollWidth <= bar.clientWidth + 2) return;

    const targetSectionId = activeSectionId || quickJumpSections[0]?.id;
    if (!targetSectionId) return;

    const targetBtn = quickJumpPillRefs.current[targetSectionId];
    if (!targetBtn) return;

    const padRight = parseFloat(window.getComputedStyle(bar).paddingRight) || 0;
    const barRect = bar.getBoundingClientRect();
    const btnRect = targetBtn.getBoundingClientRect();
    const targetRight = barRect.right - padRight;
    const delta = btnRect.right - targetRight;

    if (Math.abs(delta) > 1) {
      bar.scrollTo({
        left: bar.scrollLeft + delta,
        behavior: 'smooth'
      });
    }
  }, [activeSectionId, prayer.id]);

  // Dynamic scroll-spy: updates active button on scroll and removes highlight when returning to top
  React.useEffect(() => {
    let ticking = false;
    const container = scrollContainerRef?.current;

    const cancelProgrammaticGuard = () => {
      clickedSectionLockRef.current = null;
      if (isProgrammaticScrollRef.current) {
        isProgrammaticScrollRef.current = false;
        if (programmaticScrollTimerRef.current !== null) {
          window.clearTimeout(programmaticScrollTimerRef.current);
          programmaticScrollTimerRef.current = null;
        }
      }
    };

    const handleScroll = () => {
      if (!isRestoringScrollRef.current) {
        const anchor = getVisibleAnchor();
        if (anchor) {
          currentAnchorRef.current = anchor;
        }
      }

      if (isProgrammaticScrollRef.current || clickedSectionLockRef.current) {
        return;
      }

      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (isProgrammaticScrollRef.current || clickedSectionLockRef.current) {
            ticking = false;
            return;
          }

          const currentScrollTop = container ? container.scrollTop : window.scrollY;
          // If near the top of the page, clear any active section highlight
          if (currentScrollTop < 120) {
            setActiveSectionId(null);
            ticking = false;
            return;
          }

          const maxScroll = container
            ? container.scrollHeight - container.clientHeight
            : document.documentElement.scrollHeight - window.innerHeight;
          const isAtBottom = maxScroll > 20 && currentScrollTop >= maxScroll - 12;

          if (isAtBottom && quickJumpSections.length > 0) {
            const lastSec = quickJumpSections[quickJumpSections.length - 1];
            const lastEl = document.getElementById(lastSec.id);
            if (lastEl) {
              setActiveSectionId(lastSec.id);
              ticking = false;
              return;
            }
          }

          const containerTop = container ? container.getBoundingClientRect().top : 0;
          const headerOffset = container ? containerTop + 64 : 130;
          let currentVisibleId: string | null = null;

          for (let i = quickJumpSections.length - 1; i >= 0; i--) {
            const sec = quickJumpSections[i];
            const element = document.getElementById(sec.id);
            if (element) {
              const rect = element.getBoundingClientRect();
              if (rect.top <= headerOffset + 60) {
                currentVisibleId = sec.id;
                break;
              }
            }
          }

          setActiveSectionId(currentVisibleId);
          ticking = false;
        });
        ticking = true;
      }
    };

    const target: HTMLElement | Window = container || window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    target.addEventListener('wheel', cancelProgrammaticGuard, { passive: true });
    target.addEventListener('touchmove', cancelProgrammaticGuard, { passive: true });
    return () => {
      target.removeEventListener('scroll', handleScroll);
      target.removeEventListener('wheel', cancelProgrammaticGuard);
      target.removeEventListener('touchmove', cancelProgrammaticGuard);
    };
  }, [quickJumpSections, getVisibleAnchor, scrollContainerRef]);

  // Smooth scroll to target section
  const handleScrollToSection = (e: React.MouseEvent, sectionId: string) => {
    e.preventDefault();
    if (programmaticScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticScrollTimerRef.current);
    }
    isProgrammaticScrollRef.current = true;
    clickedSectionLockRef.current = sectionId;
    programmaticScrollTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
      programmaticScrollTimerRef.current = null;
    }, 650);

    setActiveSectionId(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      const container = scrollContainerRef?.current;
      if (container) {
        const containerRect = container.getBoundingClientRect();
        const elemRect = element.getBoundingClientRect();
        const barHeight = quickJumpBarRef.current ? quickJumpBarRef.current.getBoundingClientRect().height : 52;
        const offsetPosition = container.scrollTop + (elemRect.top - containerRect.top) - (barHeight + 12);
        container.scrollTo({
          top: Math.max(0, offsetPosition),
          behavior: 'smooth'
        });
      } else {
        const headerOffset = 110;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    }
  };

  // Direct Tailwind font size classes (instant & crisp, zero flicker on mobile)
  const getFontSizeClass = () => {
    switch (textSize) {
      case 'small':
        return 'text-[20px] sm:text-[22px]';
      case 'large':
        return 'text-[28px] sm:text-[31px]';
      case 'medium':
      default:
        return 'text-[24px] sm:text-[26px]';
    }
  };

  const getSectionTitleSizeClass = () => {
    switch (textSize) {
      case 'small':
        return 'text-[17px] sm:text-[19px]';
      case 'large':
        return 'text-[24px] sm:text-[26px]';
      case 'medium':
      default:
        return 'text-[20px] sm:text-[22px]';
    }
  };

  const getCollapsibleTitleSizeClass = () => {
    switch (textSize) {
      case 'small':
        return 'text-[15px] sm:text-[17px]';
      case 'large':
        return 'text-[21px] sm:text-[23px]';
      case 'medium':
      default:
        return 'text-[18px] sm:text-[20px]';
    }
  };

  const getInstructionSizeClass = () => {
    switch (textSize) {
      case 'small':
        return 'text-[11px] sm:text-xs';
      case 'large':
        return 'text-[15px] sm:text-[17px]';
      case 'medium':
      default:
        return 'text-[13px] sm:text-[14px]';
    }
  };


  // Line height classes (inner lines inside paragraph)
  const getLineHeightClass = () => {
    switch (lineSpacing) {
      case 'tight':
        return 'leading-[1.5] sm:leading-[1.55]';
      case 'relaxed':
        return 'leading-[1.8] sm:leading-[1.85]';
      case 'normal':
      default:
        return 'leading-[1.65] sm:leading-[1.7]';
    }
  };

  // Font family class
  const getFontFamilyClass = () => {
    switch (selectedFont) {
      case 'noto-serif':
        return 'font-noto-serif font-normal';
      case 'assistant':
        return 'font-assistant font-medium';
      case 'frank-ruhl':
      default:
        return 'font-siddur font-normal';
    }
  };

  const getBadgeStyle = (type: HeaderBadge['type']) => {
    switch (type) {
      case 'gold':
        return isDarkMode
          ? 'bg-[#D4AF37]/20 text-[#E8C868] border-[#D4AF37]/40'
          : 'bg-[#F9F3E5] text-[#8C6D37] border-[#DECBA3]';
      case 'blue':
        return isDarkMode
          ? 'bg-sky-950/40 text-sky-300 border-sky-700/40'
          : 'bg-sky-50 text-sky-800 border-sky-300';
      case 'purple':
        return isDarkMode
          ? 'bg-purple-950/40 text-purple-300 border-purple-700/40'
          : 'bg-purple-50 text-purple-800 border-purple-300';
      case 'emerald':
        return isDarkMode
          ? 'bg-emerald-950/50 text-emerald-300 border-emerald-600/50'
          : 'bg-emerald-50 text-emerald-800 border-emerald-300/80';
      case 'amber':
        return isDarkMode
          ? 'bg-amber-950/45 text-amber-300 border-amber-600/40'
          : 'bg-amber-50 text-amber-800 border-amber-300';
      case 'rose':
        return isDarkMode
          ? 'bg-rose-950/45 text-rose-300 border-rose-600/40'
          : 'bg-rose-50 text-rose-800 border-rose-300';
      case 'teal':
        return isDarkMode
          ? 'bg-teal-950/45 text-teal-300 border-teal-600/40'
          : 'bg-teal-50 text-teal-800 border-teal-300';
      case 'indigo':
        return isDarkMode
          ? 'bg-indigo-950/45 text-indigo-300 border-indigo-600/40'
          : 'bg-indigo-50 text-indigo-800 border-indigo-300';
      default:
        return isDarkMode
          ? 'bg-[#D4AF37]/20 text-[#E8C868] border-[#D4AF37]/40'
          : 'bg-[#F9F3E5] text-[#8C6D37] border-[#DECBA3]';
    }
  };

  // Guarantee every visible badge in the bar has its own completely distinct color
  const uniqueBadges = React.useMemo(() => {
    if (!badges || badges.length === 0) return [];
    const DISTINCT_PALETTE: HeaderBadge['type'][] = [
      'blue',
      'emerald',
      'amber',
      'purple',
      'rose',
      'teal',
      'indigo',
      'gold'
    ];
    const usedColors = new Set<HeaderBadge['type']>();
    return badges.map((badge) => {
      let resolvedType = badge.type;
      if (badge.id === 'tachanun') {
        resolvedType = 'amber';
      } else if (usedColors.has(resolvedType)) {
        const unused = DISTINCT_PALETTE.find((c) => !usedColors.has(c) && c !== 'amber');
        if (unused) {
          resolvedType = unused;
        }
      }
      usedColors.add(resolvedType);
      return {
        ...badge,
        type: resolvedType
      };
    });
  }, [badges]);

  const verticalDividerClass =
    currentTheme === 'blue-white'
      ? 'border-r-[3px] border-[#1B4985]'
      : currentTheme === 'antique'
        ? 'border-r-[3px] border-[#6B241B]'
        : currentTheme === 'pomegranate'
          ? 'border-r-[3px] border-[#8B0000]'
          : 'border-r-4 border-[#C5A059]';

  const primaryTextClass =
    currentTheme === 'blue-white'
      ? 'text-[#13264A]'
      : currentTheme === 'antique'
        ? 'text-[#2C221E]'
        : currentTheme === 'pomegranate'
          ? 'text-[#4A1521]'
          : isDarkMode
            ? 'text-[#EDE8DE]'
            : 'text-[#1E2337]';

  const headingTextClass =
    currentTheme === 'blue-white'
      ? 'text-[#13264A]'
      : currentTheme === 'antique'
        ? 'text-[#2C221E]'
        : currentTheme === 'pomegranate'
          ? 'text-[#4A1521]'
          : isDarkMode
            ? 'text-[#FAF8F5]'
            : 'text-[#1E2337]';

  const secondaryTextClass =
    currentTheme === 'blue-white'
      ? 'text-[#5A7194]'
      : currentTheme === 'antique'
        ? 'text-[#6E5D4F]'
        : currentTheme === 'pomegranate'
          ? 'text-[#805E65]'
          : isDarkMode
            ? 'text-stone-400'
            : 'text-[#736855]';

  return (
    <main
      className="w-full flex-1 px-4 sm:px-6 lg:px-10 pt-1 lg:pt-4 pb-4 lg:pb-12 overflow-x-clip"
    >
      {/* Title & Subtitle - Centered with refined spacing (Fixed size, not affected by font size changes) */}
      <div className="text-center mt-3 lg:mt-4 mb-4 lg:mb-6">
        <h1 className={`text-3xl sm:text-4xl lg:text-[40px] font-extrabold font-siddur tracking-wide ${
          currentTheme === 'blue-white'
            ? 'text-[#13264A]'
            : currentTheme === 'antique'
              ? 'text-[#2C221E]'
              : currentTheme === 'pomegranate'
                ? 'text-[#4A1521]'
                : isDarkMode
                  ? 'text-white'
                  : 'text-[#192238]'
        }`}>
          {prayer.title}
        </h1>
        <h2 className={`text-xs sm:text-sm font-semibold tracking-wider font-assistant mt-[5px] ${
          currentTheme === 'blue-white'
            ? 'text-[#5A7194]'
            : currentTheme === 'antique'
              ? 'text-[#6E5D4F]'
              : currentTheme === 'pomegranate'
                ? 'text-[#805E65]'
                : isDarkMode
                  ? 'text-[#D4AF37]'
                  : 'text-[#9A7432]'
        }`}>
          {prayer.subtitle}
        </h2>
      </div>

      {/* Halachic Guidance Note: Mincha viewed after Tzeit HaKochavim */}
      {isNightTimeMincha && prayer.id === 'mincha' && (
        <div
          className={`w-full my-3 p-3.5 sm:p-4 rounded-2xl border text-right transition-colors shadow-2xs font-assistant ${
            currentTheme === 'blue-white'
              ? 'bg-[#FFFFFF] border-[#D5E0EE] text-[#13264A]'
              : currentTheme === 'antique'
                ? 'bg-[#DFD1B8] border-[#CBB898] text-[#2C221E]'
                : currentTheme === 'pomegranate'
                  ? 'bg-[#F2E3E3] border-[#E2C9C9] text-[#4A1521]'
                  : isDarkMode
                    ? 'bg-[#1C1618] border-amber-500/35 text-[#F5E8D3]'
                    : 'bg-[#FFFBF2] border-[#E8D4A8] text-[#5C4212]'
          }`}
          dir="rtl"
        >
          <div className="flex items-start gap-2.5">
            <span
              className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${
                currentTheme === 'blue-white'
                  ? 'bg-[#163A70] text-white'
                  : currentTheme === 'antique'
                    ? 'bg-[#6B241B] text-[#F5EFE6]'
                    : currentTheme === 'pomegranate'
                      ? 'bg-[#4A1521] text-white'
                      : isDarkMode
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-amber-100 text-amber-800'
              }`}
            >
              ℹ
            </span>
            <div className="flex-1 space-y-1 text-sm leading-relaxed">
              <p className="font-bold text-[14.5px]">
                שים לב: זמן מנחה של היום כבר עבר
              </p>
              <p className="opacity-95 text-[13px] sm:text-[13.5px]">
                תפילה זו היא תפילת המנחה שלפני צאת הכוכבים של אותו היום.
                מי שלא התפלל מנחה בזמנה (בשוגג או באונס), זמנה חלף ועליו להתפלל <strong>תפילת תשלומין</strong> – מתפלל תפילת שמונה עשרה של ערבית כסדרה, ממתין כשיעור הילוך ד׳ אמות, וחוזר ומתפלל שמונה עשרה פעם נוספת.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Halachic Notes / Badges (Only in Smart Mode - Between 'נוסח עדות המזרח' and the Shortcuts, divider above & below, right-aligned) */}
      {isSmartMode && uniqueBadges && uniqueBadges.length > 0 && (
        <div
          className={`w-full my-3.5 py-2.5 border-y transition-colors ${
            currentTheme === 'blue-white'
              ? 'border-[#DCE5F2]'
              : currentTheme === 'antique'
                ? 'border-[#DFD1B8]'
                : currentTheme === 'pomegranate'
                  ? 'border-[#F2E3E3]'
                  : isDarkMode
                    ? 'border-stone-800/80'
                    : 'border-[#E6DEC9]'
          }`}
        >
          <div className="flex items-center justify-start gap-2 overflow-x-auto no-scrollbar px-0.5 w-full" dir="rtl">
            {uniqueBadges.map((b) => (
              <span
                key={b.id}
                title={b.tooltip}
                className={`text-[11.5px] sm:text-xs font-bold px-3 py-1 rounded-full border whitespace-nowrap shrink-0 transition-colors font-assistant shadow-2xs ${getBadgeStyle(b.type)}`}
              >
                {b.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Quick Jump Section Pills (Mobile: horizontal scroll pills; Desktop: clean wrapped sticky tab bar) */}
      {quickJumpSections.length > 1 && (
        <div
          key={prayer.id}
          ref={quickJumpBarRef}
          dir="rtl"
          className={`flex justify-start lg:justify-center lg:flex-wrap gap-2 lg:gap-1.5 overflow-x-auto pb-3 lg:py-3 mb-5 lg:mb-7 no-scrollbar pt-2 -mx-1 px-1 lg:mx-0 lg:px-2 sticky top-0 z-20 backdrop-blur-xs transition-colors lg:border-b ${
          currentTheme === 'blue-white'
            ? 'bg-[#F7F9FC]/95 lg:border-[#DCE5F2]'
            : currentTheme === 'antique'
              ? 'bg-[#EFE6D5]/95 lg:border-[#DFD1B8]'
              : currentTheme === 'pomegranate'
                ? 'bg-[#FCF6F5]/95 lg:border-[#F2E3E3]'
                : currentTheme === 'oled'
                  ? 'bg-black/95 lg:border-[#1A1B22]'
                  : currentTheme === 'bordeaux'
                    ? 'bg-[#1A0C13]/95 lg:border-[#3A1E2C]'
                    : currentTheme === 'sepia'
                      ? 'bg-[#F4EBD9]/95 lg:border-[#DDD0B8]'
                      : currentTheme === 'techelet'
                        ? 'bg-[#F0F5FA]/95 lg:border-[#D2DFEC]'
                        : isDarkMode
                          ? 'bg-[#12151E]/95 lg:border-stone-800/70'
                          : 'bg-[#FAF9F6]/95 lg:border-[#E8E0CE]'
        }`}>
          {quickJumpSections.map((sec) => {
            const isActive = activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                ref={(el) => {
                  quickJumpPillRefs.current[sec.id] = el;
                }}
                type="button"
                onClick={(e) => handleScrollToSection(e, sec.id)}
                className={`text-xs lg:text-[13px] font-semibold px-3.5 py-1.5 lg:rounded-lg rounded-full transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer shadow-2xs lg:shadow-none font-assistant active:scale-95 ${
                  currentTheme === 'blue-white'
                    ? isActive
                      ? 'bg-[#163A70] text-[#FFFFFF] font-bold border border-transparent shadow-xs'
                      : 'bg-[#E3EEF9] text-[#13264A] border border-[#C6D9F0] hover:bg-[#D5E5F6] hover:border-[#9AB5D8]'
                    : currentTheme === 'techelet'
                      ? isActive
                        ? 'bg-[#29689E] text-[#FFFFFF] font-bold border border-transparent shadow-xs'
                        : 'bg-[#DCEAF7] text-[#142334] border border-[#BDD3EA] hover:bg-[#CEE1F4]'
                      : currentTheme === 'antique'
                        ? isActive
                          ? 'bg-[#C5A368] text-[#2C221E] font-bold shadow-xs'
                          : 'bg-[#DFD1B8] text-[#2C221E] hover:bg-[#D4C3A3]'
                        : currentTheme === 'pomegranate'
                          ? isActive
                            ? 'bg-[#4A1521] text-[#FFFFFF] font-bold border border-transparent shadow-xs'
                            : 'bg-[#F2E3E3] text-[#4A1521] border border-[#E2C9C9] hover:bg-[#EAD3D5] hover:border-[#D4AEAE]'
                          : currentTheme === 'bordeaux'
                            ? isActive
                              ? 'bg-[#E6BE64] text-[#1A0C13] font-bold border border-transparent shadow-xs'
                              : 'bg-[#2C1521] text-[#F6ECE8] border border-[#442333] hover:bg-[#3A1C2B]'
                            : isActive
                              ? isDarkMode
                                ? 'bg-[#D4AF37] text-black font-bold shadow-xs'
                                : 'bg-[#1E2337] text-white shadow-xs'
                              : isDarkMode
                                ? 'bg-[#1E2337] text-stone-300 hover:bg-[#2A314D]'
                                : 'bg-[#F1ECE1] text-[#1E2337] hover:bg-[#E5DDCF]'
                }`}
              >
                {stripAllNikud(sec.quickJumpTitle || sec.title)}
              </button>
            );
          })}
        </div>
      )}

      {/* Sections */}
      <div ref={sectionsContainerRef} className="space-y-8 lg:space-y-10">
        {prayer.sections.map((section) => {
          const isExpanded = expandedSections[section.id] ?? !!section.defaultExpanded;

          return (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 transition-opacity duration-300"
            >
              {/* Section Header - With collapsible support if configured */}
              {section.collapsible ? (
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className={`w-full text-right flex items-center justify-between p-3 rounded-xl border transition-colors cursor-pointer mb-3 ${
                    currentTheme === 'blue-white'
                      ? isExpanded
                        ? 'bg-[#EEF3FA] border-[#1B4985]/50 text-[#13264A] shadow-2xs'
                        : 'bg-[#FFFFFF] border-[#D5E0EE] text-[#13264A] hover:bg-[#F3F7FC] hover:border-[#9FB7D8] shadow-2xs'
                      : currentTheme === 'antique'
                        ? isExpanded
                          ? 'bg-[#DFD1B8] border-[#6B241B]/50 text-[#2C221E]'
                          : 'bg-[#DFD1B8]/65 border-[#CBB898] text-[#2C221E] hover:bg-[#DFD1B8]'
                        : currentTheme === 'pomegranate'
                          ? isExpanded
                            ? 'bg-[#F2E3E3] border-[#8B0000]/50 text-[#4A1521]'
                            : 'bg-[#F2E3E3]/70 border-[#E2C9C9] text-[#4A1521] hover:bg-[#F2E3E3]'
                          : isDarkMode
                            ? isExpanded
                              ? 'bg-[#1E2337]/90 border-[#C5A059]/50 text-[#FAF8F5]'
                              : 'bg-[#181D2E]/70 border-stone-800 text-stone-300 hover:bg-[#1E2337]'
                            : isExpanded
                              ? 'bg-[#F2ECE1] border-[#C5A059]/60 text-[#1E2337]'
                              : 'bg-[#F9F6F0] border-[#E8DFD1] text-[#333] hover:bg-[#F3EFE6]'
                  }`}
                >
                  <div className={`${verticalDividerClass} pr-2.5`}>
                    <div className="flex items-center gap-2">
                      <h3
                        className={`font-bold font-assistant transition-colors ${getCollapsibleTitleSizeClass()} ${headingTextClass}`}
                      >
                        {section.title}
                      </h3>
                    </div>
                    {section.subtitle && (
                      <p
                        className={`mt-0.5 transition-colors ${getInstructionSizeClass()} ${secondaryTextClass}`}
                      >
                        {section.subtitle}
                      </p>
                    )}
                  </div>
                  <div className={`flex items-center gap-1.5 font-semibold px-2.5 py-1 rounded-lg ${
                    textSize === 'large' ? 'text-sm' : textSize === 'small' ? 'text-[11px]' : 'text-xs'
                  }`}>
                    <span>{isExpanded ? 'הסתר מזמור' : 'הצג מזמור'}</span>
                    <span className={`transform transition-transform text-sm ${isExpanded ? 'rotate-180' : ''}`}>
                      ▼
                    </span>
                  </div>
                </button>
              ) : section.title.trim().length > 0 ? (
                <div className={`${verticalDividerClass} pr-3 ${
                  isSmartMode ? 'mb-3.5 sm:mb-4' : 'mb-3'
                }`}>
                  <h3
                    className={`font-bold leading-snug font-assistant transition-colors ${getSectionTitleSizeClass()} ${headingTextClass}`}
                  >
                    {section.title}
                  </h3>
                </div>
              ) : null}

              {/* Collapsible content with smooth accordion animation */}
              {section.collapsible ? (
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      key={`collapsible-body-${section.id}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      {section.instruction && (
                        <div
                          className={`mb-2.5 font-medium font-assistant transition-colors ${getInstructionSizeClass()} ${secondaryTextClass}`}
                        >
                          {section.instruction}
                        </div>
                      )}

                      <div
                        className={`space-y-4.5 nikud-text text-right ${getFontSizeClass()} ${getFontFamilyClass()} ${getLineHeightClass()} ${primaryTextClass}`}
                      >
                        {section.paragraphs.map((rawParagraph, idx) => (
                          <div
                            key={idx}
                            data-prayer-anchor={getParagraphAnchor(rawParagraph)}
                            data-topic-key={getParagraphTopic(rawParagraph)}
                            data-section-id={section.id}
                            data-paragraph-index={idx}
                            data-total-paragraphs={section.paragraphs.length}
                          >
                            <FormattedParagraph
                              text={rawParagraph}
                              isDarkMode={isDarkMode}
                              currentTheme={currentTheme}
                              isSmartMode={isSmartMode}
                              sectionId={section.id}
                            />
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              ) : (
                <>
                  {section.instruction && (
                    <div
                      className={`mb-2.5 font-medium font-assistant transition-colors ${getInstructionSizeClass()} ${secondaryTextClass}`}
                    >
                      {section.instruction}
                    </div>
                  )}

                  <div
                    className={`space-y-4.5 nikud-text text-right ${getFontSizeClass()} ${getFontFamilyClass()} ${getLineHeightClass()} ${primaryTextClass}`}
                  >
                    {section.paragraphs.map((rawParagraph, idx) => (
                      <div
                        key={idx}
                        data-prayer-anchor={getParagraphAnchor(rawParagraph)}
                        data-topic-key={getParagraphTopic(rawParagraph)}
                        data-section-id={section.id}
                        data-paragraph-index={idx}
                        data-total-paragraphs={section.paragraphs.length}
                      >
                        <FormattedParagraph
                          text={rawParagraph}
                          isDarkMode={isDarkMode}
                          currentTheme={currentTheme}
                          isSmartMode={isSmartMode}
                          sectionId={section.id}
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          );
        })}
      </div>

      {/* Footer / אודות וזכויות יוצרים */}
      <footer className={`mt-4 lg:mt-10 mb-0 pt-2.5 lg:pt-6 pb-1 border-t text-center px-2 transition-colors ${
        currentTheme === 'blue-white'
          ? 'border-[#DCE5F2] text-[#5A7194]'
          : currentTheme === 'antique'
            ? 'border-[#DFD1B8] text-[#6E5D4F]'
            : currentTheme === 'pomegranate'
              ? 'border-[#F2E3E3] text-[#805E65]'
              : isDarkMode
                ? 'border-stone-800/80 text-stone-400'
                : 'border-[#EAE3D2] text-[#7A7468]'
      }`}>
        <div className="flex flex-col items-center justify-center space-y-1">
          {/* Decorative Divider */}
          <div className="flex items-center gap-2 opacity-50">
            <span className="h-px w-6 bg-current" />
            <span className="text-[10px]">✦</span>
            <span className="h-px w-6 bg-current" />
          </div>

          <p className="text-[11px] sm:text-xs font-medium leading-relaxed font-assistant max-w-sm">
            © כל הזכויות שמורות לניסן ועמנואל זבולונוב, חברת ™sl@sh. הטקסט באתר הועתק מ-ויקיטקסט בכפוף לרישיון CC-BY-SA-3.0
          </p>
        </div>
      </footer>
    </main>
  );
};
