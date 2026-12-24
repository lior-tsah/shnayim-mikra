import { Fragment, memo, useEffect, useState } from 'react'
import { letters } from './calendar.js'
import { INVERTED_NUN, sections, toStam } from './stam.js'

const books = new Map()
function fetchBook(book) {
  if (!books.has(book)) {
    const job = fetch(`${import.meta.env.BASE_URL}data/${book}.json`).then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.json()
    })
    job.catch(() => books.delete(book))
    books.set(book, job)
  }
  return books.get(book)
}

export function useVerses(aliyah) {
  const [state, setState] = useState({})
  const [attempt, setAttempt] = useState(0)
  const { book, from, to } = aliyah
  const key = `${book} ${from}-${to}`
  useEffect(() => {
    let live = true
    fetchBook(book).then((rows) => {
      const at = (ref) => rows.findIndex((r) => `${r[0]}:${r[1]}` === ref)
      if (live) setState({ key, verses: rows.slice(at(from), at(to) + 1) })
    }, () => live && setState({ key, failed: true }))
    return () => { live = false }
  }, [key, attempt])
  const retry = () => { setState({}); setAttempt((n) => n + 1) }
  return state.key === key ? { ...state, retry } : { retry }
}

// (ketiv) [qere] and the open / closed paragraph marks
function Mikra({ text }) {
  return text.split(/(\([^)]*\) \[[^\]]*\]|\([^)]*\)|\[[^\]]*\]|\{[פס]\})/).map((part, i) => {
    if (i % 2 === 0) return part
    if (part[0] === '{') return <span key={i} className="break">{part[1]}</span>
    const ketiv = part.match(/\(([^)]*)\)/)?.[1]
    const qere = part.match(/\[([^\]]*)\]/)?.[1]
    return (
      <span key={i}>
        {ketiv && <span className="ketiv" title="כתיב">{ketiv}</span>}
        {ketiv && qere && ' '}
        {qere && <span title="קרי">{qere}</span>}
      </span>
    )
  })
}

// Alternative readings, such as (נ"א ...), are set apart from the text to be read
function Targum({ text }) {
  return text.split(/(\([^)]*\))/).map((part, i) =>
    i % 2 && /[נס]"[אי]/.test(part) ? <span key={i} className="variant">{part}</span> : part)
}

// Torah scroll text. The scroll font has no inverted nun, so it is drawn as a mirrored nun.
function Stam({ text }) {
  return text.split(INVERTED_NUN).map((part, i) => i === 0 ? part : (
    <Fragment key={i}><span className="nun" role="img" aria-label="נו״ן הפוכה" title="נו״ן הפוכה">נ</span>{part}</Fragment>
  ))
}

export const Verse = memo(function Verse({ row, newChapter, stam }) {
  const [c, v, mikra, targum] = row
  const line = stam
    ? <p className="mikra stam"><Stam text={toStam(mikra)} /></p>
    : <p className="mikra"><Mikra text={mikra} /></p>
  return (
    <li className="verse" data-ref={`${c}:${v}`}>
      {newChapter && <h3 className="chapter">פרק {letters(c)}</h3>}
      <span className="num">{letters(v)}</span>
      <div>
        {line}
        {line}
        <p className="targum" lang="arc"><Targum text={targum} /></p>
      </div>
    </li>
  )
})

/*
 * The Torah alone, as running text. An open section starts a new line and a closed section leaves a gap in the line.
 * In the printed text each chapter has a heading and each verse a small number; in the scroll's script neither.
 */
export const Flow = memo(function Flow({ verses, stam }) {
  const blocks = []
  let line = []
  const close = () => { if (line.length) blocks.push(line); line = [] }
  verses.forEach(([c, v, mikra], i) => {
    const ref = `${c}:${v}`
    if (!stam && (i === 0 || v === 1)) { close(); blocks.push(c) }
    line.push(stam
      ? <span key={ref} className="at" data-ref={ref} />
      : <span key={ref} className="vnum" data-ref={ref}>{letters(v)}</span>)
    sections(mikra).forEach(([text, mark], j) => {
      if (text) line.push(<Fragment key={`${ref}/${j}`}>{stam ? <Stam text={toStam(text)} /> : <Mikra text={text} />} </Fragment>)
      if (mark === 'ס') line.push(<Fragment key={`${ref}/${j}ס`}><span className="setuma" role="img" aria-label="פרשה סתומה" /> </Fragment>)
      if (mark === 'פ') close()
    })
  })
  close()
  return (
    <div className={stam ? 'flow stam' : 'flow'}>
      {blocks.map((b, i) => typeof b === 'number'
        ? <h3 key={i} className="chapter">פרק {letters(b)}</h3>
        : <p key={i} className="para">{b}</p>)}
    </div>
  )
})
