/** Arabic is often typed without diacritics and with one form of alef, so spelling variants are treated alike. */
const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    // Accents, tatweel, Arabic diacritics, and the marks that tell the forms of alef apart.
    .replace(/[̀-ͯـً-ٕ]/g, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660));

/** True when the text contains every word of the query, in any order. */
export function matchText(text: string, query: string): boolean {
  const searched = normalize(text);
  return normalize(query)
    .split(/\s+/)
    .every((word) => searched.includes(word));
}
