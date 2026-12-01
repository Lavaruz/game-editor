/**
 * Engine: membaca GameData (JSON) dan menjalankannya dengan Phaser 4.
 * Tidak pernah menulis balik ke data.
 */
import * as Phaser from 'phaser'
import { ART_KEYS, makeArt } from '../art/art'
import type { Action, GameData, GameObject, ObjectType } from '../data/schema'
import { TILE } from '../data/schema'

/** Kerapatan piksel: tekstur digambar 2x lalu kamera di-zoom 2x supaya tajam. */
const S = 2
const GRAVITY = 1300
const RUN = 190
const JUMP = 620
const VIEW_COLS = 25
const VIEW_ROWS = 15

export interface Controls { left: boolean; right: boolean; jump: boolean }
export type EngineEvent =
  | { type: 'hud'; score: number; lives: number; coinsLeft: number }
  | { type: 'win'; score: number }
  | { type: 'gameover'; score: number }

export interface RunningGame { destroy(): void }

type Thing = Phaser.Physics.Arcade.Sprite & { obj: GameObject; st: ThingState }
interface ThingState { ox: number; oy: number; dir: number; vdir: number; hopAt: number; shootAt: number; floating: boolean; gone: boolean }

const BODY: Record<ObjectType, [number, number, number, number]> = {
  // lebar, tinggi, geser-x, geser-y (dalam satuan gambar 32px)
  player: [22, 27, 5, 3],
  ground: [32, 32, 0, 0],
  enemy: [26, 22, 3, 8],
  coin: [18, 18, 7, 7],
  trap: [26, 14, 3, 17],
  door: [18, 28, 7, 4],
}

const MOVERS = ['chase', 'patrol', 'hop', 'updown'] as const

class PlayScene extends Phaser.Scene {
  private gd!: GameData
  private emit!: (e: EngineEvent) => void
  private controls!: Controls
  private player!: Thing
  private things: Thing[] = []
  private byType = new Map<ObjectType, Thing[]>()
  private staticGround = new Set<string>()
  private bullets!: Phaser.Physics.Arcade.Group
  private score = 0
  private lives = 3
  private invulnUntil = 0
  private ended = false
  private pairCooldown = new Map<string, number>()
  private keys!: Record<'left' | 'right' | 'up' | 'a' | 'd' | 'w' | 'space', Phaser.Input.Keyboard.Key>
  private jumpWasDown = false
  private coyoteUntil = 0
  private jumpBufferUntil = 0

  constructor() { super('play') }

  init(args: { data: GameData; emit: (e: EngineEvent) => void; controls: Controls }) {
    this.gd = args.data
    this.emit = args.emit
    this.controls = args.controls
    this.things = []
    this.byType = new Map()
    this.staticGround = new Set()
    this.score = 0
    this.lives = args.data.settings.lives
    this.ended = false
    this.pairCooldown = new Map()
  }

