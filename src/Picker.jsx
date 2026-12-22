import { useEffect, useRef, useState } from 'react'
import { BOOKS, BOOK_NAMES, readingsOfYear, shortDateText, yearText } from './calendar.js'
import { readCount } from './progress.js'

export function Picker({ israel, setIsrael, reading, current, marks, onPick, onClose }) {
  const ref = useRef(null)
  const [year, setYear] = useState(reading.hyear)
  useEffect(() => {
    ref.current.showModal()
    ref.current.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' })
  }, [])
  const list = readingsOfYear(year, israel)

  return (
    <dialog ref={ref} aria-label="בחירת פרשה" onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="sheet">
        <header>
          <button className="quiet" onClick={() => setYear(year - 1)}>שנה קודמת</button>
          <h2>{yearText(year)}</h2>
          <button className="quiet" onClick={() => setYear(year + 1)}>שנה הבאה</button>
        </header>
        <div className="list">
          {BOOKS.map((book) => (
            <section key={book}>
              <h3>{BOOK_NAMES[book]}</h3>
              <ul>
                {list.filter((r) => r.book === book).map((r) => {
                  const done = readCount(marks, r)
                  return (
                    <li key={r.id}>
                      <button className="pick" aria-current={r.id === reading.id ? 'true' : undefined}
                        onClick={() => { onPick(r); ref.current.close() }}>
                        <span>{r.plain}{r.id === current.id && <small> השבוע</small>}</span>
                        <span className="when">{shortDateText(r.date)}</span>
                        <span className="meter" role="img" aria-label={`${done} מתוך 7 עליות נקראו`}>
                          <i style={{ width: `${(done / 7) * 100}%` }} />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
        <footer>
          <fieldset>
            <legend>לוח הקריאה</legend>
            <label><input type="radio" name="place" checked={israel} onChange={() => setIsrael(true)} />ארץ ישראל</label>
            <label><input type="radio" name="place" checked={!israel} onChange={() => setIsrael(false)} />חו״ל</label>
          </fieldset>
          <button className="main" onClick={() => ref.current.close()}>סגירה</button>
        </footer>
      </div>
    </dialog>
  )
}
