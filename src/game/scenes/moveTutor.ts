import type { Game } from '../game'
import { COLORS } from '../constants'
import { MOVES } from '../data/moves'
import { SPECIES } from '../data/species'
import { nameOf } from '../monster'
import { forgetMove, learnMove, learnableMoves } from '../moves'
import { panel, text } from '../render/ui'
import type { Monster } from '../types'
import type { Scene } from './scene'

const REMEMBER_COST = 300
const ROWS = 5
const MENU = ['REMEMBER', 'FORGET', 'BACK'] as const

type Phase = 'party' | 'menu' | 'remember' | 'forget' | 'replace'

function windowStart(index: number, length: number, size = ROWS): number {
  return Math.max(0, Math.min(index - Math.floor(size / 2), Math.max(0, length - size)))
}

/** Orin remembers old moves for a small fee and can help a beast forget one. */
export class MoveTutorScene implements Scene {
  opaque = false
  private game: Game
  private phase: Phase = 'party'
  private partyIndex = 0
  private menuIndex = 0
  private listIndex = 0
  private pendingMove?: string

  constructor(game: Game) {
    this.game = game
  }

  onPush() {
    this.game.audio.sfx('confirm')
  }

  private party(): Monster[] {
    return this.game.state.player.party
  }

  private mon(): Monster | undefined {
    return this.party()[this.partyIndex]
  }

  private learnable(): { id: string; name: string; level: number }[] {
    const mon = this.mon()
    return mon ? learnableMoves(mon) : []
  }

  update() {
    const input = this.game.input
    const mon = this.mon()
    if (!mon) {
      if (input.anyPressed('a', 'b')) this.game.pop()
      return
    }

    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.back()
      return
    }

    if (this.phase === 'party') {
      if (input.anyPressed('up')) {
        this.partyIndex = (this.partyIndex + this.party().length - 1) % this.party().length
        this.game.audio.sfx('select')
      }
      if (input.anyPressed('down')) {
        this.partyIndex = (this.partyIndex + 1) % this.party().length
        this.game.audio.sfx('select')
      }
      if (input.justPressed('a')) {
        this.game.audio.sfx('confirm')
        this.phase = 'menu'
        this.menuIndex = 0
      }
      return
    }

    if (this.phase === 'menu') {
      if (input.anyPressed('up')) {
        this.menuIndex = (this.menuIndex + MENU.length - 1) % MENU.length
        this.game.audio.sfx('select')
      }
      if (input.anyPressed('down')) {
        this.menuIndex = (this.menuIndex + 1) % MENU.length
        this.game.audio.sfx('select')
      }
      if (input.justPressed('a')) this.chooseMenu()
      return
    }

    if (this.phase === 'remember') {
      const list = this.learnable()
      if (list.length === 0) {
        this.phase = 'menu'
        return
      }
      if (input.anyPressed('up')) {
        this.listIndex = (this.listIndex + list.length - 1) % list.length
        this.game.audio.sfx('select')
      }
      if (input.anyPressed('down')) {
        this.listIndex = (this.listIndex + 1) % list.length
        this.game.audio.sfx('select')
      }
      if (input.justPressed('a')) this.remember(list[this.listIndex].id)
      return
    }

