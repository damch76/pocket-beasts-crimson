import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Game } from '../game/game'

interface Props {
  onReady: (game: Game) => void
}

export function GameCanvas({ onReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(3)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const game = new Game(canvas)
    if (import.meta.env.DEV) (window as unknown as { __game?: Game }).__game = game
    game.start()
    onReady(game)
    return () => game.destroy()
  }, [onReady])

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const narrow = window.matchMedia('(max-width: 540px)')
    const compute = () => {
      const rect = frame.getBoundingClientRect()
      // On phones the frame hugs the canvas, so only its width is meaningful.
      // Fill that width instead of leaving wide black borders around a 2x screen.
      if (narrow.matches) {
        const fit = Math.max(160, rect.width - 4) / 160
        setScale(Math.max(1, Math.floor(fit * 100) / 100))
      } else {
        const next = Math.max(1, Math.floor(Math.min(rect.width / 160, rect.height / 144)))
        setScale(next)
      }
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(frame)
    window.addEventListener('resize', compute)
    narrow.addEventListener('change', compute)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', compute)
      narrow.removeEventListener('change', compute)
    }
  }, [])

  return (
    <div className="screen-frame" ref={frameRef}>
      <canvas
        ref={canvasRef}
        width={160}
        height={144}
        className="screen"
        style={{ width: 160 * scale, height: 144 * scale }}
      />
      <div className="screen-glare" aria-hidden />
    </div>
  )
}

export function useGameSnapshot(game: Game) {
  const subscribe = useCallback((fn: () => void) => game.subscribe(fn), [game])
  return useSyncExternalStore(subscribe, game.getSnapshot, game.getSnapshot)
}
