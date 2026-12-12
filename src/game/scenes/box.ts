import type { Game } from '../game'
import { COLORS } from '../constants'
import { SPECIES } from '../data/species'
import { HELD_ITEMS } from '../data/heldItems'
import { nameOf, statusLabel } from '../monster'
import { BOX_SORTS, BOX_SORT_LABELS, sortBox, type BoxSort } from '../qol'
import { drawMonster } from '../render/monsters'
import { hpBar, panel, text } from '../render/ui'
import type { Scene } from './scene'

const ROWS = 4

/** Storage for beasts caught while the team is full, with withdraw and swap. */
export class BoxScene implements Scene {
  opaque = false
  private game: Game
  private index = 0
  private sortIndex = 0
  private swapping = false
  private partyIndex = 0

  constructor(game: Game) {
    this.game = game
  }

  private box() {
    return this.game.state.player.box
  }

  private party() {
    return this.game.state.player.party
  }

  private sortMode(): BoxSort {
    return BOX_SORTS[this.sortIndex]
  }

  private cycleSort(delta: number) {
    const box = this.box()
    if (box.length === 0) return
    const selected = box[this.index]
    this.sortIndex = (this.sortIndex + delta + BOX_SORTS.length) % BOX_SORTS.length
    const sorted = sortBox(box, this.sortMode())
    box.splice(0, box.length, ...sorted)
    this.index = Math.max(0, selected ? box.indexOf(selected) : 0)
    this.game.audio.sfx('select')
  }

  update() {
    const input = this.game.input
    if (this.swapping) {
      this.updateSwap()
      return
    }

    const box = this.box()
    if (box.length === 0) {
      if (input.anyPressed('a', 'b')) {
        this.game.audio.sfx('cancel')
        this.game.pop()
      }
      return
    }

    if (input.anyPressed('up')) {
      this.index = (this.index + box.length - 1) % box.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % box.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('left')) this.cycleSort(-1)
    if (input.anyPressed('right')) this.cycleSort(1)
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
      return
    }
    if (input.justPressed('a')) this.withdraw()
  }

  private withdraw() {
    const box = this.box()
    const mon = box[this.index]
    if (!mon) return
    if (this.party().length < 6) {
      box.splice(this.index, 1)
      this.party().push(mon)
      this.index = Math.min(this.index, Math.max(0, box.length - 1))
      this.game.audio.sfx('confirm')
      this.game.notify(`${nameOf(mon)} joined your team.`)
      this.game.refresh()
      return
    }
    this.swapping = true
    this.partyIndex = 0
    this.game.audio.sfx('select')
  }

  private updateSwap() {
    const input = this.game.input
    const party = this.party()
    if (input.anyPressed('up')) {
      this.partyIndex = (this.partyIndex + party.length - 1) % party.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.partyIndex = (this.partyIndex + 1) % party.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('b')) {
      this.swapping = false
      this.game.audio.sfx('cancel')
      return
    }
    if (!input.justPressed('a')) return

    const box = this.box()
    const incoming = box[this.index]
    const outgoing = party[this.partyIndex]
    if (!incoming || !outgoing) return
    box[this.index] = outgoing
    party[this.partyIndex] = incoming
    this.swapping = false
    this.game.audio.sfx('confirm')
    this.game.notify(`${nameOf(incoming)} joined the team; ${nameOf(outgoing)} went to the box.`)
    this.game.refresh()
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'BEAST BOX', 10, 8, COLORS.ink, 8)
    text(ctx, `${this.box().length} stored  ${this.party().length}/6 team`, 150, 8, COLORS.inkSoft, 6, 'right')
    text(ctx, `SORT: ${BOX_SORT_LABELS[this.sortMode()]}`, 150, 16, COLORS.inkSoft, 6, 'right')

    if (this.swapping) {
      this.renderSwap(ctx)
      return
    }

    const box = this.box()
    if (box.length === 0) {
      text(ctx, 'The box is empty.', 80, 62, COLORS.inkSoft, 8, 'center')
      text(ctx, 'B: back', 80, 126, COLORS.inkSoft, 8, 'center')
      return
    }

    const start = Math.max(0, Math.min(this.index - Math.floor(ROWS / 2), Math.max(0, box.length - ROWS)))
    box.slice(start, start + ROWS).forEach((mon, i) => {
      const index = start + i
      const y = 24 + i * 18
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 3, 148, 17)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 3, 2, 4)
      }
      drawMonster(ctx, mon.species, 12, y - 3, 0.7, false, false, mon.variant)
      text(ctx, nameOf(mon), 31, y, COLORS.ink, 8)
      text(ctx, `Lv${mon.level}  ${SPECIES[mon.species].types.join('/')}`, 31, y + 8, COLORS.inkSoft, 6)
      hpBar(ctx, 102, y + 5, 24, mon.hp / mon.maxHp, 3)
      text(ctx, `${mon.hp}/${mon.maxHp}`, 150, y + 3, COLORS.inkSoft, 6, 'right')
    })
    if (start > 0) text(ctx, '^', 155, 20, COLORS.inkSoft, 6, 'right')
    if (start + ROWS < box.length) text(ctx, 'v', 155, 96, COLORS.inkSoft, 6, 'right')

    const selected = box[this.index]
    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 104, 144, 1)
    if (selected) {
      const held = selected.heldItem ? HELD_ITEMS[selected.heldItem].name : 'no held item'
      const status = statusLabel(selected.status)
      text(ctx, `${held}${status ? `  ${status}` : ''}`, 10, 109, COLORS.inkSoft, 6)
      const desc = SPECIES[selected.species].desc
      text(ctx, desc.length > 42 ? `${desc.slice(0, 39)}...` : desc, 10, 118, COLORS.inkSoft, 6)
    }
    text(ctx, 'A: withdraw  L/R: sort  B: back', 80, 130, COLORS.inkSoft, 7, 'center')
  }

  private renderSwap(ctx: CanvasRenderingContext2D) {
    text(ctx, 'Swap with which teammate?', 80, 21, COLORS.ink, 7, 'center')
    this.party().forEach((mon, i) => {
      const y = 34 + i * 16
      if (i === this.partyIndex) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 15)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 3, 2, 4)
      }
      text(ctx, nameOf(mon), 16, y, COLORS.ink, 8)
      text(ctx, `Lv${mon.level}`, 96, y, COLORS.inkSoft, 6)
      hpBar(ctx, 118, y + 5, 28, mon.hp / mon.maxHp, 3)
    })
    text(ctx, 'A: swap   B: cancel', 80, 133, COLORS.inkSoft, 7, 'center')
  }
}
