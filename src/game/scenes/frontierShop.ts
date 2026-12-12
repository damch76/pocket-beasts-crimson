import type { Game } from '../game'
import { COLORS } from '../constants'
import { FRONTIER_SHOP, type FrontierShopEntry } from '../data/frontier'
import { HELD_ITEMS } from '../data/heldItems'
import { ITEMS } from '../data/items'
import { panel, text, wrapLines } from '../render/ui'
import type { HeldItemId, ItemId } from '../types'
import type { Scene } from './scene'

const ROWS = 7

/** The Battle Frontier's BP exchange. Prices are Battle Points, not money. */
export class FrontierShopScene implements Scene {
  opaque = false
  private game: Game
  private index = 0

  constructor(game: Game) {
    this.game = game
  }

  onPush() {
    this.game.audio.sfx('confirm')
  }

  private entry(): FrontierShopEntry {
    return FRONTIER_SHOP[this.index]
  }

  private name(entry: FrontierShopEntry): string {
    return entry.kind === 'item' ? ITEMS[entry.id as ItemId].name : HELD_ITEMS[entry.id as HeldItemId].name
  }

  private desc(entry: FrontierShopEntry): string {
    return entry.kind === 'item' ? ITEMS[entry.id as ItemId].desc : HELD_ITEMS[entry.id as HeldItemId].desc
  }

  update() {
    const input = this.game.input
    if (input.anyPressed('up')) {
      this.index = (this.index + FRONTIER_SHOP.length - 1) % FRONTIER_SHOP.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % FRONTIER_SHOP.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) this.buy()
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  private buy() {
    const entry = this.entry()
    const player = this.game.state.player
    if (player.bp < entry.cost) {
      this.game.audio.sfx('bump')
      this.game.notify('Not enough BP.')
      return
    }
    player.bp -= entry.cost
    if (entry.kind === 'item') {
      const id = entry.id as ItemId
      player.bag[id] = (player.bag[id] ?? 0) + 1
    } else {
      const id = entry.id as HeldItemId
      player.heldItems[id] = (player.heldItems[id] ?? 0) + 1
    }
    this.game.audio.sfx('confirm')
    this.game.notify(`Bought ${this.name(entry)}.`)
    this.game.refresh()
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'FRONTIER EXCHANGE', 10, 8, COLORS.ink, 8)
    text(ctx, `${this.game.state.player.bp} BP`, 150, 8, COLORS.gold, 8, 'right')

    const start = Math.max(0, Math.min(this.index - Math.floor(ROWS / 2), FRONTIER_SHOP.length - ROWS))
    FRONTIER_SHOP.slice(start, start + ROWS).forEach((entry, i) => {
      const index = start + i
      const y = 24 + i * 12
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 12)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 2, 2, 4)
      }
      text(ctx, entry.kind === 'item' ? 'ITEM' : 'HELD', 13, y + 2, COLORS.inkSoft, 5)
      text(ctx, this.name(entry), 38, y, COLORS.ink, 8)
      text(ctx, `${entry.cost} BP`, 150, y, COLORS.ink, 8, 'right')
    })
    if (start > 0) text(ctx, '^', 155, 20, COLORS.inkSoft, 6, 'right')
    if (start + ROWS < FRONTIER_SHOP.length) text(ctx, 'v', 155, 108, COLORS.inkSoft, 6, 'right')

    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 113, 144, 1)
    wrapLines(ctx, this.desc(this.entry()), 140)
      .slice(0, 2)
      .forEach((line, i) => text(ctx, line, 10, 114 + i * 8, COLORS.inkSoft, 6))
    text(ctx, `A: exchange   B: leave`, 80, 132, COLORS.inkSoft, 7, 'center')
  }
}
