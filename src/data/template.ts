import type { GameData, GameObject, ObjectType } from './schema'
import { DEFAULT_BEHAVIORS } from './labels'
import { SCHEMA_VERSION } from './schema'

/** Template platformer yang langsung bisa dimainkan. */
export function platformerTemplate(): GameData {
  const cols = 60
  const rows = 15
  const objects: GameObject[] = []
  let n = 0
  const add = (type: ObjectType, x: number, y: number, behaviors = DEFAULT_BEHAVIORS[type]) =>
    objects.push({ id: `t${n++}`, type, x, y, behaviors: [...behaviors] })

  // Tanah dasar (2 baris) dengan dua jurang
  const gaps = new Set([18, 19, 20, 37, 38])
  for (let x = 0; x < cols; x++) {
    if (gaps.has(x)) continue
    add('ground', x, rows - 2)
    add('ground', x, rows - 1)
  }
  // Panggung melayang
  for (const [x0, len, y] of [[8, 4, 9], [14, 3, 6], [24, 5, 9], [31, 3, 6], [44, 4, 9], [50, 3, 7]] as const)
    for (let x = x0; x < x0 + len; x++) add('ground', x, y)
  // Panggung yang bergerak naik-turun di atas jurang kedua
  add('ground', 37, 10, ['updown'])
  add('ground', 38, 10, ['updown'])

  add('player', 2, rows - 3)
  // Koin
  for (const [x, y] of [[5, 11], [6, 11], [9, 8], [10, 8], [11, 8], [15, 5], [16, 5], [19, 9], [25, 8], [27, 8], [32, 5], [45, 8], [46, 8], [51, 6]])
    add('coin', x, y)
  add('coin', 33, 5, ['addLife']) // koin spesial: nambah nyawa
  // Musuh
  add('enemy', 12, rows - 3)
  add('enemy', 27, rows - 3)
  add('enemy', 46, rows - 3, ['chase', 'lose'])
  add('enemy', 53, rows - 3, ['hop', 'lose'])
  // Jebakan
  add('trap', 29, rows - 3)
  add('trap', 41, rows - 3)
  // Pintu keluar
  add('door', 57, rows - 3)

  return {
    version: SCHEMA_VERSION,
    title: 'Petualangan Pertamaku',
    world: { cols, rows, background: '#8fd3ff' },
    settings: { lives: 3 },
    objects,
    rules: [{ id: 'r0', a: 'player', b: 'door', then: 'win' }],
  }
}
