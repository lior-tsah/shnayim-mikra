import { useEffect, useRef, useState } from 'react'
import { currentReading, hebrewDateText, longDateText, readingsOfYear, refText } from './calendar.js'
import { isRead, load, readCount, save, useProgress } from './progress.js'
import { Check, NAMES, Scroll } from './Scroll.jsx'
import { Picker } from './Picker.jsx'
import { useVerses, Verse } from './text.jsx'

const SETTINGS = 'shnayim-mikra/settings/v1'
const SIZES = [20, 23, 26, 30, 35, 41]

export function App() {
  const [marks, setMark] = useProgress()
  const [settings, setSettings] = useState(() => ({ israel: true, size: 2, ...load(SETTINGS, {}) }))
  const [now, setNow] = useState(() => new Date())
  const [pickedId, setPickedId] = useState(null) // null follows the calendar
  const [chosen, setChosen] = useState(null) // null opens the first unread aliyah
  const [picking, setPicking] = useState(false)
  const readerRef = useRef(null)
  const { israel, size } = settings

  const change = (patch) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    save(SETTINGS, next)
  }

  // An app left open moves on to the next portion by itself
  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' &&
      setNow((old) => (old.toDateString() === new Date().toDateString() ? old : new Date()))
    document.addEventListener('visibilitychange', tick)
    return () => document.removeEventListener('visibilitychange', tick)
  }, [])

  const current = currentReading(israel, now)
  const reading = (pickedId &&
    readingsOfYear(Number(pickedId.split('-')[0]), israel).find((r) => r.id === pickedId)) || current
  const done = readCount(marks, reading)
  const firstUnread = reading.aliyot.find((a) => !isRead(marks, reading.id, a.n))?.n ?? 1

  // Fix the opening aliyah once, so marking it does not swap the text under the reader
  const opening = useRef({})
  if (opening.current.id !== reading.id) opening.current = { id: reading.id, n: firstUnread }
  const selected = chosen ?? opening.current.n
  const aliyah = reading.aliyot[selected - 1]
  const read = isRead(marks, reading.id, selected)
  const next = reading.aliyot[selected]

  const go = (r) => { setPickedId(r.id === current.id ? null : r.id); setChosen(null); scrollTo({ top: 0 }) }
  const open = (n) => { setChosen(n); readerRef.current?.scrollIntoView({ block: 'start' }) }
  const finish = () => {
    setMark(reading.id, selected, true)
    if (next) open(next.n)
    else { setChosen(selected); scrollTo({ top: 0 }) }
  }

  const year = readingsOfYear(reading.hyear, israel)
  const at = year.findIndex((r) => r.id === reading.id)
  const before = year[at - 1] ?? readingsOfYear(reading.hyear - 1, israel).at(-1)
  const after = year[at + 1] ?? readingsOfYear(reading.hyear + 1, israel)[0]

  return (
    <>
      <header className="top">
        <div className="bar">
          <strong>שניים מקרא ואחד תרגום</strong>
          <button onClick={() => setPicking(true)}>כל הפרשות</button>
        </div>
        <div className="title">
          <button className="turn" onClick={() => go(before)}>{before.plain}</button>
          <div>
            <h1 className={reading.title.length > 22 ? 'long' : undefined}>{reading.title}</h1>
            <p>{hebrewDateText(reading.date)}, {longDateText(reading.date)}</p>
          </div>
          <button className="turn" onClick={() => go(after)}>{after.plain}</button>
        </div>
        <Scroll reading={reading} marks={marks} selected={selected} onSelect={open} />
        <p className="state" role="status">
          {done === 7 ? 'סיימת את כל הפרשה' : done === 1 ? 'נקראה עלייה אחת מתוך 7' : done ? `נקראו ${done} מתוך 7 עליות` : 'עוד לא סומנו עליות'}
          {reading.id !== current.id && (
            <button onClick={() => go(current)}>חזרה לפרשת השבוע, {current.plain}</button>
          )}
        </p>
      </header>

      <main ref={readerRef} style={{ '--size': `${SIZES[size]}px` }}>
        <div className="head">
          <div>
            <h2>{NAMES[selected]}</h2>
            <p>{refText(aliyah.from)} עד {refText(aliyah.to)}</p>
          </div>
          <div className="tools">
            <div className="sizes" role="group" aria-label="גודל האותיות">
              <button aria-label="הקטנת האותיות" disabled={size === 0} onClick={() => change({ size: size - 1 })}>א−</button>
              <button aria-label="הגדלת האותיות" disabled={size === SIZES.length - 1} onClick={() => change({ size: size + 1 })}>א+</button>
            </div>
            <label className="mark">
              <input type="checkbox" checked={read}
                onChange={(e) => { setChosen(selected); setMark(reading.id, selected, e.target.checked) }} />
              <span className="box">{read && <Check />}</span>
              קראתי
            </label>
          </div>
        </div>
        <Text key={`${reading.id}/${selected}`} aliyah={aliyah} />
        <div className="end">
          {read ? (
            <>
              <p>העלייה מסומנת כנקראה.</p>
              {next && <button className="main" onClick={() => open(next.n)}>המשך ל{NAMES[next.n]}</button>}
            </>
          ) : (
            <button className="main" onClick={finish}>
              {next ? `קראתי, המשך ל${NAMES[next.n]}` : 'קראתי, סיום הפרשה'}
            </button>
          )}
        </div>
      </main>

      <footer className="credits">
        <p>
          המקרא: <a href="https://he.wikisource.org/wiki/מקרא_על_פי_המסורה">מקרא על פי המסורה</a>, CC BY-SA.
          {' '}התרגום: אונקלוס, חומש שפתי חכמים, הוצאת מצודה תשס״ט, מתוך <a href="https://www.sefaria.org/Onkelos_Genesis">ספריא</a>, CC BY-NC.
          {' '}לוח הקריאה: <a href="https://www.hebcal.com">Hebcal</a>.
        </p>
      </footer>

      {picking && (
        <Picker israel={israel} setIsrael={(v) => change({ israel: v })} reading={reading} current={current}
          marks={marks} onPick={go} onClose={() => setPicking(false)} />
      )}
    </>
  )
}

function Text({ aliyah }) {
  const { verses, failed, retry } = useVerses(aliyah)
  if (failed) {
    return <div className="note"><p>הטקסט לא נטען. כדאי לבדוק את החיבור ולנסות שוב.</p><button className="main" onClick={retry}>טעינה מחדש</button></div>
  }
  if (!verses) return <p className="note">הטקסט נטען…</p>
  return (
    <ol className="verses">
      {verses.map((row, i) => (
        <Verse key={`${row[0]}:${row[1]}`} row={row} newChapter={i === 0 || row[1] === 1} />
      ))}
    </ol>
  )
}