  create() {
    for (const key of ART_KEYS) if (!this.textures.exists(key)) this.textures.addCanvas(key, makeArt(key, S))
    const { cols, rows, background } = this.gd.world
    const W = cols * TILE
    const H = rows * TILE
    const cam = this.cameras.main
    cam.setZoom(S)
    cam.setBackgroundColor(background)
    cam.setBounds(0, 0, W, H)
    this.physics.world.setBounds(0, 0, W, H + TILE * 4)
    this.physics.world.setBoundsCollision(true, true, true, false)

    // Hiasan awan (tidak ikut fisika)
    // (kompensasi zoom kamera: posisi scroll awal kamera tidak nol saat di-zoom)
    const offX = 0.6 * (cam.width - cam.width / S) / 2
    const offY = 0.6 * (cam.height - cam.height / S) / 2
    for (let i = 0; i < Math.ceil(cols / 8); i++)
      this.add.image(offX + i * 8 * TILE * 0.6 + 40, offY + 40 + ((i * 37) % 70), 'cloud').setScale(2.5 / S).setScrollFactor(0.4).setAlpha(0.75)

    const groundStatic = this.physics.add.staticGroup()
    const movingGround: Thing[] = []
    const gravityThings: Thing[] = []
    const overlapThings: Thing[] = []

    for (const obj of this.gd.objects) {
      const cx = obj.x * TILE + TILE / 2
      const cy = obj.y * TILE + TILE / 2
      const moves = obj.behaviors.some((b) => (MOVERS as readonly string[]).includes(b))
      let t: Thing
      if (obj.type === 'ground' && !moves) {
        const covered = this.gd.objects.some((o) => o.type === 'ground' && o.x === obj.x && o.y === obj.y - 1 && !o.behaviors.length)
        t = groundStatic.create(cx, cy, covered ? 'dirt' : 'ground') as Thing
        t.setScale(1 / S)
        ;(t.body as Phaser.Physics.Arcade.StaticBody).setSize(TILE, TILE)
        t.refreshBody()
        this.staticGround.add(`${obj.x},${obj.y}`)
      } else {
        t = this.physics.add.sprite(cx, cy, obj.type) as Thing
        t.setScale(1 / S)
        const [w, h, ox, oy] = BODY[obj.type]
        t.body!.setSize(w * S, h * S, false)
        ;(t.body as Phaser.Physics.Arcade.Body).setOffset(ox * S, oy * S)
      }
      t.obj = obj
      const hasGravity = obj.type === 'player' || ((obj.type === 'enemy' || obj.behaviors.includes('hop')) && !obj.behaviors.includes('updown'))
      t.st = { ox: cx, oy: cy, dir: -1, vdir: -1, hopAt: 0, shootAt: 1500 + Math.random() * 1000, floating: !hasGravity, gone: false }
      if (t.body instanceof Phaser.Physics.Arcade.Body) {
        t.body.setAllowGravity(hasGravity)
        if (obj.type === 'ground') { t.body.setImmovable(true); movingGround.push(t) }
        else if (obj.type !== 'player') overlapThings.push(t)
        if (hasGravity && obj.type !== 'player') gravityThings.push(t)
        if (!hasGravity && !moves) t.body.setImmovable(true)
      }
      if (obj.type === 'player') this.player = t
      this.things.push(t)
      if (!this.byType.has(obj.type)) this.byType.set(obj.type, [])
      this.byType.get(obj.type)!.push(t)
    }

    const p = this.player
    p.setDepth(10)
    ;(p.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true).setMaxVelocity(400, 900)
    cam.startFollow(p, true, 0.12, 0.12)
    cam.setDeadzone(60, 40)

    const grounds = [groundStatic, ...movingGround]
    this.physics.add.collider(p, grounds, (_a, g) => this.touch(p, g as Thing))
    this.physics.add.collider(gravityThings, grounds)
    this.physics.add.overlap(p, overlapThings, (_a, o) => this.touch(p, o as Thing))

    // Aturan antar objek yang bukan pemain
    for (const r of this.gd.rules) {
      if (r.a === 'player' || r.b === 'player') continue
      const A = this.byType.get(r.a) ?? []
      const B = this.byType.get(r.b) ?? []
      if (A.length && B.length) this.physics.add.overlap(A, B, (x, y) => this.touch(x as Thing, y as Thing))
    }

    this.bullets = this.physics.add.group({ allowGravity: false })
    this.physics.add.overlap(p, this.bullets, (_p, b) => {
      ;(b as Phaser.Physics.Arcade.Image).disableBody(true, true)
      this.hurt()
    })
    this.physics.add.collider(this.bullets, grounds, (b) => (b as Phaser.Physics.Arcade.Image).disableBody(true, true))

    const kb = this.input.keyboard!
    const K = Phaser.Input.Keyboard.KeyCodes
    this.keys = {
      left: kb.addKey(K.LEFT), right: kb.addKey(K.RIGHT), up: kb.addKey(K.UP),
      a: kb.addKey(K.A), d: kb.addKey(K.D), w: kb.addKey(K.W), space: kb.addKey(K.SPACE),
    }
    this.hud()
  }

