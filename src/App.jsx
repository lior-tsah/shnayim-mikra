import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { currentReading, hebrewDateText, longDateText, readingsOfYear, refText } from './calendar.js'
import { isRead, load, readCount, save, useProgress } from './progress.js'
import { Check, NAMES, Scroll } from './Scroll.jsx'
import { Picker } from './Picker.jsx'
import { Flow, useVerses, Verse } from './text.jsx'

const SETTINGS = 'shnayim-mikra/settings/v1'
const SIZES = [20, 23, 26, 30, 35, 41]
// Both mikra-only modes share one set of marks: reading the scroll or the chumash is the same reading
const MODES = [['shnayim', 'שניים מקרא ואחד תרגום'], ['tora', 'ספר תורה, מקרא בלבד'], ['chumash', 'חומש, מקרא בלבד']]
const THEME_COLORS = { light: '#1b3f94', dark: '#16306f' }

function initialSettings() {
  const { script, ...s } = { israel: true, size: 2, mode: 'shnayim', ...load(SETTINGS, {}) }
  // Settings from before the three modes: "mikra" with a script of its own
  if (s.mode === 'mikra') s.mode = script === 'stam' ? 'tora' : 'chumash'
  if (!MODES.some(([m]) => m === s.mode)) s.mode = 'shnayim'
  if (s.theme !== 'light' && s.theme !== 'dark') delete s.theme
  return s
}

const systemTheme = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

// A theme the reader chose wins over the system's; with none the page follows the system
function applyTheme(theme) {
  const root = document.documentElement
  if (theme) root.dataset.theme = theme
  else delete root.dataset.theme
  for (const meta of document.querySelectorAll('meta[name=theme-color]')) {
    const scheme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = THEME_COLORS[theme ?? scheme]
  }
}

// The verse the reader is in: the last one that starts at or above the top of the window
function topVerse() {
  let found = null
  for (const el of document.querySelectorAll('main [data-ref]')) {
    const top = el.getBoundingClientRect().top
    if (top > 1) break
    found = el.dataset.ref
  }
  return found
}

export function App() {
  const progress = { shnayim: useProgress('shnayim'), mikra: useProgress('mikra') }
  const [settings, setSettings] = useState(initialSettings)
  const [now, setNow] = useState(() => new Date())
  const [pickedId, setPickedId] = useState(null) // null follows the calendar
  const [chosen, setChosen] = useState(null) // null opens the first unread aliyah
  const [picking, setPicking] = useState(false)
  const readerRef = useRef(null)
  const anchor = useRef(null)
  const { israel, size, mode, theme } = settings
  const [marks, setMark] = progress[mode === 'shnayim' ? 'shnayim' : 'mikra']

  // Follow the system's theme as it changes, until the reader picks one
  const [system, setSystem] = useState(systemTheme)
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystem(query.matches ? 'dark' : 'light')
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  useEffect(() => applyTheme(theme), [theme])
  const dark = (theme ?? system) === 'dark'

  const change = (patch) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    save(SETTINGS, next)
  }

  // Switching what to read keeps the portion, the aliyah and, as near as can be, the verse
  const display = (patch) => {
    anchor.current = topVerse()
    setChosen(selected)
    change(patch)
  }
  useLayoutEffect(() => {
    const ref = anchor.current
    anchor.current = null
    const el = ref && document.querySelector(`main [data-ref="${ref}"]`)
    if (el) scrollBy(0, el.getBoundingClientRect().top)
  }, [mode])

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
          <div className="actions">
            <button className="theme" aria-label={dark ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}
              title={dark ? 'מצב בהיר' : 'מצב כהה'} onClick={() => change({ theme: dark ? 'light' : 'dark' })}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <button onClick={() => setPicking(true)}>כל הפרשות</button>
          </div>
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
            <Choice label="מה לקרוא" options={MODES} value={mode} onChange={(v) => display({ mode: v })} />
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
        <Text key={`${reading.id}/${selected}`} aliyah={aliyah} mode={mode} />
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
          {' '}כתב ספר התורה: הגופן Stam Ashkenaz CLM של יורם גנת, מתוך <a href="https://culmus.sourceforge.io">פרויקט Culmus</a>, GPL-2.0 עם חריג הטמעה.
        </p>
      </footer>

      {picking && (
        <Picker israel={israel} setIsrael={(v) => change({ israel: v })} reading={reading} current={current}
          marks={marks} onPick={go} onClose={() => setPicking(false)} />
      )}
    </>
  )
}

function Choice({ label, options, value, onChange }) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} aria-pressed={v === value} onClick={() => v !== value && onChange(v)}>{text}</button>
      ))}
    </div>
  )
}

function Text({ aliyah, mode }) {
  const { verses, failed, retry } = useVerses(aliyah)
  if (failed) {
    return <div className="note"><p>הטקסט לא נטען. כדאי לבדוק את החיבור ולנסות שוב.</p><button className="main" onClick={retry}>טעינה מחדש</button></div>
  }
  if (!verses) return <p className="note">הטקסט נטען…</p>
  if (mode !== 'shnayim') return <Flow verses={verses} stam={mode === 'tora'} />
  return (
    <ol className="verses">
      {verses.map((row, i) => (
        <Verse key={`${row[0]}:${row[1]}`} row={row} newChapter={i === 0 || row[1] === 1} />
      ))}
    </ol>
  )
}

function Moon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" />
    </svg>
  )
}

function Sun() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}
