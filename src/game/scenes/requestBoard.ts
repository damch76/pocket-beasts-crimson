import type { Game } from '../game'
import { COLORS } from '../constants'
import { rewardText } from '../data/journal'
import { FIELD_REQUESTS, claimFieldRequest, requestStatus } from '../data/requests'
import { panel, text } from '../render/ui'
import type { Scene } from './scene'

const ROWS = 5

/** The town request board. Requirements are checked live; rewards are one-time. */
export class RequestBoardScene implements Scene {
  opaque = false
  private game: Game
  private index = 0

  constructor(game: Game) {
    this.game = game
  }

  private get player() {
    return this.game.state.player
  }

  update() {
    const input = this.game.input
    if (input.anyPressed('up')) {
      this.index = (this.index + FIELD_REQUESTS.length - 1) % FIELD_REQUESTS.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % FIELD_REQUESTS.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      const request = FIELD_REQUESTS[this.index]
      const status = requestStatus(this.player, request)
      if (status !== 'ready') {
        this.game.audio.sfx('bump')
        this.game.notify(status === 'done' ? 'Request already complete.' : 'Requirement not met.')
        return
      }
      const done = claimFieldRequest(this.player, request.id)
      if (done) {
        this.game.audio.sfx('level')
        this.game.notify('Request reward collected.')
        this.game.refresh()
      }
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
    text(ctx, 'FIELD REQUESTS', 10, 8, COLORS.ink, 8)
    text(ctx, `${this.player.requestsDone.length}/${FIELD_REQUESTS.length}`, 150, 9, COLORS.inkSoft, 6, 'right')

    const start = Math.max(0, Math.min(this.index - Math.floor(ROWS / 2), FIELD_REQUESTS.length - ROWS))
    FIELD_REQUESTS.slice(start, start + ROWS).forEach((request, i) => {
      const index = start + i
      const y = 20 + i * 13
      const status = requestStatus(this.player, request)
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 13)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 3, 2, 4)
      }
      text(ctx, request.title, 16, y, COLORS.ink, 7)
      const label = status === 'done' ? 'DONE' : status === 'ready' ? 'READY' : 'LOCKED'
      text(ctx, label, 150, y + 1, status === 'ready' ? COLORS.red : COLORS.inkSoft, 6, 'right')
    })
    if (start > 0) text(ctx, '^', 154, 18, COLORS.inkSoft, 6, 'right')
    if (start + ROWS < FIELD_REQUESTS.length) text(ctx, 'v', 154, 81, COLORS.inkSoft, 6, 'right')

    const selected = FIELD_REQUESTS[this.index]
    const status = requestStatus(this.player, selected)
    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 86, 144, 1)
    wrap(ctx, selected.desc, 144, 6).slice(0, 2).forEach((row, i) => {
      text(ctx, row, 10, 89 + i * 8, COLORS.inkSoft, 6)
    })
    wrap(ctx, `NEED ${selected.hint}`, 144, 6).slice(0, 2).forEach((row, i) => {
      text(ctx, row, 10, 105 + i * 8, status === 'ready' ? COLORS.red : COLORS.ink, 6)
    })
    text(ctx, `REWARD ${rewardText(selected.reward)}`, 10, 121, COLORS.inkSoft, 6)
    text(ctx, 'A: turn in   B: back', 80, 131, COLORS.inkSoft, 6, 'center')
  }
}

function wrap(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, size: number): string[] {
  ctx.font = `${size}px "Courier New", ui-monospace, monospace`
  const lines: string[] = []
  let line = ''
  for (const word of value.split(' ')) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  lines.push(line)
  return lines
}
