import type { Game } from '../game'
import { COLORS } from '../constants'
import { ITEMS, SHOP_STOCK_TIDE } from '../data/items'
import { HELD_ITEMS, HELD_SHOP_STOCK } from '../data/heldItems'
import { panel, text } from '../render/ui'
import type { HeldItemId, ItemId } from '../types'
import type { Scene } from './scene'

const ROWS = 6
type Tab = 'items' | 'held'

export class ShopScene implements Scene {
  opaque = false
  private game: Game
  private tab: Tab = 'items'
  private index = 0
  private items: ItemId[]
  private held: HeldItemId[]

  constructor(game: Game, items: ItemId[] = SHOP_STOCK_TIDE, held: HeldItemId[] = HELD_SHOP_STOCK) {
    this.game = game
    this.items = items
    this.held = held
  }

  onPush() {
    this.game.audio.sfx('confirm')
  }

  private stock(): (ItemId | HeldItemId)[] {
    return this.tab === 'items' ? this.items : this.held
  }

  private def() {
    const id = this.stock()[this.index]
    return this.tab === 'items' ? ITEMS[id as ItemId] : HELD_ITEMS[id as HeldItemId]
  }

  update() {
    const input = this.game.input
    const stock = this.stock()
    if (input.anyPressed('up')) {
      this.index = (this.index + stock.length - 1) % stock.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % stock.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('left', 'right')) {
      this.tab = this.tab === 'items' ? 'held' : 'items'
      this.index = 0
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      this.buy()
    }
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  private buy() {
    const id = this.stock()[this.index]
    const item = this.def()
    const player = this.game.state.player
    if (player.money < item.price) {
      this.game.audio.sfx('bump')
      this.game.notify('Not enough money.')
      return
    }
    player.money -= item.price
    if (this.tab === 'items') {
      const itemId = id as ItemId
      player.bag[itemId] = (player.bag[itemId] ?? 0) + 1
    } else {
      const heldId = id as HeldItemId
      player.heldItems[heldId] = (player.heldItems[heldId] ?? 0) + 1
    }
    this.game.audio.sfx('confirm')
    this.game.notify(`Bought ${item.name}.`)
    this.game.refresh()
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'BEAST MART', 10, 8, COLORS.ink, 8)
    text(ctx, `$${this.game.state.player.money}`, 150, 8, COLORS.gold, 8, 'right')

    text(ctx, 'ITEMS', 14, 21, this.tab === 'items' ? COLORS.ink : COLORS.inkSoft, 7)
    text(ctx, 'HELD', 70, 21, this.tab === 'held' ? COLORS.ink : COLORS.inkSoft, 7)
    ctx.fillStyle = COLORS.red
    ctx.fillRect(this.tab === 'items' ? 14 : 70, 30, 18, 1)

    const stock = this.stock()
    const start = Math.max(0, Math.min(this.index - Math.floor(ROWS / 2), Math.max(0, stock.length - ROWS)))
    stock.slice(start, start + ROWS).forEach((id, i) => {
      const index = start + i
      const y = 37 + i * 13
      const item = this.tab === 'items' ? ITEMS[id as ItemId] : HELD_ITEMS[id as HeldItemId]
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 13)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 2, 2, 4)
      }
      text(ctx, item.name, 14, y, COLORS.ink, 8)
      text(ctx, `$${item.price}`, 150, y, COLORS.ink, 8, 'right')
    })
    if (start > 0) text(ctx, '^', 155, 34, COLORS.inkSoft, 6, 'right')
    if (start + ROWS < stock.length) text(ctx, 'v', 155, 104, COLORS.inkSoft, 6, 'right')

    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 115, 144, 1)
    text(ctx, this.def().desc, 10, 118, COLORS.inkSoft, 7)
    text(ctx, 'A: buy   B: leave', 80, 132, COLORS.inkSoft, 7, 'center')
  }
}
