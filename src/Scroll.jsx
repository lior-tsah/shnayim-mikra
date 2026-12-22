import { isRead } from './progress.js'

export const NAMES = ['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי']

/** The portion as an open scroll: one column per aliyah, as wide as the aliyah is long. */
export function Scroll({ reading, marks, selected, onSelect }) {
  return (
    <nav className="scroll-wrap" aria-label="עליות">
      <span className="roller" aria-hidden="true" />
      <ol className="columns">
        {reading.aliyot.map((a) => {
          const read = isRead(marks, reading.id, a.n)
          return (
            <li key={a.n} style={{ flexGrow: a.count }}>
              <button
                className={read ? 'col read' : 'col'}
                aria-current={a.n === selected ? 'true' : undefined}
                aria-label={`${NAMES[a.n]}, ${a.count} פסוקים${read ? ', נקרא' : ''}`}
                onClick={() => onSelect(a.n)}
              >
                <span className="lines">{read && <Check />}</span>
                <span className="name">{NAMES[a.n]}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <span className="roller" aria-hidden="true" />
    </nav>
  )
}

export const Check = () => (
  <svg className="check" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
