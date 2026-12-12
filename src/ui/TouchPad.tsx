import type { Game } from '../game/game'
import type { Btn } from '../game/types'

function Key({ game, btn, label, className }: { game: Game; btn: Btn; label: string; className?: string }) {
  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      /* synthetic or assistive pointers may not be capturable */
    }
    game.pressVirtual(btn)
  }
  const up = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    game.releaseVirtual(btn)
  }
  return (
    <button
      type="button"
      className={`pad-key ${className ?? ''}`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
    >
      {label}
    </button>
  )
}

export function TouchPad({ game }: { game: Game }) {
  return (
    <div className="touchpad">
      <div className="dpad">
        <Key game={game} btn="up" label="▲" className="dpad-up" />
        <Key game={game} btn="left" label="◀" className="dpad-left" />
        <div className="dpad-center" />
        <Key game={game} btn="right" label="▶" className="dpad-right" />
        <Key game={game} btn="down" label="▼" className="dpad-down" />
      </div>
      <div className="actions">
        <Key game={game} btn="b" label="B" className="key-b" />
        <Key game={game} btn="a" label="A" className="key-a" />
      </div>
      <div className="start-wrap">
        <Key game={game} btn="start" label="START" className="key-start" />
      </div>
    </div>
  )
}
