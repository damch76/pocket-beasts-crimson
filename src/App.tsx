import { useCallback, useState } from 'react'
import type { Game } from './game/game'
import { GameCanvas, useGameSnapshot } from './ui/GameCanvas'
import { InstallPrompt } from './ui/InstallPrompt'
import { SaveTransferDialog } from './ui/SaveTransferDialog'
import { TouchPad } from './ui/TouchPad'

function Hud({ game }: { game: Game }) {
  const snap = useGameSnapshot(game)
  return (
    <div className="hud">
      <div className="hud-block">
        <span className="hud-label">AREA</span>
        <span>{snap.started ? snap.mapName : 'Title Screen'}</span>
      </div>
      {snap.started && (
        <>
          <div className="hud-block">
            <span className="hud-label">MONEY</span>
            <span>${snap.money}</span>
          </div>
          <div className="hud-block">
            <span className="hud-label">BADGES</span>
            <span className="badge-row">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`badge-dot ${i < snap.badges ? 'on' : ''}`} />
              ))}
            </span>
          </div>
          {snap.bp > 0 && (
            <div className="hud-block">
              <span className="hud-label">BP</span>
              <span>{snap.bp}</span>
            </div>
          )}
          <div className="hud-party">
            {snap.party.map((mon, i) => (
              <div key={`${mon.species}-${i}`} className="party-pill">
                <span className="party-name">{mon.name}</span>
                <span className="party-lv">Lv{mon.level}</span>
                <span
                  className="party-hp"
                  style={{ width: `${Math.max(0, Math.min(100, (mon.hp / mon.maxHp) * 100))}%` }}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Toolbar({ game }: { game: Game }) {
  useGameSnapshot(game)
  return (
    <div className="toolbar">
      <button className="tool" onClick={() => game.save()}>
        Save
      </button>
      <button className="tool" onClick={() => game.toggleMute()}>
        {game.audio.muted ? 'Sound: off' : 'Sound: on'}
      </button>
      <button className="tool" onClick={() => game.toTitle()}>
        Title
      </button>
      <InstallPrompt />
    </div>
  )
}

export default function App() {
  const [game, setGame] = useState<Game | null>(null)
  const onReady = useCallback((g: Game) => setGame(g), [])

  return (
    <div className="app">
      <header className="masthead">
        <div className="brand">
          <span className="brand-mark">PB</span>
          <div>
            <div className="brand-title">
              Pocket Beasts <span>CRIMSON</span>
            </div>
            <div className="brand-sub">a game boy color–style adventure</div>
          </div>
        </div>
        {game && <Toolbar game={game} />}
      </header>

      {game && <Hud game={game} />}

      <main className="console">
        <GameCanvas onReady={onReady} />
        {game && <TouchPad game={game} />}
      </main>

      <footer className="legend">
        <span>Arrows / WASD to move</span>
        <span>Z · A</span>
        <span>X · B</span>
        <span>Enter · Start</span>
      </footer>

      {game && <SaveTransferDialog game={game} />}
    </div>
  )
}
