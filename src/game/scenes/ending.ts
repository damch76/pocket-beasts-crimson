import type { Game } from '../game'
import { COLORS } from '../constants'
import { drawMonster } from '../render/monsters'
import { text } from '../render/ui'
import type { Scene } from './scene'

type Credit = { text: string; size?: number; color?: string; gap?: number }

const CREDITS: Credit[] = [
  { text: 'POCKET BEASTS', size: 16, color: '#f2c14e', gap: 18 },
  { text: 'C R I M S O N', size: 10, color: '#e05a5a', gap: 20 },
  { text: 'The shrine fire burns again.', gap: 18 },
  { text: '—', gap: 10 },
  { text: 'A Pocket Beasts adventure', gap: 16 },
  { text: 'DESIGN & CODE', color: '#f2c14e' },
  { text: 'the Pocket Beasts team', gap: 14 },
  { text: 'BEAST ART', color: '#f2c14e' },
  { text: 'drawn from code, pixel by pixel', gap: 14 },
  { text: 'MUSIC & SOUND', color: '#f2c14e' },
  { text: 'square waves and good intentions', gap: 14 },
  { text: 'WORLD', color: '#f2c14e' },
  { text: 'Willow Town · Ember City', gap: 2 },
  { text: 'Tidehollow · Crimson Summit', gap: 14 },
  { text: 'THANK YOU FOR PLAYING', size: 10, color: '#f8f4e8', gap: 18 },
  { text: 'The trail goes on.', gap: 4 },
  { text: 'Post-game rematches await', gap: 2 },
  { text: 'in every gym.', gap: 18 },
  { text: '—', gap: 10 },
  { text: 'POCKET BEASTS: CRIMSON', size: 10, color: '#e05a5a', gap: 4 },
  { text: 'an original game', gap: 20 },
]

const LINE_HEIGHT = 12

export class EndingScene implements Scene {
  opaque = true
  private game: Game
  private offset = 0
  private delay = 0.9
  private done = false
  private finished = false

  constructor(game: Game) {
    this.game = game
  }

  onPush() {
    this.game.audio.play('ending')
  }

  private creditsHeight(): number {
    let height = 0
    for (const credit of CREDITS) height += credit.gap ?? LINE_HEIGHT
    return height
  }

  update(dt: number) {
    const input = this.game.input
    if (this.delay > 0) {
      this.delay -= dt
      return
    }
    if (this.done) {
      if (input.anyPressed('a', 'start', 'b')) this.finish()
      return
    }
    if (input.anyPressed('a', 'b')) {
      this.offset = this.creditsHeight() + 20
      this.done = true
      return
    }
    this.offset += dt * 14
    if (this.offset >= this.creditsHeight() + 20) {
      this.offset = this.creditsHeight() + 20
      this.done = true
    }
  }

  private finish() {
    if (this.finished) return
    this.finished = true
    const player = this.game.state.player
    player.map = 'summit'
    player.x = 10
    player.y = 6
    player.dir = 'down'
    this.game.pop()
    this.game.overworld?.loadFromState(true)
    this.game.audio.play('summit')
    this.game.notify('The Crimson Summit is at peace.')
    this.game.save()
    this.game.refresh()
  }

  render(ctx: CanvasRenderingContext2D) {
    const bands = ['#140c20', '#1e1028', '#2a142c', '#361a30', '#421f32']
    bands.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(0, i * 30, 160, 30)
    })
    for (let i = 0; i < 24; i++) {
      const x = (i * 53 + 17) % 160
      const y = (i * 31 + 9) % 144
      const a = 0.2 + 0.25 * Math.sin(this.game.time * 1.4 + i)
      ctx.fillStyle = `rgba(248,230,180,${a})`
      ctx.fillRect(x, y, 1, 1)
    }
    drawMonster(ctx, 'pyravane', 118, 8, 1.1, false)

    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, 160, 144)
    ctx.clip()
    let y = 150 - this.offset
    for (const credit of CREDITS) {
      const gap = credit.gap ?? LINE_HEIGHT
      if (y > -14 && y < 154) {
        text(ctx, credit.text, 80, y, credit.color ?? COLORS.white, credit.size ?? 8, 'center')
      }
      y += gap
    }
    ctx.restore()

    if (this.done) {
      const blink = Math.sin(this.game.time * 4) > -0.3
      if (blink) text(ctx, 'PRESS A', 80, 136, '#f2c14e', 8, 'center')
    }
  }
}
