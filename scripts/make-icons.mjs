// Draws the app icons (the scroll from the header) as PNG files in public/icons. Run: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

const BLUE = [0x1b, 0x3f, 0x94]
const LINEN = [0xff, 0xff, 0xff]
const LINE = [0xa9, 0xb1, 0xc6]
const DARK = [0x6d, 0x3f, 0x1f]
const LIGHT = [0xb9, 0x7a, 0x45]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// Everything sits inside the central circle that maskable icons keep (radius 40%)
const roundRect = (x, y, x0, y0, x1, y1, r) => {
  const dx = Math.max(x0 + r - x, 0, x - (x1 - r)), dy = Math.max(y0 + r - y, 0, y - (y1 - r))
  return x >= x0 && x <= x1 && y >= y0 && y <= y1 && dx * dx + dy * dy <= r * r
}
const nearSegment = (x, y, [ax, ay], [bx, by], w) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))) <= w / 2
}

const COLS = [[164, 218], [229, 283], [294, 348]] // the last is the first aliyah (right to left), already read
function color(x, y) {
  for (const x0 of [130, 362]) {
    if (roundRect(x, y, x0, 136, x0 + 20, 376, 10)) {
      const t = (x - x0) / 20
      return t < 0.45 ? mix(DARK, LIGHT, t / 0.45) : mix(LIGHT, DARK, (t - 0.45) / 0.55)
    }
  }
  if (x >= 150 && x <= 362 && y >= 152 && y <= 360) {
    const [r0, r1] = COLS[2]
    if (x >= r0 && x <= r1 && y >= 170 && y <= 342) {
      const s = 4 / 3
      const a = [r0 + 13, 256], b = [r0 + 24, 268], c = [r0 + 42, 242]
      if (nearSegment(x, y, a, b, 9 * s) || nearSegment(x, y, b, c, 9 * s)) return LINEN
      return BLUE
    }
    for (const [c0, c1] of COLS.slice(0, 2)) {
      if (x >= c0 && x <= c1 && y >= 170 && y <= 342 && (y - 170) % 16 < 5) return LINE
    }
    return LINEN
  }
  return BLUE
}

function png(size) {
  const k = 512 / size, S = 4
  const rows = Buffer.alloc(size * (size * 3 + 1))
  for (let py = 0; py < size; py++) {
    rows[py * (size * 3 + 1)] = 0
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0]
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const zoom = (v) => 256 + (v * k - 256) / 1.15
        const c = color(zoom(px + (sx + 0.5) / S), zoom(py + (sy + 0.5) / S))
        sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2]
      }
      const at = py * (size * 3 + 1) + 1 + px * 3
      for (let i = 0; i < 3; i++) rows[at + i] = Math.round(sum[i] / (S * S))
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body))
    return Buffer.concat([len, body, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 2 // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ])
}

const dir = new URL('../public/icons/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180], ['favicon-32.png', 32]]) {
  writeFileSync(new URL(name, dir), png(size))
  console.log(`public/icons/${name}`)
}
