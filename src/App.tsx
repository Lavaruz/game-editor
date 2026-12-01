import { useMemo, useState } from 'react'
import { platformerTemplate } from './data/template'
import { validateGame } from './data/schema'
import { GamePlayer } from './ui/GamePlayer'

export default function App() {
  const data = useMemo(() => platformerTemplate(), [])
  const errors = useMemo(() => validateGame(data), [data])
  const [showJson, setShowJson] = useState(false)
  return (
    <div className="app">
      <header className="topbar">
        <div className="title">{data.title}</div>
        <button className="btn" onClick={() => setShowJson((s) => !s)}>{showJson ? 'Tutup data' : 'Lihat data game'}</button>
      </header>
      {errors.length > 0 && <div className="warn">Data game bermasalah: {errors.join(', ')}</div>}
      <main className="main">
        <GamePlayer data={data} />
        <p className="help">Gerak: ← → atau A D · Lompat: ↑, W, atau Spasi · Injak musuh dari atas untuk mengalahkannya</p>
        {showJson && <pre className="json">{JSON.stringify(data, null, 1)}</pre>}
      </main>
    </div>
  )
}
