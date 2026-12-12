import type { Game } from '../game'
import { COLORS } from '../constants'
import { VARIANT_NAMES, variantKey } from '../daily'
import { MOVES, effectiveness } from '../data/moves'
import { ITEMS } from '../data/items'
import { HELD_ITEMS, HELD_ITEM_IDS } from '../data/heldItems'
import { SPECIES } from '../data/species'
import {
  canFlee,
  catchChance,
  computeDamage,
  emptyStages,
  stageMultiplier,
  xpReward,
  type StageTable,
} from '../battle'
import { grantXp, nameOf, statusLabel } from '../monster'
import { createMonster } from '../monster'
import { drawMonster } from '../render/monsters'
import { hpBar, panel, text, xpBar } from '../render/ui'
import type { HeldItemId, Monster, MoveDef, StatKey, StatusId, TrainerDef, VariantId } from '../types'
import type { Scene } from './scene'

export interface BattleOpts {
  kind: 'wild' | 'trainer'
  wild?: { species: string; level: number; variant?: VariantId }
  trainer?: TrainerDef
  /** Frontier battles end in place instead of blacking out to Willow Town. */
  noBlackout?: boolean
  /** Optional battle theme; defaults to the standard battle track. */
  music?: string
  onEnd?: (result: 'win' | 'lose' | 'run' | 'catch') => void
}

interface Line {
  text: string
  reveal: number
  hold: number
  holdFor: number
  resolve: () => void
}

const MENU_LABELS = ['FIGHT', 'BAG', 'BEAST', 'RUN']
const LIST_ROWS = 3
const STAT_NAMES: Record<StatKey, string> = {
  atk: 'Attack',
  def: 'Defense',
  spAtk: 'Sp. Atk',
  spDef: 'Sp. Def',
  spd: 'Speed',
}

/** Keep the selected row inside a small scrolling window. */
function windowStart(index: number, length: number, size = LIST_ROWS): number {
  return Math.max(0, Math.min(index - Math.floor(size / 2), Math.max(0, length - size)))
}

export class BattleScene implements Scene {
  opaque = true
  private game: Game
  private opts: BattleOpts
  private trainer?: TrainerDef
  private enemies: Monster[] = []
  private enemyIndex = 0
  private enemy: Monster
  /** Undefined only when the party is empty; begin() then ends the battle. */
  private active: Monster
  private phase = 'intro'
  private menuIndex = 0
  private moveIndex = 0
  private subIndex = 0
  private lines: Line[] = []
  private time = 0
  private shakeP = 0
  private shakeE = 0
  private displayHpP = 0
  private displayHpE = 0
  private stagesP: StageTable = emptyStages()
  private stagesE: StageTable = emptyStages()
  private sturdyUsed = new Set<Monster>()
  private runAttempts = 0
  private partyResolve: ((index: number) => void) | null = null
  private forcedSwitch = false
  private finished = false

  constructor(game: Game, opts: BattleOpts) {
    this.game = game
    this.opts = opts
    this.trainer = opts.trainer
    if (opts.kind === 'wild' && opts.wild) {
      // Wild beasts occasionally carry a held item; catching keeps it.
      const chance = this.game.rng()
      const heldItem =
        chance < 0.06 ? HELD_ITEM_IDS[Math.floor(this.game.rng() * HELD_ITEM_IDS.length)] : undefined
      this.enemy = this.makeEnemy(opts.wild.species, opts.wild.level, heldItem, opts.wild.variant)
      this.enemies = [this.enemy]
    } else {
      const party = opts.trainer?.party ?? [{ species: 'rattletail', level: 4 }]
      this.enemies = party.map((p) => this.makeEnemy(p.species, p.level, p.heldItem))
      this.enemy = this.enemies[0]
    }
    const player = game.state.player
    for (const enemy of this.enemies) {
      if (!player.seen.includes(enemy.species)) player.seen.push(enemy.species)
    }
    const partyList = player.party
    this.active = partyList.find((m) => m.hp > 0) ?? partyList[0]
    this.displayHpP = this.active?.hp ?? 0
    this.displayHpE = this.enemy.hp
  }

  private makeEnemy(species: string, level: number, heldItem?: HeldItemId, variant?: VariantId): Monster {
    const mon = createMonster(species, level)
    mon.heldItem = heldItem
    mon.variant = variant
    return mon
  }

  onPush() {
    this.game.audio.play(this.opts.music ?? 'battle')
    void this.begin()
  }

  private async begin() {
    this.phase = 'busy'
    if (!this.active) {
      await this.say('You have no beasts!')
      this.finish('lose')
      return
    }
    if (this.trainer) {
      await this.say(this.trainer.intro)
      await this.say(`${this.trainer.name} sent out ${nameOf(this.enemy)}!`)
      await this.entryEffect(this.enemy, false)
    } else {
      const variant = this.enemy.variant
      await this.say(
        variant
          ? `A rare ${VARIANT_NAMES[variant]} ${nameOf(this.enemy)} appeared!`
          : `A wild ${nameOf(this.enemy)} appeared!`,
      )
      await this.entryEffect(this.enemy, false)
    }
    await this.say(`Go, ${nameOf(this.active)}!`)
    await this.entryEffect(this.active, true)
    this.phase = 'main'
  }

