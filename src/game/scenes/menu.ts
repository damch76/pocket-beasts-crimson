import type { Game } from '../game'
import { COLORS } from '../constants'
import { drawMonster } from '../render/monsters'
import { panel, text } from '../render/ui'
import type { Scene } from './scene'
import { BagScene } from './bag'
import { JournalScene } from './journal'
import { PartyScene } from './party'
import { TrainerCardScene } from './trainerCard'
import { SettingsScene } from './settings'
import { SaveToolsScene } from './saveTools'
import { ACHIEVEMENTS, achievementCount } from '../data/achievements'

const ITEMS = ['BEASTS', 'JOURNAL', 'CARD', 'BAG', 'SAVE DATA', 'OPTIONS', 'SAVE', 'CLOSE']

export class MenuScene implements Scene {
  opaque = false
  private game: Game
  private index = 0

  constructor(game: Game) {
    this.game = game
  }

  update() {
    const input = this.game.input
    if (input.anyPressed('up')) {
      this.index = (this.index + ITEMS.length - 1) % ITEMS.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % ITEMS.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      this.game.audio.sfx('confirm')
      switch (ITEMS[this.index]) {
        case 'BEASTS':
          this.game.push(new PartyScene(this.game))
          break
        case 'JOURNAL':
          this.game.push(new JournalScene(this.game))
          break
        case 'CARD':
          this.game.push(new TrainerCardScene(this.game))
          break
        case 'BAG':
          this.game.push(new BagScene(this.game))
          break
        case 'SAVE DATA':
          this.game.push(new SaveToolsScene(this.game))
          break
        case 'OPTIONS':
          this.game.push(new SettingsScene(this.game))
          break
        case 'SAVE':
          this.game.save()
          break
        case 'CLOSE':
          this.game.pop()
          break
        default:
          break
      }
    }
    if (input.anyPressed('b', 'start')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    const p = this.game.state.player
    panel(ctx, 3, 3, 92, 68)
    text(ctx, p.name.toUpperCase(), 9, 8, COLORS.ink, 8)
    text(ctx, 'TRAINER CARD', 9, 18, COLORS.inkSoft, 6)
    text(ctx, `Badges: ${p.badges}`, 9, 28, COLORS.ink, 7)
    text(ctx, `Money: $${p.money}`, 9, 37, COLORS.ink, 7)
    text(ctx, `Beasts: ${p.party.length}`, 9, 46, COLORS.ink, 7)
    text(ctx, `Medals: ${achievementCount(p)}/${ACHIEVEMENTS.length}`, 9, 55, COLORS.inkSoft, 6)
    const first = p.party[0]
    if (first) drawMonster(ctx, first.species, 64, 32, 0.9, false, false, first.variant)

    panel(ctx, 98, 3, 59, 14 + ITEMS.length * 12)
    ITEMS.forEach((item, i) => {
      const y = 9 + i * 12
      if (i === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(101, y - 1, 53, 12)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(103, y + 3, 3, 3)
      }
      text(ctx, item, 110, y, COLORS.ink, 7)
    })
    text(ctx, 'START: close', 80, 127, 'rgba(248,244,232,0.92)', 8, 'center')
  }
}
