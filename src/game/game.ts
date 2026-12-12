import { AudioEngine } from './audio'
import { MAP_BY_ID } from './data/maps'
import { Input, KEY_MAP } from './input'
import { healMonster, nameOf } from './monster'
import { makeSeed, mulberry32, type Rng } from './rng'
import { hasSave, loadGame, newGameState, saveGame, takeSaveNotice } from './save'
import { BattleScene, type BattleOpts } from './scenes/battle'
import { ChoiceScene } from './scenes/choice'
import { DialogueScene } from './scenes/dialogue'
import { OverworldScene } from './scenes/overworld'
import { TitleScene } from './scenes/title'
import type { Scene } from './scenes/scene'
import { SCREEN_H, SCREEN_W } from './constants'
import type { Btn, GameState, SaveTransferMode, Snapshot } from './types'
import {
  DEFAULT_SETTINGS,
  loadSettings,
  normaliseSettings,
  saveSettings,
  textSpeedCps as settingsTextSpeedCps,
  volumeGain,
  type GameSettings,
} from './settings'
import { panel, text } from './render/ui'

interface Toast {
  text: string
  t: number
}

interface Fade {
  phase: 'out' | 'in'
  t: number
  cb: () => void
}

export class Game {
  readonly canvas: HTMLCanvasElement
  readonly ctx: CanvasRenderingContext2D
  readonly input = new Input()
  readonly audio = new AudioEngine()
  /** Comfort settings persist independently of the save file. */
  settings: GameSettings = { ...DEFAULT_SETTINGS }
  /** Deterministic per-run randomness; tests can create a Game with a fixed seed. */
  readonly rng: Rng
  state: GameState = newGameState()
  stack: Scene[] = []
  overworld: OverworldScene | null = null
  time = 0
  /** Set by the save-data scene; React draws the matching transfer dialog. */
  transfer: SaveTransferMode = null

  private raf = 0
  private last = 0
  private running = false
  private toast: Toast | null = null
  private fade: Fade | null = null
  private listeners = new Set<() => void>()
  private snap: Snapshot
  private keyDown: (e: KeyboardEvent) => void
  private keyUp: (e: KeyboardEvent) => void
  private blur: () => void
  private visibility: () => void

  constructor(canvas: HTMLCanvasElement, seed = makeSeed()) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.rng = mulberry32(seed)
    this.settings = loadSettings()
    this.audio.setVolumes(volumeGain(this.settings.music), volumeGain(this.settings.sfx))
    this.ctx.imageSmoothingEnabled = false
    this.snap = this.buildSnapshot()

