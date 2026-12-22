// Checks every aliyah of every portion against the text files, over 40 years, Israel and Diaspora.
import { readFileSync } from 'node:fs'
import { BOOKS, readingsOfYear, currentReading, hebrewDateText } from '../src/calendar.js'
const data = Object.fromEntries(BOOKS.map((b) => [b, JSON.parse(readFileSync(`public/data/${b}.json`))]))
const at = (b, ref) => data[b].findIndex((r) => `${r[0]}:${r[1]}` === ref)
let n = 0; const bad = new Set()
for (const il of [true, false]) for (let y = 5785; y < 5825; y++) {
  const list = readingsOfYear(y, il), seen = new Set(), ids = new Set()
  for (const r of list) {
    if (ids.has(r.id)) bad.add(`dup ${r.id}`); ids.add(r.id)
    let next = null
    for (const a of r.aliyot) {
      const i = at(a.book, a.from), j = at(a.book, a.to); n++
      if (i < 0 || j < i || (next !== null && i !== next) || j - i + 1 !== a.count) bad.add(`${r.plain} ${a.n} ${a.from}-${a.to} count ${a.count} got ${j - i + 1}`)
      next = j + 1; for (let k = i; k <= j; k++) seen.add(a.book + k)
    }
  }
  const all = BOOKS.reduce((s, b) => s + data[b].length, 0)
  if (seen.size !== all) bad.add(`year ${y} il=${il} covers ${seen.size}/${all}`)
}
console.log('aliyot checked', n, 'problems', [...bad])
for (const d of ['2026-12-22', '2026-12-26', '2026-12-27', '2027-04-22', '2027-10-20', '2027-10-10'])
  for (const il of [true, false]) { const r = currentReading(il, new Date(d + 'T12:00')); console.log(d, il ? 'IL' : 'חול', r.plain, r.date.toDateString(), hebrewDateText(r.date), r.id) }
