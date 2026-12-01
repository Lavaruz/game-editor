import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { GameData } from '../data/schema'

/**
 * Riwayat perubahan untuk undo/redo.
 * - commit(next): satu perubahan = satu langkah undo.
 * - begin() / preview(next) / end(): untuk gerakan panjang (seret, kuas) supaya satu sapuan = satu langkah undo.
 */
export function useHistory(initial: () => GameData) {
  const [state, setState] = useState(() => ({ past: [] as GameData[], present: initial(), future: [] as GameData[] }))
  const base = useRef<GameData | null>(null)
  const LIMIT = 100

  const commit = useCallback((next: GameData) => {
    setState((s) => (next === s.present ? s : { past: [...s.past, s.present].slice(-LIMIT), present: next, future: [] }))
  }, [])
  const presentRef = useRef(state.present)
  useLayoutEffect(() => { presentRef.current = state.present })
  const begin = useCallback(() => { base.current = presentRef.current }, [])
  const preview = useCallback((next: GameData) => setState((s) => ({ ...s, present: next })), [])
  const end = useCallback(() => {
    const b = base.current
    base.current = null
    setState((s) => {
      if (!b || b === s.present) return s
      return { past: [...s.past, b].slice(-LIMIT), present: s.present, future: [] }
    })
  }, [])
  const undo = useCallback(() => setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s)), [])
  const redo = useCallback(() => setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)), [])
  const reset = useCallback((d: GameData) => setState({ past: [], present: d, future: [] }), [])

  return { data: state.present, canUndo: state.past.length > 0, canRedo: state.future.length > 0, commit, begin, preview, end, undo, redo, reset }
}