  private countCoins() {
    return this.things.filter((t) => !t.st.gone && t.obj.behaviors.includes('addScore')).length
  }

  private hud() {
    this.emit({ type: 'hud', score: this.score, lives: this.lives, coinsLeft: this.countCoins() })
  }

  private remove(t: Thing) {
    if (t.st.gone) return
    t.st.gone = true
    t.disableBody(false, false)
    this.tweens.add({ targets: t, alpha: 0, scale: t.scale * 1.4, y: t.y - 8, duration: 180, onComplete: () => t.setVisible(false) })
  }

  /** Dua benda bersentuhan: jalankan perilaku dan aturan kalimat. */
  private touch(a: Thing, b: Thing) {
    if (this.ended || a.st.gone || b.st.gone) return
    const now = this.time.now
    if (a === this.player) {
      // Injak musuh dari atas = musuh kalah
      const pb = a.body as Phaser.Physics.Arcade.Body
      const bb = b.body as Phaser.Physics.Arcade.Body
      if (b.obj.type === 'enemy' && pb.velocity.y > 0 && pb.bottom <= bb.top + 10) {
        this.remove(b)
        pb.setVelocityY(-JUMP * 0.6)
        return
      }
      const bh = b.obj.behaviors
      if (bh.includes('addScore')) { this.score++; this.remove(b) }
      if (bh.includes('addLife')) { this.lives++; this.remove(b) }
      if (bh.includes('lose')) this.hurt()
    }
    const key = a.obj.id < b.obj.id ? `${a.obj.id}|${b.obj.id}` : `${b.obj.id}|${a.obj.id}`
    if ((this.pairCooldown.get(key) ?? 0) > now) { this.hud(); return }
    for (const r of this.gd.rules) {
      let target: Thing | null = null
      if (r.a === a.obj.type && r.b === b.obj.type) target = b
      else if (r.a === b.obj.type && r.b === a.obj.type) target = a
      if (!target) continue
      this.pairCooldown.set(key, now + 1000)
      this.act(r.then, target)
      if (this.ended) return
    }
    this.hud()
  }

  private act(action: Action, target: Thing) {
    switch (action) {
      case 'win': return this.finish(true)
      case 'lose': return this.hurt()
      case 'addScore': this.score++; break
      case 'addLife': this.lives++; break
      case 'remove': if (target !== this.player) this.remove(target); break
    }
  }

  private hurt() {
    if (this.ended || this.time.now < this.invulnUntil) return
    this.lives--
    this.cameras.main.shake(150, 0.004)
    if (this.lives <= 0) { this.hud(); return this.finish(false) }
    const p = this.player
    p.setPosition(p.st.ox, p.st.oy)
    p.setVelocity(0, 0)
    this.invulnUntil = this.time.now + 1500
    this.tweens.add({ targets: p, alpha: 0.3, yoyo: true, repeat: 5, duration: 120, onComplete: () => p.setAlpha(1) })
    this.hud()
  }

  private finish(win: boolean) {
    if (this.ended) return
    this.ended = true
    this.physics.pause()
    this.emit(win ? { type: 'win', score: this.score } : { type: 'gameover', score: this.score })
  }