  /** Ability effects that trigger when a beast enters the field. */
  private async entryEffect(mon: Monster, isPlayer: boolean) {
    if (SPECIES[mon.species].trait !== 'intimidate') return
    const targetStages = isPlayer ? this.stagesE : this.stagesP
    if (targetStages.atk <= -6) return
    targetStages.atk -= 1
    const target = isPlayer ? this.enemy : this.active
    await this.say(`${this.label(mon, isPlayer)}'s Intimidate cuts ${this.label(target, !isPlayer)}'s Attack!`)
  }

  private party(): Monster[] {
    return this.game.state.player.party
  }

  private label(mon: Monster, isPlayer: boolean): string {
    return isPlayer ? nameOf(mon) : `Foe ${nameOf(mon)}`
  }

  private say(message: string): Promise<void> {
    return new Promise((resolve) => {
      this.lines.push({
        text: message,
        reveal: 0,
        hold: 0,
        holdFor: Math.min(1.7, 0.5 + message.length * 0.014),
        resolve,
      })
    })
  }

  private tickLines(dt: number) {
    const line = this.lines[0]
    if (!line) return
    const total = line.text.length
    const cps = this.game.textSpeedCps()
    const step = Number.isFinite(cps) ? dt * cps : total
    line.reveal = Math.min(total, line.reveal + step)
    if (this.game.input.anyPressed('a', 'b')) {
      if (line.reveal < total) {
        line.reveal = total
      } else {
        this.lines.shift()
        line.resolve()
      }
      return
    }
    if (line.reveal >= total) {
      line.hold += dt
      if (line.hold >= line.holdFor) {
        this.lines.shift()
        line.resolve()
      }
    }
  }

  update(dt: number) {
    this.time += dt
    this.shakeP = Math.max(0, this.shakeP - dt)
    this.shakeE = Math.max(0, this.shakeE - dt)
    if (this.active) {
      const speed = 6
      this.displayHpP += (this.active.hp - this.displayHpP) * Math.min(1, dt * speed)
      if (Math.abs(this.displayHpP - this.active.hp) < 0.5) this.displayHpP = this.active.hp
    }
    this.displayHpE += (this.enemy.hp - this.displayHpE) * Math.min(1, dt * 6)
    if (Math.abs(this.displayHpE - this.enemy.hp) < 0.5) this.displayHpE = this.enemy.hp

    if (this.lines.length > 0) {
      this.tickLines(dt)
      return
    }

    // No lead beast: begin() is about to show its message and end the battle,
    // and none of the input phases can be reached without one.
    if (!this.active) return

    switch (this.phase) {
      case 'main':
        this.mainInput()
        break
      case 'move':
        this.moveInput()
        break
      case 'bag':
        this.bagInput()
        break
      case 'party':
      case 'partyForced':
        this.partyInput()
        break
      default:
        break
    }
  }

  private mainInput() {
    const input = this.game.input
    if (input.anyPressed('up', 'down')) {
      this.menuIndex = (this.menuIndex + 2) % 4
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('left', 'right')) {
      this.menuIndex = this.menuIndex % 2 === 0 ? this.menuIndex + 1 : this.menuIndex - 1
      this.game.audio.sfx('select')
    }
    if (input.justPressed('b')) {
      this.menuIndex = 3
    }
    if (!input.justPressed('a')) return
    this.game.audio.sfx('confirm')
    if (this.menuIndex === 0) {
      this.phase = 'move'
      this.moveIndex = 0
    } else if (this.menuIndex === 1) {
      this.phase = 'bag'
      this.subIndex = 0
    } else if (this.menuIndex === 2) {
      void this.beastMenu()
    } else {
      void this.runTurn()
    }
  }

  private moveInput() {
    const input = this.game.input
    const count = this.active.moves.length
    if (count === 0) {
      this.phase = 'main'
      return
    }
    if (input.anyPressed('up', 'down')) {
      const next = this.moveIndex ^ 2
      if (next < count) this.moveIndex = next
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('left', 'right')) {
      const next = this.moveIndex ^ 1
      if (next < count) this.moveIndex = next
      this.game.audio.sfx('select')
    }
    if (input.justPressed('b')) {
      this.phase = 'main'
      this.game.audio.sfx('cancel')
      return
    }
    if (input.justPressed('a')) {
      this.game.audio.sfx('confirm')
      void this.playerMoveTurn(this.moveIndex)
    }
  }

  private bagInput() {
    const input = this.game.input
    const list = this.battleItems()
    if (list.length === 0) {
      if (input.anyPressed('a', 'b')) {
        this.phase = 'main'
        this.game.audio.sfx('cancel')
      }
      return
    }
    if (input.anyPressed('up')) {
      this.subIndex = (this.subIndex + list.length - 1) % list.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.subIndex = (this.subIndex + 1) % list.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('b')) {
      this.phase = 'main'
      this.game.audio.sfx('cancel')
      return
    }
    if (input.justPressed('a')) {
      this.game.audio.sfx('confirm')
      void this.itemTurn(list[this.subIndex].id)
    }
  }

