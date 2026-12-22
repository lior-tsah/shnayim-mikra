import { memo, useEffect, useState } from 'react'
import { letters } from './calendar.js'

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

export const Verse = memo(function Verse({ row, newChapter }) {
  const [c, v, mikra, targum] = row
  return (
    <li className="verse">
      {newChapter && <h3 className="chapter">פרק {letters(c)}</h3>}
      <span className="num">{letters(v)}</span>
      <div>
        <p className="mikra"><Mikra text={mikra} /></p>
        <p className="mikra"><Mikra text={mikra} /></p>
        <p className="targum" lang="arc"><Targum text={targum} /></p>
      </div>
    </li>
  )
})
