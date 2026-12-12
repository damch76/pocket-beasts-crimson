import type { Game } from '../game'
import { COLORS } from '../constants'
import {
  JOURNAL_MILESTONES,
  SPECIES_ORDER,
  caughtCount,
  claimJournalMilestone,
  evolutionLine,
  habitatsFor,
  milestoneStatus,
  rewardText,
  speciesNumber,
} from '../data/journal'
import { MOVES, TYPE_COLORS, TYPE_NAMES } from '../data/moves'
import { SPECIES } from '../data/species'
import { TRAITS } from '../data/traits'
import { drawMonster } from '../render/monsters'
import { panel, text, typeChip } from '../render/ui'
import type { Scene } from './scene'

const LIST_ROWS = 6

/** The Beast Journal: silhouettes for the unseen, full records once caught. */
export class JournalScene implements Scene {
  opaque = false
  private game: Game
  private index = 0
  private detail = false
  private detailPage: 0 | 1 = 0
  private rewards = false
  private rewardIndex = 0

  constructor(game: Game) {
    this.game = game
  }

  private get player() {
    return this.game.state.player
  }

  private seen(id: string): boolean {
    return this.player.seen.includes(id)
  }

  private caught(id: string): boolean {
    return this.player.caught.includes(id)
  }

  update() {
    const input = this.game.input
    if (this.rewards) {
      this.updateRewards()
      return
    }
    if (this.detail) {
      const id = SPECIES_ORDER[this.index]
      const caught = this.caught(id)
      if (this.detailPage === 1) {
        if (input.justPressed('a') || input.justPressed('b')) {
          this.detailPage = 0
          this.game.audio.sfx('cancel')
        }
        return
      }
      if (caught && input.justPressed('a')) {
        this.detailPage = 1
        this.game.audio.sfx('confirm')
        return
      }
      if (input.justPressed('a') || input.justPressed('b')) {
        this.detail = false
        this.game.audio.sfx('cancel')
      }
      return
    }
    if (input.anyPressed('up')) {
      this.index = (this.index + SPECIES_ORDER.length - 1) % SPECIES_ORDER.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.index = (this.index + 1) % SPECIES_ORDER.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      this.detail = true
      this.detailPage = 0
      this.game.audio.sfx('confirm')
    }
    if (input.justPressed('start')) {
      this.rewards = true
      this.detail = false
      this.detailPage = 0
      this.game.audio.sfx('confirm')
    }
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  private updateRewards() {
    const input = this.game.input
    if (input.anyPressed('up')) {
      this.rewardIndex = (this.rewardIndex + JOURNAL_MILESTONES.length - 1) % JOURNAL_MILESTONES.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.rewardIndex = (this.rewardIndex + 1) % JOURNAL_MILESTONES.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('a')) {
      const milestone = JOURNAL_MILESTONES[this.rewardIndex]
      const claimed = claimJournalMilestone(this.player, milestone.id)
      if (claimed) {
        this.game.audio.sfx('level')
        this.game.notify('Journal reward collected.')
        this.game.refresh()
      } else {
        this.game.audio.sfx('bump')
        this.game.notify(milestoneStatus(this.player, milestone) === 'claimed' ? 'Already collected.' : 'Keep recording species.')
      }
    }
    if (input.justPressed('start')) {
      this.rewards = false
      this.game.audio.sfx('cancel')
    }
    if (input.justPressed('b')) {
      this.game.audio.sfx('cancel')
      this.game.pop()
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(10,8,14,0.35)'
    ctx.fillRect(0, 0, 160, 144)
    panel(ctx, 3, 3, 154, 138)
    if (this.rewards) this.renderRewards(ctx)
    else if (this.detail) this.renderDetail(ctx)
    else this.renderList(ctx)
  }

  private renderList(ctx: CanvasRenderingContext2D) {
    const caught = caughtCount(this.player)
    const seen = new Set(this.player.seen).size
    text(ctx, 'BEAST JOURNAL', 10, 8, COLORS.ink, 8)
    text(ctx, `SEEN ${seen}  CAUGHT ${caught}`, 150, 9, COLORS.inkSoft, 6, 'right')

    const start = Math.max(0, Math.min(this.index - Math.floor(LIST_ROWS / 2), SPECIES_ORDER.length - LIST_ROWS))
    SPECIES_ORDER.slice(start, start + LIST_ROWS).forEach((id, i) => {
      const index = start + i
      const y = 21 + i * 15
      const species = SPECIES[id]
      const seen = this.seen(id)
      const caught = this.caught(id)
      if (index === this.index) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 14)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 4, 2, 4)
      }
      text(ctx, String(speciesNumber(id)).padStart(3, '0'), 13, y + 3, caught ? COLORS.red : COLORS.inkSoft, 6)
      drawMonster(ctx, id, 30, y - 1, 0.62, false, !caught)
      text(ctx, seen ? species.name : '?????', 46, y + 2, seen ? COLORS.ink : COLORS.inkSoft, 7)
      if (seen) {
        text(ctx, species.types.map((type) => TYPE_NAMES[type].toUpperCase()).join('/'), 150, y + 3, COLORS.inkSoft, 6, 'right')
      }
    })
    if (start > 0) text(ctx, '^', 154, 18, COLORS.inkSoft, 6, 'right')
    if (start + LIST_ROWS < SPECIES_ORDER.length) text(ctx, 'v', 154, 108, COLORS.inkSoft, 6, 'right')

