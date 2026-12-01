import { useEffect, useState } from 'react'
import { artUrl } from '../art/art'
import type { Behavior, GameData, ObjectType } from '../data/schema'
import { OBJECT_TYPES } from '../data/schema'
import { BEHAVIOR_HINT, BEHAVIOR_LABEL, OBJECT_LABEL } from '../data/labels'
import type { Tool } from './GridCanvas'
import { GridCanvas } from './GridCanvas'
import { removeObj, toggleBehavior } from './ops'

/** Perilaku yang masuk akal untuk tiap jenis benda (supaya pilihan tidak membingungkan). */
const BEHAVIORS_FOR: Record<ObjectType, Behavior[]> = {
  player: [],
  ground: ['updown', 'patrol', 'lose'],
  enemy: ['patrol', 'chase', 'hop', 'shoot', 'updown', 'lose'],
  coin: ['addScore', 'addLife', 'updown', 'patrol', 'hop'],
  trap: ['lose', 'updown', 'patrol', 'shoot'],
  door: ['updown', 'patrol'],
}

interface Props {
  data: GameData
  commit(d: GameData): void
  begin(): void
  preview(d: GameData): void
  end(): void
}

export function Editor({ data, commit, begin, preview, end }: Props) {
  const [tool, setTool] = useState<Tool>('move')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const selected = data.objects.find((o) => o.id === selectedId) ?? null

  useEffect(() => {
    if (!hint) return
    const t = setTimeout(() => setHint(null), 2500)
    return () => clearTimeout(t)
  }, [hint])

  const del = () => {
    if (!selected) return
    if (selected.type === 'player') return setHint('Pemain tidak bisa dihapus, tapi bisa digeser.')
    commit(removeObj(data, selected.id))
    setSelectedId(null)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); del() }
      if (e.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const tools: { id: Tool; label: string; icon: React.ReactNode }[] = [
    { id: 'move', label: 'Geser', icon: <HandIcon /> },
    ...OBJECT_TYPES.map((t) => ({ id: t as Tool, label: OBJECT_LABEL[t], icon: <img src={artUrl(t)} alt="" /> })),
    { id: 'erase', label: 'Hapus', icon: <EraserIcon /> },
  ]

  return (
    <div className="editor">
      <nav className="palette" aria-label="Palet benda">
        {tools.map((t) => (
          <button key={t.id} className={`tool ${tool === t.id ? 'on' : ''}`} onClick={() => { setTool(t.id); setSelectedId(null) }} aria-pressed={tool === t.id}>
            <span className="tool-icon">{t.icon}</span>
            <span className="tool-label">{t.label}</span>
          </button>
        ))}
      </nav>

      <section className="canvas-area">
        <div className="canvas-tip">{toolTip(tool)}</div>
        <GridCanvas data={data} tool={tool} selectedId={selectedId} onSelect={setSelectedId} begin={begin} preview={preview} end={end} onHint={setHint} />
        {hint && <div className="toast" role="status">{hint}</div>}
      </section>

      <aside className={`panel ${selected ? 'has-sel' : ''}`} aria-label="Mau diapain?">
        <h2 className="panel-title">Mau diapain?</h2>
        {!selected && (
          <div className="panel-empty">
            <p>Ketuk sebuah benda di kanvas untuk mengaturnya.</p>
            <p>Mau menambah benda? Pilih di palet, lalu ketuk kotak kosong. Tahan dan seret untuk menaruh banyak sekaligus.</p>
          </div>
        )}
        {selected && (
          <div className="panel-body">
            <div className="sel-head">
              <img src={artUrl(selected.type)} alt="" />
              <div>
                <div className="sel-name">{OBJECT_LABEL[selected.type]}</div>
                <div className="sel-sub">Seret di kanvas untuk memindahkan</div>
              </div>
              <button className="icon-btn" onClick={() => setSelectedId(null)} aria-label="Tutup">✕</button>
            </div>
            {selected.type === 'player' ? (
              <p className="muted">Ini kamu! Pemain digerakkan dengan tombol panah (atau tombol di layar HP).</p>
            ) : (
              <div className="chips">
                {BEHAVIORS_FOR[selected.type].map((b) => {
                  const on = selected.behaviors.includes(b)
                  return (
                    <button key={b} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} title={BEHAVIOR_HINT[b]}
                      onClick={() => commit(toggleBehavior(data, selected.id, b))}>
                      <span className="check">{on ? '✓' : '+'}</span>{BEHAVIOR_LABEL[b]}
                    </button>
                  )
                })}
              </div>
            )}
            {selected.type !== 'player' && <button className="btn danger" onClick={del}>Hapus benda ini</button>}
          </div>
        )}
      </aside>
    </div>
  )
}

function toolTip(tool: Tool) {
  if (tool === 'move') return 'Seret benda untuk memindahkannya. Seret tempat kosong untuk menggeser layar.'
  if (tool === 'erase') return 'Ketuk atau sapu benda untuk menghapusnya.'
  if (tool === 'player') return 'Ketuk kotak kosong untuk memindahkan pemain ke sana.'
  return `Ketuk kotak kosong untuk menaruh ${OBJECT_LABEL[tool].toLowerCase()}. Tahan dan seret untuk menaruh banyak.`
}

function HandIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-7a1.5 1.5 0 0 1 3 0V12M14 6.5a1.5 1.5 0 0 1 3 0V13M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.9-2.6L4.3 15.2a1.5 1.5 0 0 1 2.4-1.8L8 15" />
    </svg>
  )
}

function EraserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L11 21M22 21H7M5 11l9 9" />
    </svg>
  )
}
