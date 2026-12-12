import type { Game } from '../game'
import { COLORS } from '../constants'
import {
  MAX_VOLUME,
  TEXT_SPEED_LABELS,
  TEXT_SPEED_ORDER,
  VOLUME_LABELS,
  type TextSpeed,
} from '../settings'
import { panel, text } from '../render/ui'
import type { Scene } from './scene'

const ROWS = ['TEXT SPEED', 'MUSIC', 'SOUND FX', 'MOTION', 'BACK'] as const
type Row = (typeof ROWS)[number]

const DESCRIPTIONS: Record<Row, string> = {
  'TEXT SPEED': 'How quickly dialogue and battle text type out.',
  MUSIC: 'Volume of the background chiptune.',
  'SOUND FX': 'Volume of menu, battle and pickup sounds.',
  MOTION: 'REDUCED stops battle screen shake.',
  BACK: 'Return to the previous screen.',
}

export class SettingsScene implements Scene {
  opaque = false
  private game: Game
  private index = 0

  constructor(game: Game) {
    this.game = game
  }

  private row(): Row {
    return ROWS[this.index]
  }

  private value(row: Row): string {
    if (row === 'TEXT SPEED') return TEXT_SPEED_LABELS[this.game.settings.textSpeed]
    if (row === 'MUSIC') return VOLUME_LABELS[this.game.settings.music]
    if (row === 'SOUND FX') return VOLUME_LABELS[this.game.settings.sfx]
    if (row === 'MOTION') return this.game.settings.reduceMotion ? 'REDUCED' : 'FULL'
    return ''
  }

  private cycle(delta: number) {
    const row = this.row()
    if (row === 'BACK') return
    if (row === 'TEXT SPEED') {
      const current = TEXT_SPEED_ORDER.indexOf(this.game.settings.textSpeed)
      const next = (current + delta + TEXT_SPEED_ORDER.length) % TEXT_SPEED_ORDER.length
      this.game.updateSettings({ textSpeed: TEXT_SPEED_ORDER[next] as TextSpeed })
      this.game.audio.sfx('select')
      return
    }
    if (row === 'MUSIC') {
      const next = (this.game.settings.music + delta + MAX_VOLUME + 1) % (MAX_VOLUME + 1)
      this.game.updateSettings({ music: next })
      this.game.audio.sfx('select')
      return
    }
    if (row === 'SOUND FX') {
      const next = (this.game.settings.sfx + delta + MAX_VOLUME + 1) % (MAX_VOLUME + 1)
      this.game.updateSettings({ sfx: next })
      this.game.audio.sfx('select')
      return
    }
    this.game.updateSettings({ reduceMotion: !this.game.settings.reduceMotion })
    this.game.audio.sfx('confirm')
  }

  update() {
    const input = this.game.input
    if (input.anyPressed('up')) {
      this.index = (this.index + ROWS.length - 1) % ROWS.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % ROWS.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('left')) this.cycle(-1)
    if (input.justPressed('right')) this.cycle(1)
    if (input.justPressed('a')) {
      if (this.row() === 'BACK') {
        this.game.audio.sfx('cancel')
        this.game.pop()
        return
      }
      this.cycle(1)
    }
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'OPTIONS', 10, 8, COLORS.ink, 8)
    text(ctx, 'Saved automatically', 150, 8, COLORS.inkSoft, 6, 'right')

    ROWS.forEach((row, i) => {
      const y = 28 + i * 17
      if (i === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(7, y - 3, 146, 15)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(9, y + 2, 3, 3)
      }
      text(ctx, row, 18, y, COLORS.ink, 8)
      if (row !== 'BACK') {
        text(ctx, '<', 104, y, COLORS.inkSoft, 6)
        text(ctx, this.value(row), 128, y, i === this.index ? COLORS.red : COLORS.inkSoft, 7, 'center')
        text(ctx, '>', 152, y, COLORS.inkSoft, 6, 'right')
      }
    })

    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(9, 116, 142, 1)
    text(ctx, DESCRIPTIONS[this.row()], 80, 121, COLORS.inkSoft, 6, 'center')
    text(ctx, 'A / L / R: change   B: back', 80, 131, COLORS.inkSoft, 7, 'center')
  }
}
