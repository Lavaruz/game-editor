/** Operasi murni pada GameData. Editor hanya mengubah data lewat fungsi-fungsi ini. */
import type { Behavior, GameData, GameObject, ObjectType } from '../data/schema'
import { newId } from '../data/schema'
import { DEFAULT_BEHAVIORS } from '../data/labels'

export const objAt = (d: GameData, x: number, y: number) => d.objects.find((o) => o.x === x && o.y === y)
export const inWorld = (d: GameData, x: number, y: number) => x >= 0 && y >= 0 && x < d.world.cols && y < d.world.rows

export function place(d: GameData, type: ObjectType, x: number, y: number): { data: GameData; id: string | null } {
  if (!inWorld(d, x, y) || objAt(d, x, y)) return { data: d, id: null }
  if (type === 'player') {
    const p = d.objects.find((o) => o.type === 'player')
    if (p) return { data: moveObj(d, p.id, x, y), id: p.id }
  }
  const o: GameObject = { id: newId(), type, x, y, behaviors: [...DEFAULT_BEHAVIORS[type]] }
  return { data: { ...d, objects: [...d.objects, o] }, id: o.id }
}

export function moveObj(d: GameData, id: string, x: number, y: number): GameData {
  if (!inWorld(d, x, y)) return d
  const other = objAt(d, x, y)
  if (other && other.id !== id) return d
  return { ...d, objects: d.objects.map((o) => (o.id === id ? { ...o, x, y } : o)) }
}

/** Pemain tidak boleh dihapus (game selalu butuh pemain). */
export function removeObj(d: GameData, id: string): GameData {
  const o = d.objects.find((x) => x.id === id)
  if (!o || o.type === 'player') return d
  return { ...d, objects: d.objects.filter((x) => x.id !== id) }
}

export function toggleBehavior(d: GameData, id: string, b: Behavior): GameData {
  return {
    ...d,
    objects: d.objects.map((o) =>
      o.id !== id ? o : { ...o, behaviors: o.behaviors.includes(b) ? o.behaviors.filter((x) => x !== b) : [...o.behaviors, b] },
    ),
  }
}

export function setCols(d: GameData, cols: number): GameData {
  return { ...d, world: { ...d.world, cols }, objects: d.objects.filter((o) => o.x < cols || o.type === 'player') }
}
