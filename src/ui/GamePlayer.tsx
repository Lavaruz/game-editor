import { useEffect, useRef, useState } from 'react'
import type { GameData } from '../data/schema'
import type { Controls, EngineEvent, RunningGame } from '../engine/engine'
import { runGame } from '../engine/engine'

interface Props { data: GameData }

export function GamePlayer({ data }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const controls = useRef<Controls>({ left: false, right: false, jump: false })
  const [hud, setHud] = useState({ score: 0, lives: data.settings.lives, coinsLeft: 0 })
  const [end, setEnd] = useState<null | { win: boolean; score: number }>(null)
  const [round, setRound] = useState(0)

  useEffect(() => {
    if (!host.current) return
    setEnd(null)
    let game: RunningGame | null = runGame(host.current, data, (e: EngineEvent) => {
      if (e.type === 'hud') setHud({ score: e.score, lives: e.lives, coinsLeft: e.coinsLeft })
      else setEnd({ win: e.type === 'win', score: e.score })
    }, controls.current)
    return () => { game?.destroy(); game = null }
  }, [data, round])

  return (
    <div className="player">
      <div className="hud" aria-live="polite">
        <span className="hud-pill">⭐ {hud.score}</span>
        <span className="hud-pill">❤️ {hud.lives}</span>
      </div>
      <div className="stage" ref={host} />
      {end && (
        <div className="overlay">
          <div className="overlay-card">
            <div className="overlay-big">{end.win ? 'Kamu menang!' : 'Yah, kalah…'}</div>
            <div>Skor: {end.score}</div>
            <button className="btn primary" onClick={() => setRound((r) => r + 1)}>Main lagi</button>
          </div>
        </div>
      )}
    </div>
  )
}
