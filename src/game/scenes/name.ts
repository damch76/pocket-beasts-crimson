import type { Game } from '../game'
import { COLORS } from '../constants'
import { SPECIES } from '../data/species'
import { NICKNAME_MAX, setNickname } from '../qol'
import { panel, text } from '../render/ui'
import type { Monster } from '../types'
import type { Scene } from './scene'

const GRID = ['ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ', "0123456789-.'"]
const ACTIONS = ['SPACE', 'DEL', 'DONE', 'CANCEL'] as const
const ACTION_X = [6, 43, 80, 117]
const ACTION_W = 35

type Section = 'grid' | 'actions'

/** D-pad nickname entry shared by the party summary and future name prompts. */
export class NameScene implements Scene {
  opaque = false
  private game: Game
  private mon: Monster
  private onDone?: () => void
  private draft: string
  private section: Section = 'grid'
  private gridRow = 0
  private gridCol = 0
  private actionIndex = 2

  constructor(game: Game, mon: Monster, onDone?: () => void) {
    this.game = game
    this.mon = mon
    this.onDone = onDone
    this.draft = mon.nickname ?? ''
  }

  private add(text: string) {
    if (this.draft.length >= NICKNAME_MAX) {
      this.game.audio.sfx('bump')
      return
    }
    this.draft = (this.draft + text).slice(0, NICKNAME_MAX)
    this.game.audio.sfx('select')
  }

  private erase() {
    if (!this.draft) {
      this.game.audio.sfx('bump')
      return
    }
    this.draft = this.draft.slice(0, -1)
    this.game.audio.sfx('cancel')
  }

  private done() {
    setNickname(this.mon, this.draft)
    this.game.audio.sfx('confirm')
    this.game.refresh()
    this.game.pop()
    this.onDone?.()
  }

  private cancel() {
    this.game.audio.sfx('cancel')
    this.game.pop()
  }

  private chooseAction() {
    const action = ACTIONS[this.actionIndex]
    if (action === 'SPACE') this.add(' ')
    else if (action === 'DEL') this.erase()
    else if (action === 'DONE') this.done()
    else this.cancel()
  }

  update() {
    const input = this.game.input
    if (input.justPressed('start')) {
      this.done()
      return
    }
    if (input.justPressed('b')) {
      this.erase()
      return
    }

    if (this.section === 'grid') {
      if (input.anyPressed('left')) {
        this.gridCol = (this.gridCol + GRID[this.gridRow].length - 1) % GRID[this.gridRow].length
        this.game.audio.sfx('select')
      }
      if (input.anyPressed('right')) {
        this.gridCol = (this.gridCol + 1) % GRID[this.gridRow].length
        this.game.audio.sfx('select')
      }
      if (input.anyPressed('up')) {
        this.gridRow = (this.gridRow + GRID.length - 1) % GRID.length
        this.gridCol = Math.min(this.gridCol, GRID[this.gridRow].length - 1)
        this.game.audio.sfx('select')
      }
      if (input.anyPressed('down')) {
        if (this.gridRow === GRID.length - 1) {
          this.section = 'actions'
          this.actionIndex = Math.min(ACTIONS.length - 1, Math.floor(this.gridCol / 4))
          this.game.audio.sfx('select')
        } else {
          this.gridRow += 1
          this.gridCol = Math.min(this.gridCol, GRID[this.gridRow].length - 1)
          this.game.audio.sfx('select')
        }
      }
      if (input.justPressed('a')) this.add(GRID[this.gridRow][this.gridCol])
      return
    }

    if (input.anyPressed('left')) {
      this.actionIndex = (this.actionIndex + ACTIONS.length - 1) % ACTIONS.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('right')) {
      this.actionIndex = (this.actionIndex + 1) % ACTIONS.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('up')) {
      this.section = 'grid'
      this.gridRow = GRID.length - 1
      this.gridCol = Math.min(GRID[this.gridRow].length - 1, this.actionIndex * 4)
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.section = 'grid'
      this.gridRow = 0
      this.gridCol = Math.min(GRID[0].length - 1, this.actionIndex * 4)
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) this.chooseAction()
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    text(ctx, 'NICKNAME', 10, 8, COLORS.ink, 8)
    text(ctx, `For ${SPECIES[this.mon.species].name}`, 150, 8, COLORS.inkSoft, 6, 'right')

    panel(ctx, 8, 19, 144, 17)
    if (this.draft) {
      text(ctx, this.draft, 13, 24, COLORS.ink, 8)
      if (Math.sin(this.game.time * 8) > -0.2) {
        const cursorX = 13 + this.draft.length * 5
        text(ctx, '_', cursorX, 24, COLORS.red, 8)
      }
    } else {
      text(ctx, SPECIES[this.mon.species].name, 13, 24, 'rgba(74,63,92,0.5)', 8)
    }
    text(ctx, `${this.draft.length}/${NICKNAME_MAX}`, 148, 25, COLORS.inkSoft, 6, 'right')

    GRID.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const x = 8 + c * 11
        const y = 42 + r * 14
        const selected = this.section === 'grid' && this.gridRow === r && this.gridCol === c
        if (selected) {
          ctx.fillStyle = 'rgba(36,28,48,0.14)'
          ctx.fillRect(x, y - 2, 10, 12)
        }
        text(ctx, row[c], x + 5, y, selected ? COLORS.red : COLORS.ink, 8, 'center')
      }
    })

    ACTIONS.forEach((action, i) => {
      const selected = this.section === 'actions' && this.actionIndex === i
      if (selected) {
        ctx.fillStyle = 'rgba(36,28,48,0.14)'
        ctx.fillRect(ACTION_X[i], 88, ACTION_W, 13)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(ACTION_X[i] + 2, 92, 2, 4)
      }
      text(ctx, action, ACTION_X[i] + ACTION_W / 2, 90, selected ? COLORS.red : COLORS.ink, 7, 'center')
    })

    text(ctx, 'A: add   B: delete', 80, 111, COLORS.inkSoft, 7, 'center')
    text(ctx, 'START: finish   CANCEL: back', 80, 123, COLORS.inkSoft, 6, 'center')
  }
}
