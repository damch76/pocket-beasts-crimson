import type { Game } from '../game'
import { COLORS, GAME_VERSION } from '../constants'
import { formatPlaytime } from '../format'
import { drawMonster } from '../render/monsters'
import { panel, text } from '../render/ui'
import { deleteSave, loadGame } from '../save'
import { SettingsScene } from './settings'
import { SaveToolsScene } from './saveTools'
import type { Scene } from './scene'

export class TitleScene implements Scene {
  opaque = true
  private game: Game
  private index = 0
  private items: string[] = []
  private saveLabel: string | null = null

  constructor(game: Game) {
    this.game = game
  }

  onPush() {
    this.refreshItems()
    this.game.audio.play('title')
  }

  private refreshItems() {
    const saved = this.game.hasSave() ? loadGame() : null
    this.saveLabel = saved
      ? `${saved.player.name.toUpperCase()} · ${saved.player.badges} BADGES · ${formatPlaytime(saved.player.playtime)}`
      : null
    this.items = saved
      ? ['CONTINUE', 'NEW GAME', 'SAVE DATA', 'OPTIONS', 'ERASE SAVE']
      : ['NEW GAME', 'SAVE DATA', 'OPTIONS']
    this.index = Math.min(this.index, this.items.length - 1)
  }

  update(dt: number) {
    void dt
    const input = this.game.input
    if (input.anyPressed('up', 'left')) {
      this.index = (this.index + this.items.length - 1) % this.items.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down', 'right')) {
      this.index = (this.index + 1) % this.items.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('a', 'start')) {
      this.game.audio.unlock()
      this.game.audio.sfx('confirm')
      this.activate(this.items[this.index])
    }
  }

  private activate(item: string) {
    if (item === 'CONTINUE') {
      if (!this.game.loadSaved()) this.game.notify('No save found.')
      return
    }
    if (item === 'NEW GAME') {
      if (!this.game.hasSave()) {
        this.game.newGame()
        return
      }
      this.game.choose('Start a new journey?', ['Yes, start fresh', 'No, keep playing'], (pick) => {
        if (pick === 0) this.game.newGame()
      })
      return
    }
    if (item === 'OPTIONS') {
      this.game.push(new SettingsScene(this.game))
      return
    }
    if (item === 'SAVE DATA') {
      this.game.push(new SaveToolsScene(this.game))
      return
    }
    if (item === 'ERASE SAVE') {
      this.game.choose('Erase the saved journey?', ['Yes, erase it', 'No'], (pick) => {
        if (pick === 0) {
          deleteSave()
          this.refreshItems()
          this.game.notify('Save erased.')
        }
      }, true)
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    const t = this.game.time
    // sky bands
    const bands = ['#1a1024', '#2a1428', '#3a1a2c', '#4a2030', '#5a2834', '#6a3038', '#7a383c', '#8a4040']
    bands.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(0, i * 18, 160, 18)
    })
    // sun
    ctx.fillStyle = 'rgba(248,212,120,0.9)'
    ctx.beginPath()
    ctx.arc(30, 101, 12 + Math.sin(t * 0.6) * 0.9, 0, Math.PI * 2)
    ctx.fill()
    // hills
    ctx.fillStyle = '#2a1a2a'
    ctx.beginPath()
    ctx.moveTo(0, 120)
    ctx.quadraticCurveTo(40, 92, 80, 120)
    ctx.quadraticCurveTo(120, 96, 160, 120)
    ctx.lineTo(160, 144)
    ctx.lineTo(0, 144)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#1c1220'
    ctx.beginPath()
    ctx.moveTo(0, 132)
    ctx.quadraticCurveTo(50, 112, 100, 136)
    ctx.quadraticCurveTo(130, 122, 160, 138)
    ctx.lineTo(160, 144)
    ctx.lineTo(0, 144)
    ctx.closePath()
    ctx.fill()

    // sparkles
    for (let i = 0; i < 12; i++) {
      const x = (i * 37 + 11) % 160
      const y = (i * 23 + 8) % 80
      const a = 0.35 + 0.35 * Math.sin(t * 2 + i)
      ctx.fillStyle = `rgba(248,230,180,${a})`
      ctx.fillRect(x, y, 1, 1)
    }

    ctx.globalAlpha = 0.9
    drawMonster(ctx, 'emberling', 122, 78, 1.5, false)
    ctx.globalAlpha = 1

    // logo
    ctx.fillStyle = 'rgba(20,12,22,0.65)'
    ctx.fillRect(6, 18, 148, 44)
    text(ctx, 'POCKET', 80, 20, '#f2c14e', 20, 'center')
    text(ctx, 'BEASTS', 80, 36, '#f8f4e8', 20, 'center')
    text(ctx, 'C R I M S O N', 80, 50, '#e05a5a', 10, 'center')

    if (this.saveLabel) {
      text(ctx, this.saveLabel, 80, 66, '#f2c14e', 6, 'center')
    } else {
      const blink = Math.sin(t * 4) > -0.2
      if (blink) text(ctx, 'PRESS START', 80, 67, '#f8f4e8', 7, 'center')
    }

    // menu
    const w = 104
    const x = (160 - w) / 2
    const rowH = 10
    const y = 76
    panel(ctx, x, y, w, 14 + this.items.length * rowH)
    this.items.forEach((item, i) => {
      const ry = y + 7 + i * rowH
      text(ctx, item, 80, ry, i === this.index ? COLORS.ink : COLORS.inkSoft, 8, 'center')
      if (i === this.index) {
        ctx.fillStyle = COLORS.red
        ctx.fillRect(x + 6, ry + 2, 3, 3)
        ctx.fillRect(x + w - 9, ry + 2, 3, 3)
      }
    })

    text(ctx, `v${GAME_VERSION}`, 157, 136, 'rgba(248,244,232,0.55)', 5, 'right')
  }
}
