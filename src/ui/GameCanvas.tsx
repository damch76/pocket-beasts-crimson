import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Game } from '../game/game'
import { SCREEN_H, SCREEN_W } from '../game/constants'
import { screenScale, type ScreenScale } from './screenScale'

interface Props {
  onReady: (game: Game) => void
}

export function GameCanvas({ onReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  // 3x is the old CSS size, so the first paint keeps its proportions until the
  // frame has been measured.
  const [screen, setScreen] = useState<ScreenScale>(() =>
    screenScale({ width: SCREEN_W * 3, height: SCREEN_H * 3, dpr: 1, narrow: false }),
  )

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
      // The rect includes the frame's own 2px borders, so take those off.
      setScreen(
        screenScale({
          width: rect.width - 4,
          height: rect.height - 4,
          dpr: window.devicePixelRatio || 1,
          narrow: narrow.matches,
        }),
      )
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
        width={screen.backingWidth}
        height={screen.backingHeight}
        className="screen"
        style={{ width: screen.cssWidth, height: screen.cssHeight }}
      />
      <div className="screen-glare" aria-hidden />
    </div>
  )
}

export function useGameSnapshot(game: Game) {
  const subscribe = useCallback((fn: () => void) => game.subscribe(fn), [game])
  return useSyncExternalStore(subscribe, game.getSnapshot, game.getSnapshot)
}
