// Checks that the Torah scroll text of all five books holds only letters, spaces, the dots written above letters
// and the two inverted nuns, and that every open and closed section mark is still known to the layout.
import { readFileSync } from 'node:fs'
import { INVERTED_NUN, sections, toStam } from '../src/stam.js'

const BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']
const allowed = /^[\u05d0-\u05ea \u05c4\u05c6]*$/
let bad = 0, nuns = 0, verses = 0, marks = 0

for (const book of BOOKS) {
  const rows = JSON.parse(readFileSync(new URL(`../public/data/${book}.json`, import.meta.url), 'utf8'))
  for (const [c, v, mikra] of rows) {
    verses++
    const parts = sections(mikra)
    marks += parts.filter(([, m]) => m).length
    for (const [text] of parts) {
      const stam = toStam(text)
      nuns += stam.split(INVERTED_NUN).length - 1
      if (!allowed.test(stam) || /  /.test(stam)) {
        bad++
        console.log(`${book} ${c}:${v}`, [...stam].filter((ch) => !allowed.test(ch)).map((ch) => ch.codePointAt(0).toString(16)))
      }
    }
    if ((mikra.match(/\{[פס]\}/g) ?? []).length !== parts.filter(([, m]) => m).length) {
      bad++
      console.log(`${book} ${c}:${v}: a section mark was lost`)
    }
  }
}
console.log(`${verses} verses, ${marks} section marks, ${nuns} inverted nuns, ${bad} problems`)
if (bad || nuns !== 2) process.exit(1)