    if (this.phase === 'forget' || this.phase === 'replace') {
      const moves = mon.moves
      if (input.anyPressed('up')) {
        this.listIndex = (this.listIndex + moves.length - 1) % moves.length
        this.game.audio.sfx('select')
      }
      if (input.anyPressed('down')) {
        this.listIndex = (this.listIndex + 1) % moves.length
        this.game.audio.sfx('select')
      }
      if (input.justPressed('a')) {
        if (this.phase === 'forget') this.forget(this.listIndex)
        else this.replace(this.listIndex)
      }
    }
  }

  private back() {
    if (this.phase === 'party') {
      this.game.pop()
      return
    }
    if (this.phase === 'replace') {
      this.phase = 'remember'
      this.pendingMove = undefined
      this.listIndex = 0
      return
    }
    if (this.phase === 'menu') {
      this.phase = 'party'
      this.menuIndex = 0
      return
    }
    this.phase = 'menu'
    this.listIndex = 0
  }

  private chooseMenu() {
    const mon = this.mon()
    if (!mon) return
    const choice = MENU[this.menuIndex]
    if (choice === 'REMEMBER') {
      if (this.learnable().length === 0) {
        this.game.notify('There are no moves left to remember.')
        return
      }
      this.game.audio.sfx('confirm')
      this.phase = 'remember'
      this.listIndex = 0
      return
    }
    if (choice === 'FORGET') {
      if (mon.moves.length <= 1) {
        this.game.audio.sfx('bump')
        this.game.notify('A beast must keep at least one move.')
        return
      }
      this.game.audio.sfx('confirm')
      this.phase = 'forget'
      this.listIndex = 0
      return
    }
    this.phase = 'party'
    this.game.audio.sfx('cancel')
  }

  private remember(moveId: string) {
    const mon = this.mon()
    if (!mon) return
    if (this.game.state.player.money < REMEMBER_COST) {
      this.game.audio.sfx('bump')
      this.game.notify(`Orin asks for $${REMEMBER_COST}.`)
      return
    }
    if (mon.moves.length >= 4) {
      this.game.audio.sfx('confirm')
      this.pendingMove = moveId
      this.phase = 'replace'
      this.listIndex = 0
      return
    }
    const result = learnMove(mon, moveId)
    if (!result.ok) {
      this.game.notify(result.message)
      return
    }
    this.game.state.player.money -= REMEMBER_COST
    this.game.audio.sfx('level')
    this.game.refresh()
    this.phase = 'menu'
    this.game.say([result.message, `Orin: That will be $${REMEMBER_COST}.`])
  }

  private replace(index: number) {
    const mon = this.mon()
    if (!mon || !this.pendingMove) return
    const result = learnMove(mon, this.pendingMove, index)
    if (!result.ok) {
      this.game.notify(result.message)
      return
    }
    this.game.state.player.money -= REMEMBER_COST
    this.game.audio.sfx('level')
    this.game.refresh()
    this.pendingMove = undefined
    this.phase = 'menu'
    this.game.say([result.message, `Orin: That will be $${REMEMBER_COST}.`])
  }

  private forget(index: number) {
    const mon = this.mon()
    if (!mon) return
    const result = forgetMove(mon, index)
    if (!result.ok) {
      this.game.audio.sfx('bump')
      this.game.notify(result.message)
      return
    }
    this.game.audio.sfx('confirm')
    this.game.refresh()
    this.phase = 'menu'
    this.game.notify(result.message)
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'MOVE TUTOR', 10, 8, COLORS.ink, 8)
    text(ctx, `$${this.game.state.player.money}`, 150, 8, COLORS.gold, 8, 'right')

    const mon = this.mon()
    if (!mon) {
      text(ctx, 'You have no beasts yet.', 80, 64, COLORS.inkSoft, 8, 'center')
      return
    }
    const species = SPECIES[mon.species]
    text(ctx, `${nameOf(mon)}  Lv${mon.level}  ${species.types.join('/')}`, 10, 20, COLORS.ink, 7)

    if (this.phase === 'party') {
      this.party().forEach((entry, i) => {
        const y = 34 + i * 15
        if (i === this.partyIndex) {
          ctx.fillStyle = 'rgba(36,28,48,0.1)'
          ctx.fillRect(6, y - 2, 148, 14)
          ctx.fillStyle = COLORS.red
          ctx.fillRect(8, y + 2, 2, 4)
        }
        text(ctx, nameOf(entry), 16, y, COLORS.ink, 8)
        text(ctx, `Lv${entry.level}`, 92, y, COLORS.inkSoft, 7)
        text(ctx, `${entry.moves.length}/4 moves`, 150, y, COLORS.inkSoft, 7, 'right')
      })
      text(ctx, 'A: choose   B: leave', 80, 132, COLORS.inkSoft, 7, 'center')
      return
    }

    if (this.phase === 'menu') {
      text(ctx, 'Orin: I can wake an old move, or help one rest.', 10, 34, COLORS.inkSoft, 7)
      MENU.forEach((item, i) => {
        const y = 52 + i * 14
        if (i === this.menuIndex) {
          ctx.fillStyle = 'rgba(36,28,48,0.1)'
          ctx.fillRect(10, y - 2, 140, 13)
          ctx.fillStyle = COLORS.red
          ctx.fillRect(12, y + 2, 2, 4)
        }
        text(ctx, item, 20, y, COLORS.ink, 8)
      })
      text(ctx, `Remember costs $${REMEMBER_COST}.`, 10, 104, COLORS.inkSoft, 7)
      text(ctx, 'A: choose   B: back', 80, 132, COLORS.inkSoft, 7, 'center')
      return
    }

    if (this.phase === 'remember') {
      const list = this.learnable()
      text(ctx, 'REMEMBER A MOVE', 10, 32, COLORS.ink, 7)
      const start = windowStart(this.listIndex, list.length)
      list.slice(start, start + ROWS).forEach((entry, i) => {
        const index = start + i
        const y = 42 + i * 13
        if (index === this.listIndex) {
          ctx.fillStyle = 'rgba(36,28,48,0.1)'
          ctx.fillRect(6, y - 2, 148, 13)
          ctx.fillStyle = COLORS.red
          ctx.fillRect(8, y + 2, 2, 4)
        }
        const move = MOVES[entry.id]
        text(ctx, move.name, 16, y, COLORS.ink, 8)
        text(ctx, `Lv${entry.level}  ${move.type.toUpperCase()}`, 150, y, COLORS.inkSoft, 6, 'right')
      })
      if (start > 0) text(ctx, '^', 155, 38, COLORS.inkSoft, 6, 'right')
      if (start + ROWS < list.length) text(ctx, 'v', 155, 101, COLORS.inkSoft, 6, 'right')
      text(ctx, `A: learn $${REMEMBER_COST}   B: back`, 80, 132, COLORS.inkSoft, 7, 'center')
      return
    }

    const replacing = this.phase === 'replace'
    text(ctx, replacing ? 'FORGET WHICH MOVE?' : 'FORGET A MOVE', 10, 32, COLORS.ink, 7)
    if (replacing && this.pendingMove) {
      text(ctx, `Learning: ${MOVES[this.pendingMove].name}`, 10, 40, COLORS.inkSoft, 6)
    }
    mon.moves.forEach((slot, i) => {
      const y = (replacing ? 50 : 42) + i * 13
      if (i === this.listIndex) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 13)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 2, 2, 4)
      }
      const move = MOVES[slot.id]
      text(ctx, move.name, 16, y, COLORS.ink, 8)
      text(ctx, `${move.type.toUpperCase()}  ${slot.pp}/${slot.maxPp}`, 150, y, COLORS.inkSoft, 6, 'right')
    })
    text(ctx, replacing ? 'A: replace   B: back' : 'A: forget   B: back', 80, 132, COLORS.inkSoft, 7, 'center')
  }
}
