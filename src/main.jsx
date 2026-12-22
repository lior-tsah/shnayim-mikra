import { createRoot } from 'react-dom/client'
import { App } from './App.jsx'
import './style.css'

createRoot(document.getElementById('root')).render(<App />)

// Offline use and installing to the home screen. Some hosts (such as a sandboxed frame) refuse it; the app works without.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
}

// In development, remove a worker left by a production build served on the same address (npm run preview, a copy of
// dist). It would keep answering with that build's cached files, and dev has no sw.js to replace it with.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(async (regs) => {
    if (!regs.length) return
    await Promise.all(regs.map((r) => r.unregister()))
    for (const key of await caches.keys()) if (key.startsWith('shell-')) await caches.delete(key)
    if (navigator.serviceWorker.controller) location.reload()
  }).catch(() => {})
}
