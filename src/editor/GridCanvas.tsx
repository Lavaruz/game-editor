import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ArtKey } from '../art/art'
import { makeArt } from '../art/art'
import type { GameData, ObjectType } from '../data/schema'
import { moveObj, objAt, place, removeObj } from './ops'

export type Tool = 'move' | 'erase' | ObjectType

interface Props {
  data: GameData
  tool: Tool
  selectedId: string | null
  onSelect(id: string | null): void
  begin(): void
  preview(d: GameData): void
  end(): void
  onHint(text: string): void
}

const artCache = new Map<string, HTMLCanvasElement>()
const art = (k: ArtKey) => {
  if (!artCache.has(k)) artCache.set(k, makeArt(k, 3))
  return artCache.get(k)!
}

type Drag =
  | { kind: 'move'; id: string; moved: boolean }
  | { kind: 'paint'; type: ObjectType }
  | { kind: 'erase' }
  | { kind: 'pan'; startX: number; startScroll: number; pointerX: number }

/** Kanvas grid tempat menaruh, menggeser, dan menghapus objek. */
export function GridCanvas({ data, tool, selectedId, onSelect, begin, preview, end, onHint }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const cur = useRef(data)
  useLayoutEffect(() => { cur.current = data }, [data])
  const drag = useRef<Drag | null>(null)
  const [cell, setCell] = useState(32)
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null)
  const { cols, rows } = data.world

  // Ukuran kotak menyesuaikan tinggi layar
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const h = el.clientHeight - 4 // sisakan ruang untuk scrollbar
      // Muat tinggi level, tapi di layar sempit (HP) jangan terlalu besar supaya lebih banyak kolom terlihat
      const byWidth = Math.max(28, Math.floor(el.clientWidth / 14))
      setCell(Math.max(18, Math.min(48, Math.floor(h / rows), byWidth)))
    })
    ro.observe(el)
    el.scrollTop = el.scrollHeight // tanah biasanya di bawah: tampilkan bagian bawah dulu
    return () => ro.disconnect()
  }, [rows])

  // Gambar ulang setiap data / pilihan berubah
  useEffect(() => {
    const c = cv.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = cols * cell * dpr
    c.height = rows * cell * dpr
    c.style.width = `${cols * cell}px`
    c.style.height = `${rows * cell}px`
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = data.world.background
    g.fillRect(0, 0, cols * cell, rows * cell)
    g.strokeStyle = 'rgba(255,255,255,.45)'
    g.lineWidth = 1
    g.beginPath()
    for (let x = 0; x <= cols; x++) { g.moveTo(x * cell + 0.5, 0); g.lineTo(x * cell + 0.5, rows * cell) }
    for (let y = 0; y <= rows; y++) { g.moveTo(0, y * cell + 0.5); g.lineTo(cols * cell, y * cell + 0.5) }
    g.stroke()
    const groundAt = new Set(data.objects.filter((o) => o.type === 'ground').map((o) => `${o.x},${o.y}`))
    for (const o of data.objects) {
      const key: ArtKey = o.type === 'ground' && groundAt.has(`${o.x},${o.y - 1}`) ? 'dirt' : o.type
      g.drawImage(art(key), o.x * cell, o.y * cell, cell, cell)
      if (o.behaviors.some((b) => b === 'chase' || b === 'patrol' || b === 'updown' || b === 'hop' || b === 'shoot')) {
        g.fillStyle = '#ff7a1a'
        g.beginPath(); g.arc(o.x * cell + cell - 5, o.y * cell + 5, 3.5, 0, Math.PI * 2); g.fill()
      }
    }
    if (hover && tool !== 'move' && !objAt(data, hover.x, hover.y)) {
      if (tool === 'erase') { /* tidak ada pratinjau */ } else {
        g.globalAlpha = 0.45
        g.drawImage(art(tool), hover.x * cell, hover.y * cell, cell, cell)
        g.globalAlpha = 1
      }
    }
    if (hover) {
      g.strokeStyle = tool === 'erase' ? '#e0453a' : 'rgba(31,34,53,.55)'
      g.lineWidth = 2
      g.strokeRect(hover.x * cell + 1, hover.y * cell + 1, cell - 2, cell - 2)
    }
    const sel = data.objects.find((o) => o.id === selectedId)
    if (sel) {
      g.strokeStyle = '#ff7a1a'
      g.lineWidth = 3
      g.setLineDash([6, 4])
      g.strokeRect(sel.x * cell + 1.5, sel.y * cell + 1.5, cell - 3, cell - 3)
      g.setLineDash([])
    }
  }, [data, cell, cols, rows, selectedId, hover, tool])

  const cellOf = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect()
    return { x: Math.floor((e.clientX - r.left) / cell), y: Math.floor((e.clientY - r.top) / cell) }
  }

  const eraseAt = (x: number, y: number) => {
    const o = objAt(cur.current, x, y)
    if (!o) return
    if (o.type === 'player') return onHint('Pemain tidak bisa dihapus, tapi bisa digeser.')
    const next = removeObj(cur.current, o.id)
    cur.current = next
    preview(next)
    if (o.id === selectedId) onSelect(null)
  }

  const paintAt = (type: ObjectType, x: number, y: number) => {
    const r = place(cur.current, type, x, y)
    if (r.id) { cur.current = r.data; preview(r.data); onSelect(r.id) }
  }

  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    const { x, y } = cellOf(e)
    const o = objAt(cur.current, x, y)
    cv.current!.setPointerCapture(e.pointerId)
    if (tool === 'erase') {
      begin(); drag.current = { kind: 'erase' }; eraseAt(x, y); return
    }
    if (tool === 'move') {
      if (o) { onSelect(o.id); begin(); drag.current = { kind: 'move', id: o.id, moved: false } }
      else { onSelect(null); drag.current = { kind: 'pan', startX: e.clientX, startScroll: wrap.current!.scrollLeft, pointerX: e.clientX } }
      return
    }
    // Alat objek: kotak kosong = taruh (bisa diseret seperti kuas); kotak terisi = pilih & seret
    if (o) { onSelect(o.id); begin(); drag.current = { kind: 'move', id: o.id, moved: false }; return }
    begin()
    drag.current = { kind: 'paint', type: tool }
    paintAt(tool, x, y)
  }

  const onMove = (e: React.PointerEvent) => {
    const { x, y } = cellOf(e)
    if (e.pointerType === 'mouse') setHover((h) => (h && h.x === x && h.y === y ? h : { x, y }))
    const d = drag.current
    if (!d) return
    if (d.kind === 'pan') { wrap.current!.scrollLeft = d.startScroll - (e.clientX - d.startX); return }
    if (d.kind === 'erase') return eraseAt(x, y)
    if (d.kind === 'paint') { if (d.type !== 'player' && d.type !== 'door') paintAt(d.type, x, y); return }
    const o = cur.current.objects.find((q) => q.id === d.id)
    if (o && (o.x !== x || o.y !== y)) {
      const next = moveObj(cur.current, d.id, x, y)
      if (next !== cur.current) { cur.current = next; preview(next); d.moved = true }
    }
  }

  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (d && d.kind !== 'pan') end()
  }

  return (
    <div className="grid-wrap" ref={wrap} style={{ background: data.world.background }}>
      <canvas
        ref={cv}
        className={`grid-canvas tool-${tool}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={() => setHover(null)}
        aria-label="Kanvas level"
      />
    </div>
  )
}
