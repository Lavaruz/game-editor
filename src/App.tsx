import { useEffect, useState } from 'react'
import { platformerTemplate } from './data/template'
import { Editor } from './editor/Editor'
import { useHistory } from './editor/history'
import { GamePlayer } from './ui/GamePlayer'

export default function App() {
  const h = useHistory(platformerTemplate)
  const [mode, setMode] = useState<'edit' | 'play'>('edit')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode !== 'edit' || !(e.ctrlKey || e.metaKey)) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); h.undo() }
      if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); h.redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, h])

  return (
    <div className={`app mode-${mode}`}>
      <header className="topbar">
        <div className="title">{h.data.title}</div>
        {mode === 'edit' ? (
          <>
            <button className="btn icon" onClick={h.undo} disabled={!h.canUndo} aria-label="Urungkan" title="Urungkan (Ctrl+Z)">↶</button>
            <button className="btn icon" onClick={h.redo} disabled={!h.canRedo} aria-label="Ulangi" title="Ulangi (Ctrl+Y)">↷</button>
            <button className="btn primary play-btn" onClick={() => setMode('play')}>▶ Main</button>
          </>
        ) : (
          <button className="btn primary play-btn" onClick={() => setMode('edit')}>✎ Kembali edit</button>
        )}
      </header>
      {mode === 'edit' ? (
        <Editor data={h.data} commit={h.commit} begin={h.begin} preview={h.preview} end={h.end} />
      ) : (
        <main className="play-area">
          <GamePlayer data={h.data} />
          <p className="help">Gerak: ← → atau A D · Lompat: ↑, W, atau Spasi · Injak musuh dari atas untuk mengalahkannya</p>
        </main>
      )}
    </div>
  )
}
