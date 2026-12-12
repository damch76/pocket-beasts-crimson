import type { Game } from '../game'
import { COLORS } from '../constants'
import { panel, text } from '../render/ui'
import type { Scene } from './scene'

export class ChoiceScene implements Scene {
  opaque = false
  private game: Game
  private title: string
  private options: string[]
  private onPick: (index: number) => void
  private cancellable: boolean
  private index = 0

  constructor(game: Game, title: string, options: string[], onPick: (index: number) => void, cancellable = false) {
    this.game = game
    this.title = title
    this.options = options
    this.onPick = onPick
    this.cancellable = cancellable
  }

  update() {
    const input = this.game.input
    if (input.anyPressed('up')) {
      this.index = (this.index + this.options.length - 1) % this.options.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % this.options.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      this.game.audio.sfx('confirm')
      const pick = this.index
      this.game.pop()
      this.onPick(pick)
    }
    if (this.cancellable && input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.45)'
    ctx.fillRect(0, 0, 160, 144)
    const rowH = 12
    const h = 22 + this.options.length * rowH
    const w = 138
    const x = (160 - w) / 2
    const y = Math.max(8, (144 - h) / 2)
    panel(ctx, x, y, w, h)
    text(ctx, this.title, x + 8, y + 7, COLORS.ink, 8)
    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(x + 6, y + 17, w - 12, 1)
    this.options.forEach((opt, i) => {
      const ry = y + 21 + i * rowH
      if (i === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(x + 4, ry - 2, w - 8, rowH)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(x + 7, ry + 3, 3, 3)
      }
      text(ctx, opt, x + 15, ry, COLORS.ink, 8)
    })
  }
}