    text(ctx, 'A: record  START: rewards  B: back', 80, 129, COLORS.inkSoft, 6, 'center')
  }

  private renderDetail(ctx: CanvasRenderingContext2D) {
    const id = SPECIES_ORDER[this.index]
    if (this.detailPage === 1 && this.caught(id)) {
      this.renderLearnset(ctx, id)
      return
    }
    const species = SPECIES[id]
    const seen = this.seen(id)
    const caught = this.caught(id)

    text(ctx, `No. ${String(speciesNumber(id)).padStart(3, '0')}`, 10, 8, COLORS.inkSoft, 6)
    if (!seen) {
      drawMonster(ctx, id, 52, 26, 2.2, false, true)
      text(ctx, '?????', 80, 82, COLORS.ink, 10, 'center')
      text(ctx, 'No record yet.', 80, 98, COLORS.inkSoft, 7, 'center')
      text(ctx, 'Meet this beast in battle to log it.', 80, 108, COLORS.inkSoft, 6, 'center')
      text(ctx, 'B: back', 80, 129, COLORS.inkSoft, 6, 'center')
      return
    }

    text(ctx, species.name, 10, 17, COLORS.ink, 10)
    let chipX = 10
    for (const type of species.types) {
      typeChip(ctx, chipX, 30, TYPE_NAMES[type], TYPE_COLORS[type])
      chipX += TYPE_NAMES[type].length * 5 + 11
    }
    drawMonster(ctx, id, 121, 7, 1.25, false, !caught)

    const trait = TRAITS[species.trait]
    text(ctx, `TRAIT ${trait.name}`, 10, 43, COLORS.ink, 6)
    const line = evolutionLine(id)
    text(ctx, `EVO ${line.length > 1 ? line.map((entry) => SPECIES[entry].name).join(' > ') : 'none'}`, 10, 51, COLORS.inkSoft, 6)
    const homes = habitatsFor(id)
    const position = line.indexOf(id)
    const home = homes.length
      ? homes.join(', ')
      : position > 0
        ? `Evolves from ${SPECIES[line[position - 1]].name}`
        : 'unknown'
    wrap(ctx, `HOME ${home}`, 144, 6).slice(0, 2).forEach((row, i) => {
      text(ctx, row, 10, 59 + i * 8, COLORS.inkSoft, 6)
    })

    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 76, 144, 1)
    wrap(ctx, species.desc, 144, 6).slice(0, 2).forEach((row, i) => {
      text(ctx, row, 10, 79 + i * 8, COLORS.inkSoft, 6)
    })

    if (caught) {
      text(ctx, `A: LEARNSET (${species.learnset.length} moves)`, 10, 108, COLORS.red, 6)
    } else {
      text(ctx, 'Catch it to see its learnset.', 10, 108, COLORS.inkSoft, 6)
    }
    text(ctx, 'B: back', 80, 129, COLORS.inkSoft, 6, 'center')
  }

  private renderLearnset(ctx: CanvasRenderingContext2D, id: string) {
    const species = SPECIES[id]
    text(ctx, `No. ${String(speciesNumber(id)).padStart(3, '0')}`, 10, 8, COLORS.inkSoft, 6)
    text(ctx, species.name, 10, 17, COLORS.ink, 10)
    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 31, 144, 1)
    text(ctx, 'LEARNSET', 10, 34, COLORS.ink, 6)

    species.learnset.forEach((entry, i) => {
      const y = 45 + i * 8
      text(ctx, `Lv${entry.level}`, 10, y, COLORS.inkSoft, 6)
      text(ctx, MOVES[entry.move]?.name ?? entry.move, 33, y, COLORS.ink, 7)
    })
    text(ctx, 'A: record   B: back', 80, 129, COLORS.inkSoft, 6, 'center')
  }

  private renderRewards(ctx: CanvasRenderingContext2D) {
    text(ctx, 'JOURNAL REWARDS', 10, 8, COLORS.ink, 8)
    text(ctx, `${caughtCount(this.player)}/${SPECIES_ORDER.length}`, 150, 9, COLORS.inkSoft, 6, 'right')

    JOURNAL_MILESTONES.forEach((milestone, i) => {
      const y = 20 + i * 20
      const status = milestoneStatus(this.player, milestone)
      if (i === this.rewardIndex) {
        ctx.fillStyle = 'rgba(36,28,48,0.1)'
        ctx.fillRect(6, y - 2, 148, 18)
        ctx.fillStyle = COLORS.red
        ctx.fillRect(8, y + 5, 2, 4)
      }
      text(ctx, milestone.title, 16, y, COLORS.ink, 7)
      text(ctx, `${milestone.caught} caught`, 16, y + 9, COLORS.inkSoft, 6)
      const label = status === 'claimed' ? 'DONE' : status === 'ready' ? 'READY' : 'LOCKED'
      text(ctx, label, 150, y + 3, status === 'ready' ? COLORS.red : COLORS.inkSoft, 6, 'right')
    })

    const selected = JOURNAL_MILESTONES[this.rewardIndex]
    ctx.fillStyle = COLORS.boxShade
    ctx.fillRect(8, 102, 144, 1)
    text(ctx, 'REWARD', 10, 105, COLORS.ink, 6)
    wrap(ctx, rewardText(selected.reward), 144, 6).slice(0, 2).forEach((row, i) => {
      text(ctx, row, 10, 114 + i * 8, COLORS.inkSoft, 6)
    })
    text(ctx, 'A: claim  START: journal  B: back', 80, 129, COLORS.inkSoft, 6, 'center')
  }
}

/** Wrap at a given pixel font size; render/ui's helper is fixed at 8px. */
function wrap(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, size: number): string[] {
  ctx.font = `${size}px "Courier New", ui-monospace, monospace`
  const lines: string[] = []
  let line = ''
  for (const word of value.split(' ')) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  lines.push(line)
  return lines
}
