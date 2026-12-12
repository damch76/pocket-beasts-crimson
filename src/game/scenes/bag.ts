import type { Game } from '../game'
import { COLORS } from '../constants'
import { ITEMS } from '../data/items'
import { nameOf } from '../monster'
import { panel, text } from '../render/ui'
import type { ItemId } from '../types'
import type { Scene } from './scene'
import { PartyScene } from './party'

const LIST_ROWS = 6

export class BagScene implements Scene {
  opaque = false
  private game: Game
  private index = 0
  private onUse?: (item: ItemId) => void

  constructor(game: Game, onUse?: (item: ItemId) => void) {
    this.game = game
    this.onUse = onUse
  }

  private entries(): { id: ItemId; count: number }[] {
    const bag = this.game.state.player.bag
    return (Object.keys(bag) as ItemId[])
      .filter((id) => (bag[id] ?? 0) > 0)
      .map((id) => ({ id, count: bag[id] ?? 0 }))
  }

  update() {
    const input = this.game.input
    const items = this.entries()
    if (items.length === 0) {
      if (input.anyPressed('a', 'b')) this.game.pop()
      return
    }
    if (input.anyPressed('up')) {
      this.index = (this.index + items.length - 1) % items.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % items.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      const item = items[this.index]
      if (this.onUse) {
        this.game.pop()
        this.onUse(item.id)
      } else {
        this.useOutside(item.id)
      }
    }
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  private useOutside(id: ItemId) {
    const def = ITEMS[id]
    const bag = this.game.state.player.bag
    if (def.kind === 'ball') {
      this.game.notify('You can only throw that in a wild battle.')
      return
    }
    if (def.kind === 'heal') {
      this.game.push(
        new PartyScene(this.game, (i) => {
          const mon = this.game.state.player.party[i]
          if (!mon) return
          if (mon.hp >= mon.maxHp) {
            this.game.notify(`${nameOf(mon)} is already at full HP.`)
            return
          }
          mon.hp = Math.min(mon.maxHp, mon.hp + (def.amount ?? 20))
          bag[id] = (bag[id] ?? 0) - 1
          if ((bag[id] ?? 0) <= 0) delete bag[id]
          this.game.audio.sfx('heal')
          this.game.refresh()
          this.game.say([`${def.name} restored HP.`])
        }),
      )
      return
    }
    if (def.kind === 'cure') {
      const poisonOnly = id === 'antidote'
      const mon = this.game.state.player.party.find(
        (m) => m.status && (!poisonOnly || m.status === 'psn' || m.status === 'tox'),
      )
      if (!mon) {
        this.game.notify(poisonOnly ? 'No poisoned beast in the party.' : 'No beast needs curing.')
        return
      }
      mon.status = null
      mon.statusTurns = 0
      bag[id] = (bag[id] ?? 0) - 1
      if ((bag[id] ?? 0) <= 0) delete bag[id]
      this.game.refresh()
      this.game.say([`${def.name} cured the status.`])
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'BAG', 10, 8, COLORS.ink, 8)
    const items = this.entries()
    if (items.length === 0) {
      text(ctx, 'Your bag is empty.', 80, 68, COLORS.inkSoft, 8, 'center')
      return
    }
    const start = Math.max(0, Math.min(this.index - Math.floor(LIST_ROWS / 2), Math.max(0, items.length - LIST_ROWS)))
    items.slice(start, start + LIST_ROWS).forEach((entry, i) => {
      const index = start + i
      const y = 24 + i * 13
      const def = ITEMS[entry.id]
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 13)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 2, 2, 4)
      }
      text(ctx, def.name, 14, y, COLORS.ink, 8)
      text(ctx, `x${entry.count}`, 150, y, COLORS.ink, 8, 'right')
    })
    if (start > 0) text(ctx, '^', 155, 21, COLORS.inkSoft, 6, 'right')
    if (start + LIST_ROWS < items.length) text(ctx, 'v', 155, 104, COLORS.inkSoft, 6, 'right')
    const selected = items[this.index]
    if (selected) {
      ctx.fillStyle = COLORS.boxShade
      ctx.fillRect(8, 112, 144, 1)
      text(ctx, ITEMS[selected.id].desc, 10, 116, COLORS.inkSoft, 7)
    }
    text(ctx, 'A: use   B: back', 80, 130, COLORS.inkSoft, 8, 'center')
  }
}
