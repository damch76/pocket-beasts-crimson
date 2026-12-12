import type { Game } from '../game'
import { COLORS } from '../constants'
import { panel, text } from '../render/ui'
import { summariseSave, type SaveSummary } from '../transfer'
import type { Scene } from './scene'

const ROWS = ['EXPORT SAVE', 'IMPORT SAVE', 'BACK'] as const
type Row = (typeof ROWS)[number]

const DESCRIPTIONS: Record<Row, string> = {
  'EXPORT SAVE': 'Copy a code or download a JSON backup of this journey.',
  'IMPORT SAVE': 'Paste a code or load a backup file. This replaces the current journey.',
  BACK: 'Return to the previous screen.',
}

/** Save-data hub: portable export, import and a summary of the current journey. */
export class SaveToolsScene implements Scene {
  opaque = false
  private game: Game
  private index = 0
  private summary: SaveSummary | null = null

  constructor(game: Game) {
    this.game = game
  }

  onPush() {
    const state = this.game.saveTransferState()
    this.summary = state ? summariseSave(state) : null
  }

  private row(): Row {
    return ROWS[this.index]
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
    if (input.justPressed('a')) {
      const row = this.row()
      if (row === 'BACK') {
        this.game.audio.sfx('cancel')
        this.game.pop()
        return
      }
      if (row === 'EXPORT SAVE' && !this.summary) {
        this.game.notify('There is no journey to export yet.')
        this.game.audio.sfx('bump')
        return
      }
      this.game.audio.sfx('confirm')
      this.game.openSaveTransfer(row === 'EXPORT SAVE' ? 'export' : 'import')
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
    text(ctx, 'SAVE DATA', 10, 8, COLORS.ink, 8)
    text(ctx, 'Backup & transfer', 150, 8, COLORS.inkSoft, 6, 'right')

    ctx.fillStyle = 'rgba(36,28,48,0.07)'
    ctx.fillRect(7, 22, 146, 27)
    if (this.summary) {
      text(ctx, this.summary.name.toUpperCase(), 11, 26, COLORS.ink, 8)
      text(
        ctx,
        `${this.summary.badges} badges  ${this.summary.caught} caught  ${this.summary.playtime}`,
        11,
        37,
        COLORS.inkSoft,
        6,
      )
    } else {
      text(ctx, 'NO JOURNEY YET', 11, 26, COLORS.inkSoft, 8)
      text(ctx, 'Start or import a save to use this screen.', 11, 37, COLORS.inkSoft, 6)
    }

    ROWS.forEach((row, i) => {
      const y = 62 + i * 17
      if (i === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(7, y - 3, 146, 16)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(9, y + 2, 3, 3)
      }
      text(ctx, row, 18, y, COLORS.ink, 8)
      if (row === 'EXPORT SAVE' && !this.summary) {
        text(ctx, 'NO SAVE', 150, y, COLORS.inkSoft, 6, 'right')
      }
    })

    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(9, 113, 142, 1)
    text(ctx, DESCRIPTIONS[this.row()], 80, 117, COLORS.inkSoft, 6, 'center')
    text(ctx, 'A: choose   B: back', 80, 131, COLORS.inkSoft, 7, 'center')
  }
}
