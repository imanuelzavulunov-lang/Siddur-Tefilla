/**
 * Sanitizes Hebrew prayer text:
 * - Strips biblical cantillation marks (Ta'amei HaMikra U+0591-U+05AF)
 * - Strips meteg (U+05BD), rafe (U+05BF), upper/lower dots (U+05C4-U+05C5)
 * - Strips paseq vertical bars (U+05C0 and |)
 * - Converts Sof Pasuq (U+05C3 ׃) to standard colon or clean punctuation
 * - Preserves 100% pure, crisp, aligned Hebrew vowels (Nikud: Patach, Kamatz, Tzere, Segol, Chirik, Cholam, Kubutz, Sheva, Dagesh, Shin/Sin dots)
 */
export function cleanSiddurText(text: string): string {
  if (!text) return '';
  return text
    // 1. Remove Cantillation marks (Ta'amei HaMikra: \u0591-\u05AF)
    .replace(/[\u0591-\u05AF]/g, '')
    // 2. Remove Meteg (\u05BD), Rafe (\u05BF), dots (\u05C4-\u05C5)
    .replace(/[\u05BD\u05BF\u05C4\u05C5]/g, '')
    // 3. Remove Paseq vertical divider (\u05C0 and |)
    .replace(/[\u05C0|]/g, ' ')
    // 4. Replace Sof Pasuq (\u05C3 ׃) with colon
    .replace(/\u05C3/g, ':')
    // 5. Clean up any weird double spaces or spacing glitches
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Strips all Nikud and cantillation for pure text without vocalization marks
 */
export function stripAllNikud(text: string): string {
  if (!text) return '';
  return cleanSiddurText(text).replace(/[\u0591-\u05BD\u05BF-\u05C2\u05C4-\u05C7]/g, '');
}
