import type { Game } from '../game'
import { COLORS } from '../constants'
import { SPECIES } from '../data/species'
import { MOVES } from '../data/moves'
import { HELD_ITEMS } from '../data/heldItems'
import { TRAITS } from '../data/traits'
import { nameOf, statusLabel, xpForLevel } from '../monster'
import { drawMonster } from '../render/monsters'
import { hpBar, panel, text } from '../render/ui'
import type { Monster } from '../types'
import type { Scene } from './scene'
import { HeldItemScene } from './heldItem'
import { BoxScene } from './box'
import { MoveOrderScene } from './moveOrder'
import { NameScene } from './name'

const ACTIONS = ['HELD ITEM', 'MOVE ORDER', 'NICKNAME', 'BACK'] as const

export class PartyScene implements Scene {
  opaque = false
  private game: Game
  private index = 0
  private summary = false
  private actions = false
  private actionIndex = 0
  private onPick?: (index: number) => void
  private forced: boolean

  constructor(game: Game, onPick?: (index: number) => void, forced = false) {
    this.game = game
    this.onPick = onPick
    this.forced = forced
  }

  private party() {
    return this.game.state.player.party
  }

  update() {
    const input = this.game.input
    const party = this.party()
    if (party.length === 0) {
      if (input.justPressed('a') || input.justPressed('b')) this.game.pop()
      return
    }
    if (this.summary) {
      const mon = party[this.index]
      if (this.actions && mon) {
        this.actionInput(mon)
        return
      }
      if (!this.onPick && input.justPressed('start') && mon) {
        this.deposit(mon)
        return
      }
      if (input.justPressed('a') && mon && !this.onPick) {
        this.game.audio.sfx('confirm')
        this.actions = true
        this.actionIndex = 0
        return
      }
      if (input.anyPressed('b') || (input.justPressed('a') && this.onPick)) {
        this.summary = false
        this.game.audio.sfx('cancel')
      }
      return
    }
    if (input.anyPressed('up')) {
      this.index = (this.index + party.length - 1) % party.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % party.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      this.game.audio.sfx('confirm')
      if (this.onPick) {
        const pick = this.index
        this.game.pop()
        this.onPick(pick)
      } else {
        this.summary = true
      }
    }
    if (input.justPressed('b') && !this.forced) {
      this.game.audio.sfx('cancel')
      this.game.pop()
      return
    }
    if (!this.onPick && input.justPressed('start')) {
      this.game.audio.sfx('confirm')
      this.game.push(new BoxScene(this.game))
    }
  }

  private actionInput(mon: Monster) {
    const input = this.game.input
    if (input.anyPressed('up')) {
      this.actionIndex = (this.actionIndex + ACTIONS.length - 1) % ACTIONS.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.actionIndex = (this.actionIndex + 1) % ACTIONS.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('b')) {
      this.actions = false
      this.game.audio.sfx('cancel')
      return
    }
    if (!input.justPressed('a')) return
    const action = ACTIONS[this.actionIndex]
    if (action === 'BACK') {
      this.actions = false
      this.game.audio.sfx('cancel')
      return
    }
    this.actions = false
    this.game.audio.sfx('confirm')
    if (action === 'HELD ITEM') this.game.push(new HeldItemScene(this.game, mon))
    else if (action === 'MOVE ORDER') this.game.push(new MoveOrderScene(this.game, mon))
    else this.game.push(new NameScene(this.game, mon, () => this.game.refresh()))
  }

  private deposit(mon: Monster) {
    if (this.party().length <= 1) {
      this.game.audio.sfx('bump')
      this.game.notify('Keep at least one beast on the team.')
      return
    }
    this.party().splice(this.index, 1)
    this.game.state.player.box.push(mon)
    this.index = Math.min(this.index, Math.max(0, this.party().length - 1))
    this.summary = false
    this.game.audio.sfx('confirm')
    this.game.notify(`${nameOf(mon)} was sent to the box.`)
    this.game.refresh()
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'YOUR BEASTS', 10, 8, COLORS.ink, 8)
    text(ctx, `${this.game.state.player.badges} badge${this.game.state.player.badges === 1 ? '' : 's'}`, 150, 8, COLORS.inkSoft, 6, 'right')

