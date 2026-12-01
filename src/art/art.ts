/** Gambar buatan sendiri (Canvas 2D). Dipakai bersama oleh engine Phaser dan editor. */
import type { ObjectType } from '../data/schema'

export const ART_SIZE = 32

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}

function eyes(c: CanvasRenderingContext2D, y: number, angry = false) {
  c.fillStyle = '#fff'
  c.beginPath(); c.arc(11, y, 4.5, 0, Math.PI * 2); c.arc(21, y, 4.5, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#1b1b2f'
  c.beginPath(); c.arc(12, y + 1, 2.2, 0, Math.PI * 2); c.arc(22, y + 1, 2.2, 0, Math.PI * 2); c.fill()
  if (angry) {
    c.strokeStyle = '#1b1b2f'; c.lineWidth = 2.5; c.lineCap = 'round'
    c.beginPath(); c.moveTo(6, y - 7); c.lineTo(14, y - 4); c.moveTo(26, y - 7); c.lineTo(18, y - 4); c.stroke()
  }
}

const painters: Record<ObjectType | 'dirt' | 'bullet' | 'cloud', (c: CanvasRenderingContext2D) => void> = {
  player(c) {
    c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, 4, 28, 24, 4, 2); c.fill()
    c.fillStyle = '#2f6fe4'; rr(c, 4, 3, 24, 27, 8); c.fill()
    c.fillStyle = '#5b92f5'; rr(c, 7, 5, 18, 8, 5); c.fill()
    eyes(c, 14)
    c.strokeStyle = '#1b1b2f'; c.lineWidth = 2; c.lineCap = 'round'
    c.beginPath(); c.arc(16, 20, 4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke()
  },
  ground(c) {
    c.fillStyle = '#9a5b34'; c.fillRect(0, 0, 32, 32)
    c.fillStyle = '#82492a'
    for (const [x, y] of [[6, 14], [20, 20], [10, 25], [25, 11]]) { c.beginPath(); c.arc(x, y, 2.5, 0, Math.PI * 2); c.fill() }
    c.fillStyle = '#46b04a'; c.fillRect(0, 0, 32, 9)
    c.fillStyle = '#6bd16b'; c.fillRect(0, 0, 32, 3)
    c.fillStyle = '#46b04a'
    for (let x = 2; x < 32; x += 8) { c.beginPath(); c.arc(x + 2, 9, 3, 0, Math.PI); c.fill() }
  },
  dirt(c) {
    c.fillStyle = '#9a5b34'; c.fillRect(0, 0, 32, 32)
    c.fillStyle = '#82492a'
    for (const [x, y] of [[6, 8], [20, 14], [10, 25], [26, 26], [24, 4]]) { c.beginPath(); c.arc(x, y, 2.5, 0, Math.PI * 2); c.fill() }
  },
  enemy(c) {
    c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, 4, 28, 24, 4, 2); c.fill()
    c.fillStyle = '#e0453a'
    c.beginPath(); c.moveTo(3, 30); c.lineTo(3, 16); c.arc(16, 16, 13, Math.PI, 0); c.lineTo(29, 30)
    for (let x = 29; x > 3; x -= 6.5) { c.lineTo(x - 3.25, 26); c.lineTo(x - 6.5, 30) }
    c.fill()
    eyes(c, 16, true)
  },
  coin(c) {
    c.fillStyle = '#c98a00'; c.beginPath(); c.arc(16, 16, 11, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffc928'; c.beginPath(); c.arc(16, 16, 9, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#fff1a8'; rr(c, 14, 10, 4, 12, 2); c.fill()
  },
  trap(c) {
    c.fillStyle = '#5c6470'; c.fillRect(1, 26, 30, 6)
    for (let i = 0; i < 4; i++) {
      const x = 1 + i * 7.5
      c.fillStyle = '#c7ccd4'; c.beginPath(); c.moveTo(x, 26); c.lineTo(x + 3.75, 10); c.lineTo(x + 7.5, 26); c.fill()
      c.fillStyle = '#eef1f5'; c.beginPath(); c.moveTo(x + 3.75, 10); c.lineTo(x + 3.75, 26); c.lineTo(x + 1.5, 26); c.fill()
    }
  },
  door(c) {
    c.fillStyle = "#5a3a1e"; c.beginPath(); c.roundRect(4, 1, 24, 31, [12, 12, 0, 0]); c.fill()
    c.fillStyle = '#8b5a2b'; c.beginPath(); c.roundRect(7, 4, 18, 28, [9, 9, 0, 0]); c.fill()
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(21, 19, 2.2, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffe680'; c.beginPath(); c.moveTo(16, 8); c.lineTo(17.5, 11); c.lineTo(20.5, 11.3); c.lineTo(18.2, 13.3); c.lineTo(19, 16.3)
    c.lineTo(16, 14.6); c.lineTo(13, 16.3); c.lineTo(13.8, 13.3); c.lineTo(11.5, 11.3); c.lineTo(14.5, 11); c.fill()
  },
  bullet(c) {
    c.fillStyle = '#7a1d16'; c.beginPath(); c.arc(16, 16, 6, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ff7a59'; c.beginPath(); c.arc(16, 16, 4, 0, Math.PI * 2); c.fill()
  },
  cloud(c) {
    c.fillStyle = '#ffffff'
    c.beginPath(); c.arc(9, 20, 7, 0, Math.PI * 2); c.arc(17, 15, 9, 0, Math.PI * 2); c.arc(25, 20, 6, 0, Math.PI * 2); c.fill()
    c.fillRect(9, 20, 16, 7)
  },
}

export type ArtKey = keyof typeof painters
export const ART_KEYS = Object.keys(painters) as ArtKey[]

const cache = new Map<string, HTMLCanvasElement>()

/** Kanvas baru berisi gambar (scale untuk tampilan tajam di layar HP). */
export function makeArt(key: ArtKey, scale = 1): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = ART_SIZE * scale
  cv.height = ART_SIZE * scale
  const c = cv.getContext('2d')!
  c.scale(scale, scale)
  painters[key](c)
  return cv
}

/** Data URL untuk dipakai di <img> editor. */
export function artUrl(key: ArtKey): string {
  const k = `url:${key}`
  if (!cache.has(k)) cache.set(k, makeArt(key, 3))
  return cache.get(k)!.toDataURL()
}