  private partyInput() {
    const input = this.game.input
    const party = this.party()
    if (input.anyPressed('up')) {
      this.subIndex = (this.subIndex + party.length - 1) % party.length
      this.game.audio.sfx('select')
    }
    if (input.anyPressed('down')) {
      this.subIndex = (this.subIndex + 1) % party.length
      this.game.audio.sfx('select')
    }
    if (input.justPressed('b') && !this.forcedSwitch) {
      this.resolveParty(-1)
      return
    }
    if (input.justPressed('a')) {
      const mon = party[this.subIndex]
      if (!mon) return
      if (mon === this.active) {
        this.game.audio.sfx('bump')
        return
      }
      if (mon.hp <= 0) {
        this.game.audio.sfx('bump')
        return
      }
      this.game.audio.sfx('confirm')
      this.resolveParty(this.subIndex)
    }
  }

  private resolveParty(index: number) {
    const resolve = this.partyResolve
    this.partyResolve = null
    this.forcedSwitch = false
    this.phase = 'busy'
    resolve?.(index)
  }

  private chooseParty(forced: boolean): Promise<number> {
    this.phase = forced ? 'partyForced' : 'party'
    this.forcedSwitch = forced
    // Start on the first beast that can actually take the field. Without
    // this, a forced switch after the lead faints opens on the fainted lead
    // and the first confirm press is silently rejected.
    const party = this.party()
    const candidate = party.findIndex((mon) => mon.hp > 0 && mon !== this.active)
    this.subIndex = candidate >= 0 ? candidate : 0
    return new Promise((resolve) => {
      this.partyResolve = resolve
    })
  }

  private battleItems(): { id: keyof typeof ITEMS; count: number }[] {
    const bag = this.game.state.player.bag
    return (Object.keys(bag) as (keyof typeof ITEMS)[])
      .filter((id) => (bag[id] ?? 0) > 0)
      .map((id) => ({ id, count: bag[id] ?? 0 }))
  }

  private consumeItem(id: keyof typeof ITEMS) {
    const bag = this.game.state.player.bag
    const next = (bag[id] ?? 0) - 1
    if (next <= 0) delete bag[id]
    else bag[id] = next
    this.game.refresh()
  }

  private async beastMenu() {
    this.phase = 'busy'
    const index = await this.chooseParty(false)
    if (index < 0) {
      this.phase = 'main'
      return
    }
    const mon = this.party()[index]
    if (!mon) {
      this.phase = 'main'
      return
    }
    await this.say(`Come back, ${nameOf(this.active)}!`)
    this.active = mon
    this.stagesP = emptyStages()
    this.displayHpP = mon.hp
    await this.say(`Go, ${nameOf(mon)}!`)
    await this.entryEffect(mon, true)
    await this.enemyFreeAttack()
    if (this.active.hp <= 0) {
      await this.handlePlayerFaint()
      return
    }
    const ended = await this.endOfTurn()
    if (ended === 'player') {
      await this.handlePlayerFaint()
      return
    }
    this.phase = 'main'
  }

  private async enemyFreeAttack() {
    const move = this.pickEnemyMove()
    await this.useMove(this.enemy, this.active, move, false)
  }

  private effSpeed(mon: Monster): number {
    const isPlayer = mon === this.active
    const stages = isPlayer ? this.stagesP : this.stagesE
    const trait = SPECIES[mon.species].trait
    const swift = trait === 'swift' ? 1.25 : 1
    const speed = Math.floor(mon.spd * stageMultiplier(stages.spd) * swift)
    return mon.status === 'par' ? Math.floor(speed / 2) : speed
  }

  private async playerMoveTurn(index: number) {
    this.phase = 'busy'
    const slot = this.active.moves[index]
    if (!slot || slot.pp <= 0) {
      await this.say('There is no power left for that move!')
      this.phase = 'move'
      return
    }
    const move = MOVES[slot.id]
    const enemyMove = this.pickEnemyMove()
    const pPrio = move.priority ?? 0
    const ePrio = enemyMove.priority ?? 0
    const playerFirst = pPrio > ePrio || (pPrio === ePrio && this.effSpeed(this.active) >= this.effSpeed(this.enemy))

    if (playerFirst) {
      await this.useMove(this.active, this.enemy, move, true)
      if (this.enemy.hp <= 0) {
        await this.handleEnemyFaint()
        return
      }
      if (this.active.hp <= 0) {
        await this.handlePlayerFaint()
        return
      }
      await this.useMove(this.enemy, this.active, enemyMove, false)
    } else {
      await this.useMove(this.enemy, this.active, enemyMove, false)
      if (this.active.hp <= 0) {
        await this.handlePlayerFaint()
        return
      }
      if (this.enemy.hp <= 0) {
        await this.handleEnemyFaint()
        return
      }
      await this.useMove(this.active, this.enemy, move, true)
    }

    if (this.enemy.hp <= 0) {
      await this.handleEnemyFaint()
      return
    }
    if (this.active.hp <= 0) {
      await this.handlePlayerFaint()
      return
    }
    const ended = await this.endOfTurn()
    if (ended === 'player') {
      await this.handlePlayerFaint()
      return
    }
    if (ended === 'enemy') {
      await this.handleEnemyFaint()
      return
    }
    this.phase = 'main'
  }

