import type { Game } from '../game'
import { COLORS } from '../constants'
import { paginate, panel, text } from '../render/ui'
import type { Scene } from './scene'

export class DialogueScene implements Scene {
  opaque = false
  private game: Game
  private pages: string[][]
  private page = 0
  private reveal = 0
  private onDone?: () => void
  private finished = false

  constructor(game: Game, lines: string[], onDone?: () => void) {
    this.game = game
    this.onDone = onDone
    this.pages = []
    for (const line of lines) {
      this.pages.push(...paginate(game.ctx, line, 140, 3))
    }
    if (this.pages.length === 0) this.pages = [['']]
  }

  private pageText(): string {
    return this.pages[this.page].join('\n')
  }

  update(dt: number) {
    void dt
    const total = this.pageText().replace(/\n/g, '').length
    const cps = this.game.textSpeedCps()
    const step = Number.isFinite(cps) ? dt * cps : total
    this.reveal = Math.min(total, this.reveal + step)
    if (this.game.input.anyPressed('a', 'b')) {
      if (this.reveal < total) {
        this.reveal = total
      } else {
        this.page += 1
        this.reveal = 0
        this.game.audio.sfx('select')
        if (this.page >= this.pages.length && !this.finished) this.finish()
      }
    }
  }

  private finish() {
    this.finished = true
    this.game.pop()
    this.onDone?.()
  }

  render(ctx: CanvasRenderingContext2D) {
    panel(ctx, 2, 96, 156, 46)
    let remaining = Math.floor(this.reveal)
    this.pages[this.page].forEach((line, i) => {
      const visible = line.slice(0, Math.max(0, remaining))
      remaining -= line.length
      text(ctx, visible, 9, 104 + i * 12, COLORS.ink, 8)
    })
    const total = this.pageText().replace(/\n/g, '').length
    if (this.reveal >= total) {
      const bob = Math.sin(this.game.time * 6) > 0 ? 0 : 1
      ctx.fillStyle = COLORS.ink
      ctx.beginPath()
      ctx.moveTo(150, 132 + bob)
      ctx.lineTo(155, 132 + bob)
      ctx.lineTo(152.5, 136 + bob)
      ctx.closePath()
      ctx.fill()
    }
  }
}
