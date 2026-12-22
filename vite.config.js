import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Writes dist/sw.js from src/sw.js, with the list of this build's files to cache for offline use
function serviceWorker() {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle)
      const icons = readdirSync('public/icons').map((f) => `icons/${f}`)
      const shell = [...new Set(['./', 'index.html', 'manifest.webmanifest', ...icons, ...built])]
      const books = readdirSync('public/data').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
      const version = createHash('sha256').update(shell.join('\n')).digest('hex').slice(0, 12)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const VERSION = ${JSON.stringify(version)}\nconst SHELL = ${JSON.stringify(shell)}\n` +
          `const BOOKS = ${JSON.stringify(books)}\n${readFileSync('src/sw.js', 'utf8')}`,
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  build: { modulePreload: false, assetsInlineLimit: 0 },
})
