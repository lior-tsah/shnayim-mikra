import { useCallback, useEffect, useRef, useState } from 'react'

/*
 * Marks look like { "5787-12": { "1": { on: true, t: 1766400000000 } } }.
 * They are always kept in this browser. When the app is opened as a claude.ai artifact they are
 * also kept in the reader's private area of the artifact's database, so devices stay in step.
 * On a conflict the newer mark wins.
 */
const KEY = 'shnayim-mikra/marks/v1'

export function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage is unavailable */ }
}

function newer(a = {}, b = {}) {
  const out = { ...a }
  for (const [n, mark] of Object.entries(b)) {
    if (mark && typeof mark.t === 'number' && (!out[n] || mark.t > out[n].t)) out[n] = { on: !!mark.on, t: mark.t }
  }
  return out
}
const same = (a = {}, b = {}) =>
  Object.keys({ ...a, ...b }).every((n) => a[n]?.t === b[n]?.t && a[n]?.on === b[n]?.on)

export function useProgress() {
  const [marks, setMarks] = useState(() => load(KEY, {}))
  const latest = useRef(marks)
  const remote = useRef(null)
  const queue = useRef(Promise.resolve())

  const commit = useCallback((next) => {
    latest.current = next
    save(KEY, next)
    setMarks(next)
  }, [])

  const push = useCallback((id) => {
    const col = remote.current
    if (!col) return
    queue.current = queue.current
      .then(() => col.doc(id).set({ marks: latest.current[id] }))
      .catch(() => { /* still kept in this browser; sent again on the next open */ })
  }, [])

  useEffect(() => {
    let stop, gone = false
    ;(async () => {
      const claude = window.claude
      if (!claude?.use) return
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')])
      const id = db && user ? await user.id() : null
      if (!id || gone) return
      const col = db.collection(`data/users/${id}`)
      stop = col.onSnapshot((snap) => {
        const stored = {}
        snap.docs.forEach((d) => { stored[d.id] = d.data()?.marks ?? {} })
        const next = { ...latest.current }
        for (const k of Object.keys(stored)) next[k] = newer(next[k], stored[k])
        commit(next)
        if (snap.metadata?.fromCache) return
        const first = !remote.current
        remote.current = col
        if (first) for (const k of Object.keys(next)) if (!same(next[k], stored[k])) push(k)
      }, () => { /* keep working from this browser */ })
    })().catch(() => {})
    return () => { gone = true; stop?.() }
  }, [commit, push])

  // Another tab of the same browser
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY) return
      latest.current = load(KEY, {})
      setMarks(latest.current)
    }
    addEventListener('storage', onStorage)
    return () => removeEventListener('storage', onStorage)
  }, [])

  const setMark = useCallback((id, n, on) => {
    const all = latest.current
    commit({ ...all, [id]: { ...all[id], [n]: { on, t: Date.now() } } })
    push(id)
  }, [commit, push])

  return [marks, setMark]
}

export const isRead = (marks, id, n) => !!marks[id]?.[n]?.on
export const readCount = (marks, r) => r.aliyot.filter((a) => isRead(marks, r.id, a.n)).length