  private pickEnemyMove(): MoveDef {
    const usable = this.enemy.moves
      .filter((slot) => slot.pp > 0)
      .map((slot) => ({ slot, move: MOVES[slot.id] }))
    if (usable.length === 0) return MOVES['tackle']
    const targetTypes = SPECIES[this.active.species].types
    const scored = usable.map(({ move }) => {
      let score = 0
      if (move.power > 0) {
        const eff = effectiveness(move.type, targetTypes)
        score = move.power * eff * (move.category === 'physical' ? this.enemy.atk / 50 : this.enemy.spAtk / 50)
        if (eff === 0) score = 0
        if (move.status && !this.active.status) score += 12
      } else if (move.heal) {
        score = this.enemy.hp < this.enemy.maxHp * 0.45 ? 70 : 5
      } else if (move.stat) {
        const table = move.stat.self ? this.stagesE : this.stagesP
        const current = table[move.stat.target]
        const room = move.stat.stages > 0 ? current < 4 : current > -4
        score = room ? 28 : 2
      } else if (move.status) {
        score = this.active.status ? 2 : move.status === 'slp' || move.status === 'tox' ? 60 : 38
      }
      return { move, score }
    })
    if (this.game.rng() < 0.75) {
      scored.sort((a, b) => b.score - a.score)
      return scored[0].move
    }
    return usable[Math.floor(this.game.rng() * usable.length)].move
  }

  private async useMove(user: Monster, target: Monster, move: MoveDef, isPlayer: boolean) {
    if (user.hp <= 0 || target.hp <= 0) return
    const userLabel = this.label(user, isPlayer)
    const targetLabel = this.label(target, !isPlayer)
    const slot = user.moves.find((m) => m.id === move.id)
    if (slot && slot.pp > 0) slot.pp -= 1
    await this.say(`${userLabel} used ${move.name}!`)

    // Frozen beasts thaw out slowly, or immediately when using a Fire move.
    if (user.status === 'frz') {
      if (move.type === 'fire' || this.game.rng() < 0.2) {
        user.status = null
        await this.say(`${userLabel} thawed out!`)
      } else {
        await this.say(`${userLabel} is frozen solid!`)
        return
      }
    }
    if (user.status === 'slp') {
      if (user.statusTurns > 0) {
        user.statusTurns -= 1
        await this.say(`${userLabel} is fast asleep.`)
        return
      }
      user.status = null
      await this.say(`${userLabel} woke up!`)
    }
    if (user.status === 'par' && this.game.rng() < 0.25) {
      await this.say(`${userLabel} is paralyzed! It cannot move!`)
      return
    }
    if (this.game.rng() * 100 >= move.acc) {
      await this.say('But it missed!')
      return
    }

    // Support moves: heal, self/target stat changes, or a pure status move.
    if (move.power === 0 || move.category === 'status') {
      if (move.heal) {
        if (user.hp >= user.maxHp) {
          await this.say(`${userLabel}'s HP is already full!`)
          return
        }
        const amount = Math.max(1, Math.floor(user.maxHp * move.heal))
        user.hp = Math.min(user.maxHp, user.hp + amount)
        this.game.audio.sfx('heal')
        await this.say(`${userLabel} recovered HP!`)
        return
      }
      if (move.stat) {
        const statTargetIsPlayer = move.stat.self ? isPlayer : !isPlayer
        const statTarget = move.stat.self ? user : target
        await this.applyStat(statTarget, statTargetIsPlayer, move.stat.target, move.stat.stages)
        return
      }
      if (move.status) {
        await this.applyStatus(target, !isPlayer, move.status)
        return
      }
      await this.say('But nothing happened!')
      return
    }

    const eff = effectiveness(move.type, SPECIES[target.species].types)
    if (eff === 0) {
      await this.say(`It had no effect on ${targetLabel}...`)
      return
    }

    const physical = move.category === 'physical'
    const attackStage = isPlayer
      ? physical
        ? this.stagesP.atk
        : this.stagesP.spAtk
      : physical
        ? this.stagesE.atk
        : this.stagesE.spAtk
    const defenseStage = isPlayer
      ? physical
        ? this.stagesE.def
        : this.stagesE.spDef
      : physical
        ? this.stagesP.def
        : this.stagesP.spDef

    const hits = move.multiHit
      ? Math.max(1, move.multiHit.min + Math.floor(this.game.rng() * (move.multiHit.max - move.multiHit.min + 1)))
      : 1
    let total = 0
    let crit = false
    let sturdy = false
    for (let i = 0; i < hits; i++) {
      const result = computeDamage(user, target, move, attackStage, defenseStage, this.game.rng, {
        sturdyUsed: this.sturdyUsed.has(target),
      })
      if (result.sturdy) {
        sturdy = true
        this.sturdyUsed.add(target)
      }
      crit = crit || result.crit
      total += result.damage
      target.hp = Math.max(0, target.hp - result.damage)
      if (target.hp <= 0) break
    }
    if (total <= 0) {
      await this.say(`It had no effect on ${targetLabel}...`)
      return
    }

    if (isPlayer) this.shakeE = 0.28
    else this.shakeP = 0.28
    this.game.audio.sfx(eff > 1 ? 'superhit' : 'hit')

    if (hits > 1) await this.say(`Hit ${hits} times!`)
    if (crit) await this.say('A critical hit!')
    if (sturdy) await this.say(`${targetLabel} hung on with Sturdy!`)
    if (eff > 1) await this.say("It's super effective!")
    else if (eff < 1) await this.say("It's not very effective...")

    if (move.drain && total > 0) {
      const amount = Math.max(1, Math.floor(total * move.drain))
      user.hp = Math.min(user.maxHp, user.hp + amount)
      await this.say(`${userLabel} drained health!`)
    }
    if (move.recoil && total > 0) {
      const amount = Math.max(1, Math.floor(total * move.recoil))
      user.hp = Math.max(0, user.hp - amount)
      await this.say(`${userLabel} is hurt by recoil!`)
    }

    if (target.hp > 0) {
      if (move.type === 'fire' && target.status === 'frz') {
        target.status = null
        await this.say(`${targetLabel} thawed out!`)
      }
      if (move.status && !target.status) {
        const chance = move.statusChance ?? 10
        if (this.game.rng() * 100 < chance) await this.applyStatus(target, !isPlayer, move.status)
      }
      if (move.stat && move.statChance !== undefined) {
        if (this.game.rng() * 100 < move.statChance) {
          const statTargetIsPlayer = move.stat.self ? isPlayer : !isPlayer
          const statTarget = move.stat.self ? user : target
          await this.applyStat(statTarget, statTargetIsPlayer, move.stat.target, move.stat.stages)
        }
      }
      if (physical && SPECIES[target.species].trait === 'static' && !user.status) {
        if (this.game.rng() < 0.3) await this.applyStatus(user, isPlayer, 'par')
      }
    }

    if (target.hp <= 0) await this.say(`${targetLabel} fainted!`)
    if (user.hp <= 0) await this.say(`${userLabel} fainted!`)
  }

