import type { Game } from '../game'
import { COLORS } from '../constants'
import { HELD_ITEMS, HELD_ITEM_IDS } from '../data/heldItems'
import { nameOf } from '../monster'
import { panel, text } from '../render/ui'
import type { HeldItemId, Monster } from '../types'
import type { Scene } from './scene'

const ROWS = 5
type Entry = { id: HeldItemId | 'remove'; count: number }

export class HeldItemScene implements Scene {
  opaque = false
  private game: Game
  private mon: Monster
  private index = 0

  constructor(game: Game, mon: Monster) {
    this.game = game
    this.mon = mon
  }

  private entries(): Entry[] {
    const list: Entry[] = []
    if (this.mon.heldItem) list.push({ id: 'remove', count: 1 })
    const owned = this.game.state.player.heldItems
    for (const id of HELD_ITEM_IDS) {
      const count = owned[id] ?? 0
      if (count > 0) list.push({ id, count })
    }
    return list
  }

  update() {
    const input = this.game.input
    const list = this.entries()
    if (list.length === 0) {
      if (input.anyPressed('a', 'b')) {
        this.game.audio.sfx('cancel')
        this.game.pop()
      }
      return
    }
    if (input.anyPressed('up')) {
      this.index = (this.index + list.length - 1) % list.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % list.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
      return
    }
    if (input.justPressed('a')) {
      this.equip(list[this.index])
    }
  }

  private equip(entry: Entry) {
    if (!entry) return
    const player = this.game.state.player
    if (entry.id === 'remove') {
      if (!this.mon.heldItem) return
      const old = this.mon.heldItem
      player.heldItems[old] = (player.heldItems[old] ?? 0) + 1
      this.mon.heldItem = undefined
      this.game.notify(`${nameOf(this.mon)} put the ${HELD_ITEMS[old].name} back.`)
    } else {
      if ((player.heldItems[entry.id] ?? 0) <= 0) return
      if (this.mon.heldItem) {
        const old = this.mon.heldItem
        player.heldItems[old] = (player.heldItems[old] ?? 0) + 1
      }
      player.heldItems[entry.id] = (player.heldItems[entry.id] ?? 0) - 1
      if ((player.heldItems[entry.id] ?? 0) <= 0) delete player.heldItems[entry.id]
      this.mon.heldItem = entry.id
      this.game.notify(`${nameOf(this.mon)} is holding ${HELD_ITEMS[entry.id].name}.`)
    }
    this.game.audio.sfx('confirm')
    this.game.refresh()
    this.game.pop()
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'HELD ITEM', 10, 8, COLORS.ink, 8)
    text(ctx, `For ${nameOf(this.mon)}`, 150, 8, COLORS.inkSoft, 6, 'right')

    const list = this.entries()
    if (list.length === 0) {
      text(ctx, 'You have no held items.', 80, 62, COLORS.inkSoft, 8, 'center')
      text(ctx, 'B: back', 80, 126, COLORS.inkSoft, 8, 'center')
      return
    }

    const start = Math.max(0, Math.min(this.index - Math.floor(ROWS / 2), Math.max(0, list.length - ROWS)))
    list.slice(start, start + ROWS).forEach((entry, i) => {
      const index = start + i
      const y = 24 + i * 14
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 13)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 2, 2, 4)
      }
      const label = entry.id === 'remove' ? 'Remove held item' : HELD_ITEMS[entry.id].name
      text(ctx, label, 14, y, COLORS.ink, 8)
      if (entry.id !== 'remove') text(ctx, `x${entry.count}`, 150, y, COLORS.ink, 8, 'right')
    })
    if (start > 0) text(ctx, '^', 155, 88, COLORS.inkSoft, 6, 'right')
    if (start + ROWS < list.length) text(ctx, 'v', 155, 92, COLORS.inkSoft, 6, 'right')

    const selected = list[this.index]
    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 101, 144, 1)
    const desc =
      selected?.id === 'remove'
        ? 'Return the item to your bag.'
        : selected
          ? HELD_ITEMS[selected.id].desc
          : ''
    text(ctx, desc, 10, 108, COLORS.inkSoft, 7)
    text(ctx, 'A: hold   B: back', 80, 126, COLORS.inkSoft, 8, 'center')
  }
}
