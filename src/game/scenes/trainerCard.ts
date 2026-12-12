import type { Game } from '../game'
import { COLORS } from '../constants'
import {
  ACHIEVEMENTS,
  achievementCount,
  achievementStatus,
  cardRank,
  claimAchievement,
} from '../data/achievements'
import { SPECIES_ORDER, caughtCount, rewardText } from '../data/journal'
import { FIELD_REQUESTS } from '../data/requests'
import { SPECIES } from '../data/species'
import { formatPlaytime } from '../format'
import { panel, text } from '../render/ui'
import type { Scene } from './scene'

const LIST_ROWS = 5

/** Trainer Card: profile, medal case and one-time achievement rewards. */
export class TrainerCardScene implements Scene {
  opaque = false
  private game: Game
  private tab: 'card' | 'medals' = 'card'
  private index = 0

  constructor(game: Game) {
    this.game = game
  }

  private get player() {
    return this.game.state.player
  }

  update() {
    const input = this.game.input
    if (this.tab === 'card') {
      if (input.justPressed('a') || input.justPressed('start')) {
        this.tab = 'medals'
        this.game.audio.sfx('confirm')
        return
      }
      if (input.justPressed('b')) {
        this.game.audio.sfx('cancel')
        this.game.pop()
      }
      return
    }
    if (input.anyPressed('up')) {
      this.index = (this.index + ACHIEVEMENTS.length - 1) % ACHIEVEMENTS.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % ACHIEVEMENTS.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      const entry = ACHIEVEMENTS[this.index]
      const status = achievementStatus(this.player, entry)
      if (claimAchievement(this.player, entry.id)) {
        this.game.audio.sfx('level')
        this.game.notify(`Medal earned: ${entry.title}`)
        this.game.refresh()
      } else {
        this.game.audio.sfx('bump')
        this.game.notify(status === 'claimed' ? 'Medal already collected.' : 'Feat not complete yet.')
      }
    }
    if (input.justPressed('start')) {
      this.tab = 'card'
      this.game.audio.sfx('cancel')
    }
    if (input.justPressed('b')) {
      this.tab = 'card'
      this.game.audio.sfx('cancel')
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    if (this.tab === 'card') this.renderCard(ctx)
    else this.renderMedals(ctx)
  }

  private renderCard(ctx: CanvasRenderingContext2D) {
    const p = this.player
    const claimed = achievementCount(p)
    const rank = cardRank(claimed)
    text(ctx, 'TRAINER CARD', 10, 8, COLORS.ink, 8)
    text(ctx, rank.name, 150, 8, rank.color, 7, 'right')
    ctx.fillStyle = rank.color
    ctx.fillRect(8, 18, 144, 1)
    text(ctx, p.name.toUpperCase(), 10, 22, COLORS.ink, 9)
    text(ctx, `MEDALS ${claimed}/${ACHIEVEMENTS.length}`, 150, 24, COLORS.inkSoft, 6, 'right')

    const caught = caughtCount(p)
    const stats: [string, string][][] = [
      [
        ['BADGES', `${p.badges}/3`],
        ['CAUGHT', `${caught}/${SPECIES_ORDER.length}`],
      ],
      [
        ['REQUESTS', `${p.requestsDone.length}/${FIELD_REQUESTS.length}`],
        ['FRONTIER', `${p.frontierBest}`],
      ],
      [
        ['MONEY', `$${p.money}`],
        ['PLAYTIME', formatPlaytime(p.playtime)],
      ],
      [
        ['BP', `${p.bp}`],
        ['PARTNER', p.starter ? SPECIES[p.starter]?.name ?? '-' : '-'],
      ],
    ]
    stats.forEach((row, rowIndex) => {
      row.forEach(([label, value], col) => {
        const x = 10 + col * 74
        const y = 35 + rowIndex * 10
        text(ctx, label, x, y, COLORS.inkSoft, 6)
        text(ctx, value, x + 32, y - 1, COLORS.ink, 7)
      })
    })

    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 77, 144, 1)
    text(ctx, 'MEDAL CASE', 10, 80, COLORS.ink, 6)
    text(ctx, 'A: details', 150, 80, COLORS.inkSoft, 6, 'right')
    ACHIEVEMENTS.forEach((entry, i) => {
      const status = achievementStatus(p, entry)
      const x = 10 + (i % 6) * 24
      const y = 91 + Math.floor(i / 6) * 10
      ctx.fillStyle = status === 'claimed' ? rank.color : status === 'ready' ? COLORS.red : 'rgba(36,28,48,0.16)'
      ctx.fillRect(x, y, 10, 7)
      ctx.fillStyle = status === 'locked' ? 'rgba(36,28,48,0.10)' : '#f8f4e8'
      ctx.fillRect(x + 2, y + 2, 6, 3)
      if (status === 'claimed') {
        ctx.fillStyle = rank.color
        ctx.fillRect(x + 4, y + 3, 2, 1)
      }
    })
    text(ctx, 'A / START: medals   B: back', 80, 132, COLORS.inkSoft, 6, 'center')
  }

  private renderMedals(ctx: CanvasRenderingContext2D) {
    const p = this.player
    const claimed = achievementCount(p)
    text(ctx, 'ACHIEVEMENTS', 10, 8, COLORS.ink, 8)
    text(ctx, `${claimed}/${ACHIEVEMENTS.length}`, 150, 9, COLORS.inkSoft, 6, 'right')

    const start = Math.max(0, Math.min(this.index - Math.floor(LIST_ROWS / 2), ACHIEVEMENTS.length - LIST_ROWS))
    ACHIEVEMENTS.slice(start, start + LIST_ROWS).forEach((entry, i) => {
      const index = start + i
      const y = 21 + i * 15
      const status = achievementStatus(p, entry)
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 14)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 4, 2, 4)
      }
      text(ctx, entry.title, 14, y + 2, status === 'locked' ? COLORS.inkSoft : COLORS.ink, 7)
      text(
        ctx,
        status === 'claimed' ? 'DONE' : status === 'ready' ? 'READY' : 'LOCKED',
        150,
        y + 3,
        status === 'ready' ? COLORS.red : COLORS.inkSoft,
        6,
        'right',
      )
    })
    if (start > 0) text(ctx, '^', 154, 18, COLORS.inkSoft, 6, 'right')
    if (start + LIST_ROWS < ACHIEVEMENTS.length) text(ctx, 'v', 154, 95, COLORS.inkSoft, 6, 'right')

    const selected = ACHIEVEMENTS[this.index]
    const status = achievementStatus(p, selected)
    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 99, 144, 1)
    text(ctx, `${selected.category} · ${selected.title}`, 10, 102, COLORS.ink, 6)
    wrap(ctx, selected.desc, 144, 6).slice(0, 2).forEach((row, i) => {
      text(ctx, row, 10, 112 + i * 8, COLORS.inkSoft, 6)
    })
    text(ctx, `REWARD ${rewardText(selected.reward)}`, 10, 125, status === 'ready' ? COLORS.red : COLORS.inkSoft, 6)
    text(ctx, 'A: claim  START: card  B: back', 80, 133, COLORS.inkSoft, 6, 'center')
  }
}

/** Wrap at a given pixel font size; render/ui's helper is fixed at 8px. */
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