  private async applyStat(target: Monster, targetIsPlayer: boolean, stat: StatKey, stages: number) {
    const table = targetIsPlayer ? this.stagesP : this.stagesE
    const before = table[stat]
    table[stat] = Math.max(-6, Math.min(6, before + stages))
    const label = this.label(target, targetIsPlayer)
    if (table[stat] === before) {
      await this.say(`${label}'s ${STAT_NAMES[stat]} won't go ${stages > 0 ? 'higher' : 'lower'}!`)
      return
    }
    const sharply = Math.abs(stages) > 1 ? ' sharply' : ''
    await this.say(`${label}'s ${STAT_NAMES[stat]} ${stages > 0 ? 'rose' : 'fell'}${sharply}!`)
  }

  private async applyStatus(target: Monster, targetIsPlayer: boolean, status: Exclude<StatusId, null>) {
    if (target.status) return
    const types = SPECIES[target.species].types
    const immune =
      (status === 'brn' && types.includes('fire')) ||
      (status === 'par' && types.includes('electric')) ||
      ((status === 'psn' || status === 'tox') && types.includes('poison'))
    const label = this.label(target, targetIsPlayer)
    if (immune) {
      await this.say(`It doesn't affect ${label}...`)
      return
    }
    target.status = status
    target.statusTurns = status === 'slp' ? 1 + Math.floor(this.game.rng() * 3) : status === 'tox' ? 1 : 0
    this.game.audio.sfx('bump')
    await this.say(`${label} ${statusMessage(status)}`)
  }

  private async endOfTurn(): Promise<'player' | 'enemy' | null> {
    const playerResult = await this.endTurnEffects(this.active, true)
    if (playerResult) return playerResult
    return this.endTurnEffects(this.enemy, false)
  }

  private async endTurnEffects(mon: Monster, isPlayer: boolean): Promise<'player' | 'enemy' | null> {
    if (mon.hp <= 0) return null
    const label = this.label(mon, isPlayer)
    if (mon.status === 'psn') {
      const dmg = Math.max(1, Math.floor(mon.maxHp / 8))
      mon.hp = Math.max(0, mon.hp - dmg)
      this.game.audio.sfx('hit')
      await this.say(`${label} is hurt by poison!`)
    } else if (mon.status === 'tox') {
      const counter = Math.max(1, mon.statusTurns)
      const dmg = Math.max(1, Math.floor((mon.maxHp * counter) / 16))
      mon.statusTurns = counter + 1
      mon.hp = Math.max(0, mon.hp - dmg)
      this.game.audio.sfx('hit')
      await this.say(`${label} is hurt by bad poison!`)
    } else if (mon.status === 'brn') {
      const dmg = Math.max(1, Math.floor(mon.maxHp / 16))
      mon.hp = Math.max(0, mon.hp - dmg)
      this.game.audio.sfx('hit')
      await this.say(`${label} is hurt by its burn!`)
    }
    if (mon.hp <= 0) {
      await this.say(`${label} fainted!`)
      return isPlayer ? 'player' : 'enemy'
    }

    if (mon.status && SPECIES[mon.species].trait === 'shed_skin' && this.game.rng() < 0.3) {
      mon.status = null
      mon.statusTurns = 0
      await this.say(`${label} shed its status!`)
    }

    const item = mon.heldItem ? HELD_ITEMS[mon.heldItem] : undefined
    if (item?.heal && !item.berry && mon.hp < mon.maxHp) {
      const amount = Math.max(1, Math.floor(mon.maxHp * item.heal))
      mon.hp = Math.min(mon.maxHp, mon.hp + amount)
      await this.say(`${label} restored a little HP with ${item.name}.`)
    }
    if (item?.berry && mon.hp <= Math.floor(mon.maxHp / 2)) {
      const amount = Math.max(1, Math.floor(mon.maxHp * (item.heal ?? 0.25)))
      mon.hp = Math.min(mon.maxHp, mon.hp + amount)
      mon.heldItem = undefined
      this.game.audio.sfx('heal')
      await this.say(`${label} ate its ${item.name} and recovered HP!`)
    }
    return null
  }

