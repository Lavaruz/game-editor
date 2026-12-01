import type { Action, Behavior, ObjectType } from './schema'

/** Semua teks yang dilihat user: bahasa sehari-hari, tanpa istilah teknis. */
export const OBJECT_LABEL: Record<ObjectType, string> = {
  player: 'Pemain',
  ground: 'Tanah',
  enemy: 'Musuh',
  coin: 'Koin',
  trap: 'Jebakan',
  door: 'Pintu',
}

export const BEHAVIOR_LABEL: Record<Behavior, string> = {
  chase: 'Ngejar pemain',
  patrol: 'Patroli bolak-balik',
  shoot: 'Nembak',
  hop: 'Lompat-lompat',
  updown: 'Gerak naik-turun',
  addScore: 'Nambah skor',
  addLife: 'Nambah nyawa',
  lose: 'Bikin kalah',
}

export const BEHAVIOR_HINT: Record<Behavior, string> = {
  chase: 'Mendekati pemain kalau pemain ada di dekatnya',
  patrol: 'Jalan bolak-balik, berbalik di tembok atau pinggir jurang',
  shoot: 'Menembak bola api ke arah pemain',
  hop: 'Melompat terus-menerus',
  updown: 'Melayang naik lalu turun',
  addScore: 'Kalau disentuh pemain: skor +1, lalu hilang',
  addLife: 'Kalau disentuh pemain: nyawa +1, lalu hilang',
  lose: 'Kalau disentuh pemain: nyawa pemain berkurang',
}

export const ACTION_LABEL: Record<Action, string> = {
  win: 'menang',
  lose: 'kalah (nyawa berkurang)',
  addScore: 'skor bertambah',
  addLife: 'nyawa bertambah',
  remove: 'yang disentuh hilang',
}

/** Perilaku awal untuk objek yang baru ditaruh. */
export const DEFAULT_BEHAVIORS: Record<ObjectType, Behavior[]> = {
  player: [],
  ground: [],
  enemy: ['patrol', 'lose'],
  coin: ['addScore'],
  trap: ['lose'],
  door: [],
}
