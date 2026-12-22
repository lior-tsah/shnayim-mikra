import { HDate, getSedra } from '@hebcal/core'
import { getLeyningForParsha, lookupParsha } from '@hebcal/leyning'

export const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']
export const BOOK_NAMES = {
  Genesis: 'בראשית', Exodus: 'שמות', Leviticus: 'ויקרא', Numbers: 'במדבר', Deuteronomy: 'דברים',
}
const TISHREI = 7

function makeReading(names, date, hyear) {
  const info = names.map((n) => lookupParsha(n))
  const full = getLeyningForParsha(names.length > 1 ? names : names[0]).fullkriyah
  const aliyot = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
    n, book: full[n].k, from: full[n].b, to: full[n].e,
    // Hebcal counts Numbers 25:19 separately; here it opens 26:1, as in common chumashim
    count: full[n].v - (full[n].k === 'Numbers' && full[n].b === '25:10' && full[n].e === '26:4' ? 1 : 0),
  }))
  return {
    id: [hyear, ...info.map((p) => p.num)].join('-'),
    title: info.map((p) => p.hebrew).join('־'),
    plain: info.map((p) => p.hebrew.replace(/־/g, ' ').replace(/[\u0591-\u05c7]/g, '')).join('־'),
    book: aliyot[0].book,
    date, hyear, aliyot,
    total: aliyot.reduce((sum, a) => sum + a.count, 0),
  }
}

/** Every weekly portion read in a Hebrew year, in order. Festival Shabbatot are skipped. */
const cache = new Map()
export function readingsOfYear(hyear, israel) {
  const key = `${hyear}/${israel}`
  if (cache.has(key)) return cache.get(key)
  const sedra = getSedra(hyear, israel)
  const list = []
  const roshHashana = new HDate(1, TISHREI, hyear)
  const end = new HDate(1, TISHREI, hyear + 1).abs()
  for (let abs = roshHashana.onOrAfter(6).abs(); abs < end; abs += 7) {
    const hd = new HDate(abs)
    const found = sedra.lookup(hd)
    if (!found.chag) list.push(makeReading(found.parsha, hd.greg(), hyear))
  }
  // V'Zot HaBerachah is read on Simchat Torah rather than on a regular Shabbat
  const simchatTorah = new HDate(israel ? 22 : 23, TISHREI, hyear)
  list.push(makeReading(["Vezot Haberakhah"], simchatTorah.greg(), hyear))
  list.sort((a, b) => a.date - b.date)
  cache.set(key, list)
  return list
}

const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** The next portion to be read, counting today when today is the day it is read. */
export function currentReading(israel, now = new Date()) {
  const today = midnight(now)
  const hyear = new HDate(today).getFullYear()
  return [hyear, hyear + 1]
    .flatMap((y) => readingsOfYear(y, israel))
    .find((r) => midnight(r.date) >= today)
}

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט']
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ']
export function letters(n) {
  let s = ''
  while (n >= 400) { s += 'ת'; n -= 400 }
  if (n >= 100) { s += ['', 'ק', 'ר', 'ש'][Math.floor(n / 100)]; n %= 100 }
  if (n === 15) return s + 'טו'
  if (n === 16) return s + 'טז'
  return s + TENS[Math.floor(n / 10)] + ONES[n % 10]
}
const quoted = (s) => (s.length > 1 ? `${s.slice(0, -1)}״${s.slice(-1)}` : `${s}׳`)

export const refText = (ref) => {
  const [c, v] = ref.split(':').map(Number)
  return `${letters(c)}, ${letters(v)}`
}
export const yearText = (y) => quoted(letters(y % 1000))

const hebrewDate = new Intl.DateTimeFormat('he-IL', { calendar: 'hebrew', month: 'long' })
const longDate = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'numeric' })
export const hebrewDateText = (d) => {
  const hd = new HDate(d)
  return `${quoted(letters(hd.getDate()))} ב${hebrewDate.format(d)} ${yearText(hd.getFullYear())}`
}
export const longDateText = (d) => longDate.format(d)
export const shortDateText = (d) => shortDate.format(d)