  private async handleEnemyFaint() {
    this.phase = 'busy'
    const xp = xpReward(this.enemy)
    const growth = grantXp(this.active, xp)
    this.game.audio.sfx('level')
    await this.say(`${nameOf(this.active)} gained ${xp} XP!`)
    for (const message of growth.messages) await this.say(message)
    this.game.refresh()

    if (this.trainer && this.enemyIndex < this.enemies.length - 1) {
      this.enemyIndex += 1
      this.enemy = this.enemies[this.enemyIndex]
      this.stagesE = emptyStages()
      this.displayHpE = this.enemy.hp
      await this.say(`${this.trainer.name} sent out ${nameOf(this.enemy)}!`)
      await this.entryEffect(this.enemy, false)
      this.phase = 'main'
      return
    }

    if (this.trainer && this.trainer.money > 0) {
      this.game.state.player.money += this.trainer.money
      await this.say(`You received $${this.trainer.money} for winning!`)
      this.game.refresh()
    }
    this.finish('win')
  }

  private async handlePlayerFaint() {
    const healthy = this.party().some((m) => m.hp > 0)
    if (!healthy) {
      await this.say('You have no beasts left that can fight...')
      if (this.opts.noBlackout) {
        await this.say('Your Frontier challenge is over.')
      } else {
        await this.say('Everything goes dark. You black out!')
      }
      this.finish('lose')
      return
    }
    this.phase = 'busy'
    await this.say('Choose another beast!')
    const index = await this.chooseParty(true)
    const mon = this.party()[index]
    this.active = mon
    this.stagesP = emptyStages()
    this.displayHpP = mon.hp
    await this.say(`Go, ${nameOf(mon)}!`)
    await this.entryEffect(mon, true)
    this.phase = 'main'
  }

  private async itemTurn(id: keyof typeof ITEMS) {
    this.phase = 'busy'
    const item = ITEMS[id]
    if (item.kind === 'ball') {
      if (this.trainer) {
        await this.say("You cannot catch another trainer's beast!")
        this.phase = 'main'
        return
      }
      this.consumeItem(id)
      this.game.audio.sfx('confirm')
      await this.say(`You threw a ${item.name}!`)
      const chance = catchChance(this.enemy, item.bonus ?? 1)
      if (this.game.rng() < chance) {
        this.game.audio.sfx('catch')
        await this.say(`Gotcha! ${nameOf(this.enemy)} was caught!`)
        if (this.enemy.heldItem) {
          const held = this.enemy.heldItem
          this.enemy.heldItem = undefined
          const player = this.game.state.player
          player.heldItems[held] = (player.heldItems[held] ?? 0) + 1
          await this.say(`It was holding a ${HELD_ITEMS[held].name}!`)
        }
        const player = this.game.state.player
        if (!player.caught.includes(this.enemy.species)) player.caught.push(this.enemy.species)
        if (!player.seen.includes(this.enemy.species)) player.seen.push(this.enemy.species)
        if (this.enemy.variant) {
          const key = variantKey(this.enemy.species, this.enemy.variant)
          if (!player.variantsCaught.includes(key)) player.variantsCaught.push(key)
          await this.say(`It has a rare ${VARIANT_NAMES[this.enemy.variant]} palette!`)
        }
        if (this.party().length < 6) {
          this.party().push(this.enemy)
          this.game.refresh()
          await this.say(`${nameOf(this.enemy)} joined your team!`)
        } else {
          player.box.push(this.enemy)
          this.game.refresh()
          await this.say(`${nameOf(this.enemy)} was sent to the box!`)
        }
        this.finish('catch')
      } else {
        await this.say('The beast broke free!')
        await this.enemyFreeAttack()
        if (this.active.hp <= 0) {
          await this.handlePlayerFaint()
          return
        }
        const ended = await this.endOfTurn()
        if (ended === 'player') {
          await this.handlePlayerFaint()
          return
        }
        this.phase = 'main'
      }
      return
    }

    if (item.kind === 'heal') {
      if (this.active.hp >= this.active.maxHp) {
        await this.say('It would have no effect.')
        this.phase = 'main'
        return
      }
      this.consumeItem(id)
      this.active.hp = Math.min(this.active.maxHp, this.active.hp + (item.amount ?? 20))
      this.game.audio.sfx('heal')
      await this.say(`${nameOf(this.active)} recovered HP!`)
    } else {
      const poisonOnly = id === 'antidote'
      const canCure = this.active.status && (!poisonOnly || this.active.status === 'psn' || this.active.status === 'tox')
      if (!canCure) {
        await this.say('It would have no effect.')
        this.phase = 'main'
        return
      }
      this.consumeItem(id)
      this.active.status = null
      this.active.statusTurns = 0
      await this.say(`${nameOf(this.active)} was cured!`)
    }
    await this.enemyFreeAttack()
    if (this.active.hp <= 0) {
      await this.handlePlayerFaint()
      return
    }
    const ended = await this.endOfTurn()
    if (ended === 'player') {
      await this.handlePlayerFaint()
      return
    }
    this.phase = 'main'
  }

