/*
 * The Torah text as it is written in a Torah scroll: letters and spaces only. Kept are the dots that are written
 * above some letters in the scroll itself (U+05C4, as in Genesis 16:5) and the inverted nuns of Numbers 10:35-36
 * (U+05C6). Vowels, cantillation, sof pasuq, paseq and the {פ} {ס} marks go; a maqaf becomes a space; where the
 * text has a ketiv and a qere, only the ketiv is written.
 */
export const INVERTED_NUN = '\u05c6'

export function toStam(text) {
  return text
    .replace(/\(([^)]*)\) \[([^\]]*)\]/g, (_, ketiv, qere) => ketiv + (qere.endsWith('\u05be') ? ' ' : ''))
    .replace(/\(([^)]*)\)/g, '$1')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\{[פס]\}/g, ' ')
    .replace(/\u05be/g, ' ')
    .replace(/[\u0591-\u05c3\u05c5\u05c7\u00a0]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** A verse cut at its open (פ) and closed (ס) section marks: [[text, 'פ' | 'ס' | ''], ...] */
export function sections(text) {
  const parts = text.split(/\s*\{([פס])\}\s*/)
  const out = []
  for (let i = 0; i < parts.length; i += 2) {
    const part = parts[i].trim()
    const mark = parts[i + 1] ?? ''
    if (part || mark) out.push([part, mark])
  }
  return out
}
