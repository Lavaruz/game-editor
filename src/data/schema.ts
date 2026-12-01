/**
 * Skema data game. Editor HANYA menulis data ini; engine (Phaser) HANYA membacanya.
 * Semua posisi memakai satuan kotak grid (bukan piksel).
 */

export const SCHEMA_VERSION = 1
export const TILE = 32 // ukuran satu kotak grid dalam piksel (hanya dipakai engine/kanvas)

export const OBJECT_TYPES = ['player', 'ground', 'enemy', 'coin', 'trap', 'door'] as const
export type ObjectType = (typeof OBJECT_TYPES)[number]

export const BEHAVIORS = [
  'chase', // ngejar pemain
  'patrol', // patroli bolak-balik
  'shoot', // nembak ke arah pemain
  'hop', // lompat-lompat
  'updown', // bergerak naik-turun
  'addScore', // kalau disentuh pemain: skor +1 lalu hilang
  'addLife', // kalau disentuh pemain: nyawa +1 lalu hilang
  'lose', // kalau disentuh pemain: pemain kalah (nyawa -1)
] as const
export type Behavior = (typeof BEHAVIORS)[number]

export const ACTIONS = ['win', 'lose', 'addScore', 'addLife', 'remove'] as const
export type Action = (typeof ACTIONS)[number]

export interface GameObject {
  id: string
  type: ObjectType
  x: number // kolom grid, 0 = paling kiri
  y: number // baris grid, 0 = paling atas
  behaviors: Behavior[]
}

/** "Kalau [a] nyentuh [b], maka [then]" */
export interface Rule {
  id: string
  a: ObjectType
  b: ObjectType
  then: Action
}

export interface GameData {
  version: typeof SCHEMA_VERSION
  title: string
  world: { cols: number; rows: number; background: string }
  settings: { lives: number }
  objects: GameObject[]
  rules: Rule[]
}

export const LIMITS = { minCols: 20, maxCols: 200, minRows: 10, maxRows: 40, maxObjects: 1500, maxRules: 30, maxLives: 9 }

/** Validasi ketat: mengembalikan daftar masalah (kosong = valid). Dipakai untuk data dari URL, penyimpanan, dan AI. */
export function validateGame(input: unknown): string[] {
  const errs: string[] = []
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
  const isInt = (v: unknown) => typeof v === 'number' && Number.isInteger(v)
  if (!isObj(input)) return ['data bukan objek']
  if (input.version !== SCHEMA_VERSION) errs.push('versi tidak dikenal')
  if (typeof input.title !== 'string' || input.title.length > 60) errs.push('judul tidak valid')
  const w = input.world
  if (!isObj(w)) errs.push('world hilang')
  else {
    if (!isInt(w.cols) || (w.cols as number) < LIMITS.minCols || (w.cols as number) > LIMITS.maxCols) errs.push('lebar dunia tidak valid')
    if (!isInt(w.rows) || (w.rows as number) < LIMITS.minRows || (w.rows as number) > LIMITS.maxRows) errs.push('tinggi dunia tidak valid')
    if (typeof w.background !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(w.background)) errs.push('warna latar tidak valid')
  }
  const s = input.settings
  if (!isObj(s) || !isInt(s.lives) || (s.lives as number) < 1 || (s.lives as number) > LIMITS.maxLives) errs.push('jumlah nyawa tidak valid')
  if (!Array.isArray(input.objects) || input.objects.length > LIMITS.maxObjects) errs.push('daftar objek tidak valid')
  else {
    const ids = new Set<string>()
    const cols = isObj(w) ? (w.cols as number) : 0
    const rows = isObj(w) ? (w.rows as number) : 0
    let players = 0
    input.objects.forEach((o, i) => {
      if (!isObj(o)) return errs.push(`objek #${i} rusak`)
      if (typeof o.id !== 'string' || ids.has(o.id)) errs.push(`objek #${i}: id ganda/kosong`)
      else ids.add(o.id)
      if (!OBJECT_TYPES.includes(o.type as ObjectType)) errs.push(`objek #${i}: jenis tidak dikenal`)
      if (o.type === 'player') players++
      if (!isInt(o.x) || !isInt(o.y) || (o.x as number) < 0 || (o.y as number) < 0 || (o.x as number) >= cols || (o.y as number) >= rows)
        errs.push(`objek #${i}: posisi di luar dunia`)
      if (!Array.isArray(o.behaviors) || o.behaviors.some((b) => !BEHAVIORS.includes(b as Behavior)))
        errs.push(`objek #${i}: perilaku tidak dikenal`)
    })
    if (players !== 1) errs.push('harus ada tepat satu pemain')
  }
  if (!Array.isArray(input.rules) || input.rules.length > LIMITS.maxRules) errs.push('daftar aturan tidak valid')
  else
    input.rules.forEach((r, i) => {
      if (!isObj(r) || typeof r.id !== 'string') return errs.push(`aturan #${i} rusak`)
      if (!OBJECT_TYPES.includes(r.a as ObjectType) || !OBJECT_TYPES.includes(r.b as ObjectType) || !ACTIONS.includes(r.then as Action))
        errs.push(`aturan #${i} tidak dikenal`)
    })
  return errs
}

let counter = 0
export const newId = (prefix = 'o') => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`
