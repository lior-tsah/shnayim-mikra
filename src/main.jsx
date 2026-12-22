import { createRoot } from 'react-dom/client'
import { App } from './App.jsx'
import './style.css'

createRoot(document.getElementById('root')).render(<App />)

// Offline use and installing to the home screen. Some hosts (such as a sandboxed frame) refuse it; the app works without.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
}