  private async runTurn() {
    this.phase = 'busy'
    if (this.trainer) {
      await this.say('There is no running from a trainer battle!')
      this.phase = 'main'
      return
    }
    this.runAttempts += 1
    if (canFlee(this.effSpeed(this.active), this.effSpeed(this.enemy), this.runAttempts, this.game.rng)) {
      this.game.audio.sfx('cancel')
      await this.say('You got away safely!')
      this.finish('run')
      return
    }
    await this.say('You could not get away!')
    await this.enemyFreeAttack()
    if (this.active.hp <= 0) {
      await this.handlePlayerFaint()
      return
    }
    this.phase = 'main'
  }

  private finish(result: 'win' | 'lose' | 'run' | 'catch') {
    if (this.finished) return
    this.finished = true
    if (result === 'win' || result === 'catch') {
      this.game.audio.playJingle('victory', 2.6, this.game.currentMusic())
    } else {
      this.game.audio.play(this.game.currentMusic())
    }
    if (result === 'lose' && this.opts.noBlackout) {
      // Pop the battle first so the caller's follow-up dialogue is not closed
      // by the blackout path, and leave the player where they are.
      this.game.pop()
      this.opts.onEnd?.(result)
    } else if (result === 'lose') {
      this.opts.onEnd?.(result)
      this.game.blackout()
    } else {
      // Remove this battle first, then let the caller open follow-up dialogue,
      // otherwise popping would dismiss the newly pushed dialogue instead.
      this.game.pop()
      this.opts.onEnd?.(result)
    }
    this.game.refresh()
  }