  private shoot(from: Thing) {
    const p = this.player
    const dir = p.x < from.x ? -1 : 1
    const b = this.bullets.get(from.x + dir * 10, from.y - 2, 'bullet') as Phaser.Physics.Arcade.Image | null
    if (!b) return
    b.enableBody(true, from.x + dir * 10, from.y - 2, true, true)
    b.setScale(1 / S)
    ;(b.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setSize(10 * S, 10 * S)
    b.setVelocity(dir * 180, 0)
    this.time.delayedCall(4000, () => b.active && b.disableBody(true, true))
  }

  update(time: number) {
    if (this.ended) return
    const p = this.player
    const pb = p.body as Phaser.Physics.Arcade.Body
    const k = this.keys
    const left = k.left.isDown || k.a.isDown || this.controls.left
    const right = k.right.isDown || k.d.isDown || this.controls.right
    const jumpDown = k.up.isDown || k.w.isDown || k.space.isDown || this.controls.jump
    const onFloor = pb.blocked.down || pb.touching.down
    if (onFloor) this.coyoteUntil = time + 100
    if (jumpDown && !this.jumpWasDown) this.jumpBufferUntil = time + 120
    this.jumpWasDown = jumpDown

    pb.setVelocityX(left === right ? 0 : left ? -RUN : RUN)
    if (left !== right) p.setFlipX(left)
    if (this.jumpBufferUntil > time && this.coyoteUntil > time) {
      pb.setVelocityY(-JUMP)
      this.jumpBufferUntil = 0
      this.coyoteUntil = 0
    }
    if (!jumpDown && pb.velocity.y < -200) pb.setVelocityY(-200) // lompat pendek kalau tombol dilepas cepat

    if (p.y > this.gd.world.rows * TILE + TILE) this.hurt()

    for (const t of this.things) {
      if (t === p || t.st.gone || !(t.body instanceof Phaser.Physics.Arcade.Body)) continue
      this.behave(t, time)
    }
  }

  private behave(t: Thing, time: number) {
    const body = t.body as Phaser.Physics.Arcade.Body
    const b = t.obj.behaviors
    const st = t.st
    const p = this.player
    const dx = p.x - t.x
    const dy = p.y - t.y
    const near = Math.abs(dx) < TILE * 8 && Math.abs(dy) < TILE * 5
    let vx: number | null = null
    let vy: number | null = null

    if (b.includes('patrol')) {
      const speed = 60
      if (st.floating) {
        if (t.x < st.ox - TILE * 3) st.dir = 1
        if (t.x > st.ox + TILE * 3) st.dir = -1
      } else {
        if (body.blocked.left) st.dir = 1
        if (body.blocked.right) st.dir = -1
        if (body.blocked.down) {
          const aheadX = Math.floor((body.center.x + st.dir * (body.halfWidth + 2)) / TILE)
          const belowY = Math.floor((body.bottom + 2) / TILE)
          if (!this.staticGround.has(`${aheadX},${belowY}`)) st.dir *= -1
        }
      }
      vx = st.dir * speed
    }
    if (b.includes('chase') && near) {
      const speed = 75
      vx = Math.abs(dx) > 4 ? Math.sign(dx) * speed : 0
      if (st.floating && !b.includes('updown')) vy = Math.abs(dy) > 4 ? Math.sign(dy) * speed : 0
    } else if (b.includes('chase') && !b.includes('patrol')) {
      vx = 0
      if (st.floating && !b.includes('updown')) vy = 0
    }
    if (b.includes('updown')) {
      if (t.y < st.oy - TILE * 2) st.vdir = 1
      else if (t.y > st.oy + TILE * 2) st.vdir = -1
      vy = st.vdir * 50
    }
    if (vx !== null) body.setVelocityX(vx)
    if (vy !== null) body.setVelocityY(vy)
    if (vx !== null && vx !== 0) t.setFlipX(vx > 0)

    if (b.includes('hop') && body.blocked.down && time > st.hopAt) {
      body.setVelocityY(-420)
      st.hopAt = time + 700
    }
    if (b.includes('shoot') && time > st.shootAt) {
      st.shootAt = time + 2000
      if (Math.abs(dx) < TILE * 12 && Math.abs(dy) < TILE * 6) this.shoot(t)
    }
    if (t.y > this.gd.world.rows * TILE + TILE * 2) this.remove(t)
  }
}

export function runGame(parent: HTMLElement, data: GameData, emit: (e: EngineEvent) => void, controls: Controls): RunningGame {
  const width = Math.min(data.world.cols, VIEW_COLS) * TILE * S
  const height = Math.min(data.world.rows, VIEW_ROWS) * TILE * S
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width,
    height,
    backgroundColor: data.world.background,
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, debug: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 3 },
    banner: false,
    audio: { noAudio: true },
    scene: [],
  })
  game.scene.add('play', PlayScene, true, { data, emit, controls })
  if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game
  return { destroy: () => game.destroy(true) }
}
