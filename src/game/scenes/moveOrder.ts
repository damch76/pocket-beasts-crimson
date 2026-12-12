import type { Game } from '../game'
import { COLORS } from '../constants'
import { MOVES } from '../data/moves'
import { nameOf } from '../monster'
import { swapMoves } from '../qol'
import { panel, text } from '../render/ui'
import type { Monster } from '../types'
import type { Scene } from './scene'

/** Reorder a beast's four moves without leaving the party summary. */
export class MoveOrderScene implements Scene {
  opaque = false
  private game: Game
  private mon: Monster
  private index = 0
  private picked: number | null = null

  constructor(game: Game, mon: Monster) {
    this.game = game
    this.mon = mon
  }

  update() {
    const input = this.game.input
    const moves = this.mon.moves
    if (moves.length === 0) {
      if (input.anyPressed('a', 'b', 'start')) this.game.pop()
      return
    }
    if (input.anyPressed('up')) {
      this.index = (this.index + moves.length - 1) % moves.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % moves.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      if (this.picked === null) {
        this.picked = this.index
        this.game.audio.sfx('confirm')
      } else if (this.picked === this.index) {
        this.picked = null
        this.game.audio.sfx('cancel')
      } else {
        swapMoves(this.mon, this.picked, this.index)
        this.picked = null
        this.game.audio.sfx('confirm')
        this.game.refresh()
      }
      return
    }
    if (input.justPressed('b')) {
      if (this.picked !== null) {
        this.picked = null
        this.game.audio.sfx('cancel')
      } else {
        this.game.audio.sfx('cancel')
        this.game.pop()
      }
    }
    if (input.justPressed('start')) this.game.pop()
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.45)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 10, 18, 140, 112)
    text(ctx, 'MOVE ORDER', 80, 24, COLORS.ink, 8, 'center')
    text(ctx, nameOf(this.mon), 80, 35, COLORS.inkSoft, 6, 'center')

    this.mon.moves.forEach((slot, i) => {
      const move = MOVES[slot.id]
      const y = 49 + i * 14
      const selected = i === this.index
      const picked = i === this.picked
      if (selected) {
        ctx.fillStyle = 'rgba(36,28,48,0.12)'
        ctx.fillRect(14, y - 3, 132, 14)
      }
      if (picked) {
        ctx.fillStyle = COLORS.red
        ctx.fillRect(16, y + 2, 3, 4)
      } else if (selected) {
        ctx.fillStyle = COLORS.ink
        ctx.fillRect(16, y + 2, 3, 4)
      }
      text(ctx, move.name, 24, y, picked ? COLORS.red : COLORS.ink, 7)
      text(ctx, `${move.type.toUpperCase()}  ${slot.pp}/${slot.maxPp}`, 143, y, COLORS.inkSoft, 6, 'right')
    })

    text(
      ctx,
      this.picked === null ? 'A: pick up a move   B: back' : 'A: swap   B: cancel pick',
      80,
      108,
      COLORS.inkSoft,
      7,
      'center',
    )
    text(ctx, 'Moves keep their PP.', 80, 119, COLORS.inkSoft, 6, 'center')
  }
}