    this.keyDown = (e: KeyboardEvent) => {
      // A DOM dialog owns the keyboard while it is open; keep the canvas game
      // from reading the same keystrokes (and from scrolling the page).
      if (this.transfer) {
        if (KEY_MAP[e.code]) e.preventDefault()
        return
      }
      const btn = KEY_MAP[e.code]
      if (!btn) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (e.repeat) return
      e.preventDefault()
      this.audio.unlock()
      this.input.press(btn)
    }
    this.keyUp = (e: KeyboardEvent) => {
      const btn = KEY_MAP[e.code]
      if (!btn) return
      this.input.release(btn)
    }
    this.blur = () => this.input.reset()
    this.visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(this.raf)
        this.raf = 0
        this.input.reset()
      } else if (this.running && !this.raf) {
        // Do not count the hidden time as playtime or as a huge delta.
        this.last = performance.now()
        this.raf = requestAnimationFrame(this.frame)
      }
    }
  }

  start() {
    if (this.running) return
    this.running = true
    window.addEventListener('keydown', this.keyDown, { passive: false })
    window.addEventListener('keyup', this.keyUp)
    window.addEventListener('blur', this.blur)
    document.addEventListener('visibilitychange', this.visibility)
    this.replace(new TitleScene(this))
    this.refresh()
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  destroy() {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.raf = 0
    window.removeEventListener('keydown', this.keyDown)
    window.removeEventListener('keyup', this.keyUp)
    window.removeEventListener('blur', this.blur)
    document.removeEventListener('visibilitychange', this.visibility)
    this.audio.stop()
  }

  private frame = (now: number) => {
    if (!this.running) return
    if (document.hidden) {
      this.raf = 0
      return
    }
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    this.tick(dt)
    this.render()
    this.raf = requestAnimationFrame(this.frame)
  }

  private tick(dt: number) {
    this.time += dt
    this.input.tick()
    const top = this.stack[this.stack.length - 1]
    if (top) top.update(dt)
    if (this.state.player.flags.started && !this.transfer) this.state.player.playtime += dt
    if (this.toast) {
      this.toast.t += dt
      if (this.toast.t > 2.4) this.toast = null
    }
    if (this.fade) {
      this.fade.t += dt / 0.22
      if (this.fade.t >= 1) {
        if (this.fade.phase === 'out') {
          this.fade.cb()
          this.fade = { phase: 'in', t: 0, cb: () => undefined }
        } else {
          this.fade = null
        }
      }
    }
  }

  private render() {
    const ctx = this.ctx
    // The backing store is 160*n x 144*n device pixels (set by GameCanvas), so
    // scale logical coordinates up every frame. Writing canvas.width resets the
    // context state, which is why this cannot be done once in the constructor.
    const scale = this.canvas.width / SCREEN_W
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#0a080e'
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
    let start = 0
    for (let i = this.stack.length - 1; i >= 0; i--) {
      if (this.stack[i].opaque) {
        start = i
        break
      }
    }
    for (let i = start; i < this.stack.length; i++) this.stack[i].render(ctx)

    if (this.toast) {
      let label = this.toast.text
      ctx.font = '8px "Courier New", ui-monospace, monospace'
      const maxWidth = SCREEN_W - 24
      if (ctx.measureText(label).width > maxWidth) {
        while (label.length > 1 && ctx.measureText(`${label}...`).width > maxWidth) label = label.slice(0, -1)
        label = `${label}...`
      }
      const w = Math.min(SCREEN_W - 8, ctx.measureText(label).width + 14)
      panel(ctx, 4, 4, w, 18)
      text(ctx, label, 11, 9, '#241c30', 8)
    }

    if (this.fade) {
      const alpha = this.fade.phase === 'out' ? this.fade.t : 1 - this.fade.t
      ctx.fillStyle = `rgba(10,8,14,${Math.max(0, Math.min(1, alpha))})`
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
    }
  }

  replace(scene: Scene) {
    for (const s of this.stack) s.onPop?.()
    this.stack = [scene]
    scene.onPush?.()
  }

  push(scene: Scene) {
    this.stack.push(scene)
    scene.onPush?.()
    this.refresh()
  }

  pop() {
    const scene = this.stack.pop()
    scene?.onPop?.()
    this.refresh()
  }

  get top(): Scene | undefined {
    return this.stack[this.stack.length - 1]
  }

  isTransitioning(): boolean {
    return this.fade !== null
  }

  transition(cb: () => void) {
    if (this.fade) return
    this.fade = { phase: 'out', t: 0, cb }
  }

  say(lines: string[], onDone?: () => void) {
    this.push(new DialogueScene(this, lines, onDone))
  }

  choose(title: string, options: string[], onPick: (index: number) => void, cancellable = false) {
    this.push(new ChoiceScene(this, title, options, onPick, cancellable))
  }

  notify(message: string) {
    this.toast = { text: message, t: 0 }
  }

  startBattle(opts: BattleOpts) {
    // BattleScene.onPush owns the battle theme so a frontier Brain can use its
    // own track without a one-frame flash of the standard battle music.
    this.push(new BattleScene(this, opts))
  }

  toTitle() {
    this.replace(new TitleScene(this))
    this.audio.play('title')
    this.refresh()
  }

  currentMusic(): string {
    return MAP_BY_ID[this.state.player.map]?.music ?? 'town'
  }

  startOverworld() {
    this.overworld = new OverworldScene(this)
    this.replace(this.overworld)
    this.audio.play(this.currentMusic())
    this.refresh()
  }

  newGame() {
    this.state = newGameState()
    this.state.player.flags.started = true
    this.startOverworld()
  }

  loadSaved(): boolean {
    const loaded = loadGame()
    if (!loaded) return false
    this.state = loaded
    this.startOverworld()
    const notice = takeSaveNotice()
    if (notice) this.notify(notice)
    return true
  }

  hasSave(): boolean {
    return hasSave()
  }

  save() {
    // A Frontier rental battle temporarily swaps the real party for a rental
    // team. Saving mid-battle would persist the rental as the player's party,
    // so battle states are deliberately not saveable.
    if (this.stack.some((scene) => scene instanceof BattleScene)) {
      this.notify('You cannot save during a battle.')
      this.audio.sfx('bump')
      return
    }
    const ok = saveGame(this.state)
    this.notify(ok ? 'Progress saved.' : 'Could not save.')
    if (ok) this.audio.sfx('confirm')
  }

  /** The journey to export: the loaded game, or the store when on the title. */
  saveTransferState(): GameState | null {
    if (this.state.player.flags.started) return this.state
    return loadGame()
  }

  openSaveTransfer(mode: Exclude<SaveTransferMode, null>) {
    this.input.reset()
    this.transfer = mode
    this.refresh()
  }

  closeSaveTransfer() {
    this.transfer = null
    this.refresh()
  }

  /** Validate elsewhere, then replace the current journey with the import. */
  applyImportedSave(state: GameState) {
    this.state = state
    this.state.player.flags.started = true
    saveGame(this.state)
    this.transfer = null
    this.startOverworld()
    this.notify('Save imported. Welcome back!')
    this.audio.sfx('confirm')
  }

  healParty() {
    for (const mon of this.state.player.party) healMonster(mon)
    this.refresh()
  }

  blackout() {
    this.pop()
    this.transition(() => {
      const p = this.state.player
      this.healParty()
      p.money = Math.floor(p.money / 2)
      p.map = 'willow'
      p.x = 4
      p.y = 15
      p.dir = 'down'
      this.overworld?.loadFromState(true)
      this.audio.play('town')
      this.notify('You rushed back to Willow Town.')
      this.refresh()
    })
  }

  toggleMute() {
    this.audio.setMuted(!this.audio.muted)
    this.refresh()
    if (!this.audio.muted) this.audio.play(this.currentMusic())
  }

  /** Merge, normalise, persist and apply a settings change. */
  updateSettings(patch: Partial<GameSettings>) {
    this.settings = normaliseSettings({ ...this.settings, ...patch })
    saveSettings(this.settings)
    this.audio.setVolumes(volumeGain(this.settings.music), volumeGain(this.settings.sfx))
    this.refresh()
  }

  /** Characters per second for dialogue and battle text. */
  textSpeedCps(): number {
    return settingsTextSpeedCps(this.settings.textSpeed)
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  getSnapshot = (): Snapshot => this.snap

  refresh() {
    this.snap = this.buildSnapshot()
    for (const fn of this.listeners) fn()
  }

  private buildSnapshot(): Snapshot {
    const p = this.state.player
    return {
      started: Boolean(p.flags.started),
      mapName: MAP_BY_ID[p.map]?.name ?? '',
      party: p.party.map((m) => ({
        name: nameOf(m),
        level: m.level,
        hp: m.hp,
        maxHp: m.maxHp,
        species: m.species,
      })),
      money: p.money,
      badges: p.badges,
      bp: p.bp,
      muted: this.audio.muted,
      playtime: Math.floor(p.playtime),
      transfer: this.transfer,
    }
  }

  pressVirtual(btn: Btn) {
    if (this.transfer) return
    this.audio.unlock()
    this.input.press(btn)
  }

  releaseVirtual(btn: Btn) {
    this.input.release(btn)
  }
}