  render(ctx: CanvasRenderingContext2D) {
    // sky and ground
    const bands = ['#a8dce8', '#b6e4ee', '#c4ecf2', '#d2f2f4']
    bands.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(0, i * 16, 160, 16)
    })
    ctx.fillStyle = '#cfe89a'
    ctx.fillRect(0, 64, 160, 32)
    ctx.fillStyle = '#8cc85a'
    ctx.fillRect(0, 84, 160, 12)
    ctx.fillStyle = '#76b84a'
    ctx.fillRect(0, 94, 160, 2)

    // platforms
    ctx.fillStyle = 'rgba(60,110,40,0.28)'
    ctx.beginPath()
    ctx.ellipse(120, 60, 30, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(52, 92, 30, 8, 0, 0, Math.PI * 2)
    ctx.fill()

    const motion = !this.game.settings.reduceMotion
    const shakeEnemy = motion && this.shakeE > 0 ? Math.sin(this.time * 70) * 3 : 0
    const shakePlayer = motion && this.shakeP > 0 ? Math.sin(this.time * 70) * 3 : 0
    drawMonster(ctx, this.enemy.species, 96 + shakeEnemy, 12, 2, false, false, this.enemy.variant)
    if (this.active) {
      drawMonster(ctx, this.active.species, 28 + shakePlayer, 44, 2, true, false, this.active.variant)
    }

    // enemy box
    panel(ctx, 2, 4, 76, 24)
    text(ctx, nameOf(this.enemy), 7, 7, COLORS.ink, 7)
    text(ctx, `Lv${this.enemy.level}`, 71, 7, COLORS.inkSoft, 6, 'right')
    hpBar(ctx, 7, 17, 66, this.displayHpE / this.enemy.maxHp, 3)
    if (this.enemy.status) text(ctx, statusLabel(this.enemy.status), 71, 17, COLORS.red, 5, 'right')

    // player box
    if (this.active) {
      panel(ctx, 84, 54, 74, 36)
      text(ctx, nameOf(this.active), 89, 57, COLORS.ink, 7)
      text(ctx, `Lv${this.active.level}`, 153, 57, COLORS.inkSoft, 6, 'right')
      hpBar(ctx, 89, 67, 62, this.displayHpP / this.active.maxHp, 3)
      text(ctx, `${Math.max(0, Math.round(this.displayHpP))}/${this.active.maxHp}`, 153, 73, COLORS.ink, 6, 'right')
      if (this.active.status) text(ctx, statusLabel(this.active.status), 89, 73, COLORS.red, 6)
      const lvlFloor = this.active.level * this.active.level * this.active.level
      const nextFloor = (this.active.level + 1) * (this.active.level + 1) * (this.active.level + 1)
      xpBar(ctx, 89, 83, 62, (this.active.xp - lvlFloor) / Math.max(1, nextFloor - lvlFloor))
    }

    // textbox
    panel(ctx, 2, 96, 156, 46)
    if (this.lines.length > 0) {
      const line = this.lines[0]
      const shown = line.text.slice(0, Math.floor(line.reveal))
      this.drawWrapped(ctx, shown, 9, 104, 142)
    } else {
      this.renderMenu(ctx)
    }
  }

  private drawWrapped(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, maxWidth: number) {
    ctx.font = '8px "Courier New", ui-monospace, monospace'
    const words = str.split(' ')
    let line = ''
    let row = 0
    for (const word of words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxWidth && line) {
        text(ctx, line, x, y + row * 11, COLORS.ink, 8)
        row += 1
        line = word
      } else {
        line = test
      }
    }
    text(ctx, line, x, y + row * 11, COLORS.ink, 8)
  }

  private drawScrollHints(ctx: CanvasRenderingContext2D, start: number, length: number) {
    if (start > 0) text(ctx, '^', 155, 101, COLORS.inkSoft, 6, 'right')
    if (start + LIST_ROWS < length) text(ctx, 'v', 155, 132, COLORS.inkSoft, 6, 'right')
  }

  private renderMenu(ctx: CanvasRenderingContext2D) {
    // Nothing to ask when the party is empty; begin() ends the battle instead.
    if (!this.active) return
    const promptY = 103
    if (this.phase === 'move') {
      text(ctx, 'Choose a move.', 9, promptY, COLORS.ink, 7)
      const slots = this.active.moves
      slots.forEach((slot, i) => {
        const col = i % 2
        const row = Math.floor(i / 2)
        const x = 11 + col * 72
        const y = 112 + row * 11
        const sel = i === this.moveIndex
        if (sel) {
          ctx.fillStyle = COLORS.red
          ctx.fillRect(x - 4, y + 2, 2, 3)
        }
        text(ctx, MOVES[slot.id].name, x, y, COLORS.ink, 7)
      })
      const slot = slots[this.moveIndex]
      if (slot) {
        const move = MOVES[slot.id]
        const category = move.category === 'physical' ? 'PHY' : move.category === 'special' ? 'SPE' : 'STA'
        text(
          ctx,
          `${move.type.toUpperCase()} ${category}  PP ${slot.pp}/${slot.maxPp}  ${move.power > 0 ? `PWR ${move.power}` : 'STATUS'}`,
          11,
          133,
          COLORS.inkSoft,
          6,
        )
      }
      return
    }
    if (this.phase === 'bag') {
      const list = this.battleItems()
      text(ctx, 'Use an item.', 9, promptY, COLORS.ink, 7)
      if (list.length === 0) {
        text(ctx, 'Your bag is empty.', 9, 114, COLORS.inkSoft, 7)
        return
      }
      const start = windowStart(this.subIndex, list.length)
      list.slice(start, start + LIST_ROWS).forEach((entry, i) => {
        const index = start + i
        const y = 112 + i * 9
        if (index === this.subIndex) {
          ctx.fillStyle = COLORS.red
          ctx.fillRect(5, y + 2, 2, 3)
        }
        const def = ITEMS[entry.id]
        text(ctx, `${def.name} x${entry.count}`, 10, y, COLORS.ink, 6)
      })
      this.drawScrollHints(ctx, start, list.length)
      return
    }
    if (this.phase === 'party' || this.phase === 'partyForced') {
      text(ctx, this.forcedSwitch ? 'Choose your next beast!' : 'Switch to which beast?', 9, promptY, COLORS.ink, 7)
      const party = this.party()
      const start = windowStart(this.subIndex, party.length)
      party.slice(start, start + LIST_ROWS).forEach((mon, i) => {
        const index = start + i
        const y = 112 + i * 9
        if (index === this.subIndex) {
          ctx.fillStyle = COLORS.red
          ctx.fillRect(5, y + 2, 2, 3)
        }
        const tag = mon === this.active ? ' (active)' : mon.hp <= 0 ? ' (fainted)' : ''
        text(ctx, `${nameOf(mon)} Lv${mon.level}${tag}`, 10, y, COLORS.ink, 6)
        text(ctx, `${mon.hp}/${mon.maxHp}`, 152, y, COLORS.inkSoft, 6, 'right')
      })
      this.drawScrollHints(ctx, start, party.length)
      return
    }

    text(ctx, `What will ${nameOf(this.active)} do?`, 9, promptY, COLORS.ink, 7)
    MENU_LABELS.forEach((label, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const x = 12 + col * 74
      const y = 113 + row * 11
      if (i === this.menuIndex) {
        ctx.fillStyle = COLORS.red
        ctx.fillRect(x - 3, y + 2, 2, 3)
      }
      text(ctx, label, x, y, COLORS.ink, 7)
    })
  }
}

function statusMessage(status: Exclude<StatusId, null>): string {
  if (status === 'psn') return 'was poisoned!'
  if (status === 'tox') return 'was badly poisoned!'
  if (status === 'par') return 'is paralyzed!'
  if (status === 'brn') return 'was burned!'
  if (status === 'frz') return 'was frozen!'
  return 'fell asleep!'
}