    const party = this.party()
    if (party.length === 0) {
      text(ctx, 'You have no beasts yet.', 80, 64, COLORS.inkSoft, 8, 'center')
      return
    }

    if (this.summary) {
      this.renderSummary(ctx)
      return
    }

    party.forEach((mon, i) => {
      const y = 20 + i * 19
      if (i === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 1, 148, 18)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 6, 2, 4)
      }
      drawMonster(ctx, mon.species, 12, y - 2, 0.8, false, false, mon.variant)
      text(ctx, nameOf(mon), 34, y + 1, COLORS.ink, 8)
      text(ctx, `Lv${mon.level}`, 34, y + 9, COLORS.inkSoft, 6)
      hpBar(ctx, 78, y + 6, 38, mon.hp / mon.maxHp, 3)
      text(ctx, `${mon.hp}/${mon.maxHp}`, 120, y + 4, COLORS.inkSoft, 6)
      const st = statusLabel(mon.status)
      if (st) text(ctx, st, 146, y + 4, COLORS.red, 6, 'right')
    })
    text(ctx, this.onPick ? 'A: choose   B: back' : 'A: details  START: box  B: back', 80, 127, COLORS.inkSoft, 7, 'center')
  }

  private renderSummary(ctx: CanvasRenderingContext2D) {
    const mon = this.party()[this.index]
    const species = SPECIES[mon.species]
    const trait = TRAITS[species.trait]
    drawMonster(ctx, mon.species, 130, 18, 1, false, false, mon.variant)
    text(ctx, nameOf(mon), 10, 20, COLORS.ink, 10)
    text(ctx, `Lv ${mon.level}   ${species.types.join(' / ')}`, 10, 32, COLORS.inkSoft, 7)
    hpBar(ctx, 10, 42, 54, mon.hp / mon.maxHp, 4)
    text(ctx, `${mon.hp}/${mon.maxHp} HP`, 68, 41, COLORS.ink, 6)
    text(ctx, `ATK ${mon.atk}  DEF ${mon.def}  SPA ${mon.spAtk}`, 10, 51, COLORS.inkSoft, 6)
    text(ctx, `SPD ${mon.spDef}  SPE ${mon.spd}`, 10, 59, COLORS.inkSoft, 6)
    text(ctx, trait.name, 10, 67, COLORS.ink, 6)
    text(ctx, trait.desc, 10, 75, COLORS.inkSoft, 6)
    const held = mon.heldItem ? HELD_ITEMS[mon.heldItem].name : 'none'
    const need = xpForLevel(mon.level + 1) - xpForLevel(mon.level)
    const have = mon.xp - xpForLevel(mon.level)
    text(ctx, `ITEM ${held}   XP ${Math.max(0, have)}/${need}`, 10, 83, COLORS.inkSoft, 6)

    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 91, 144, 1)

    if (this.actions) {
      text(ctx, 'ACTIONS', 10, 94, COLORS.ink, 7)
      ACTIONS.forEach((action, i) => {
        const y = 103 + i * 8
        if (i === this.actionIndex) {
          ctx.fillStyle = 'rgba(36,28,48,0.12)'
          ctx.fillRect(8, y - 1, 144, 9)
          ctx.fillStyle = COLORS.red
          ctx.fillRect(10, y + 2, 2, 3)
        }
        text(ctx, action, 17, y, COLORS.ink, 7)
      })
      text(ctx, 'A: choose   B: back', 80, 131, COLORS.inkSoft, 7, 'center')
      return
    }

    text(ctx, 'MOVES', 10, 94, COLORS.ink, 7)
    mon.moves.forEach((slot, i) => {
      const move = MOVES[slot.id]
      const y = 103 + i * 9
      const category = move.category === 'physical' ? 'PHY' : move.category === 'special' ? 'SPE' : 'STA'
      text(ctx, move.name, 12, y, COLORS.ink, 7)
      text(ctx, `${move.type.toUpperCase()} ${category}  ${slot.pp}/${slot.maxPp}`, 90, y, COLORS.inkSoft, 6)
    })
    text(ctx, 'A: actions  START: box  B: back', 80, 131, COLORS.inkSoft, 7, 'center')
  }
}
