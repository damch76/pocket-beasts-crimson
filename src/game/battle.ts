import { effectiveness } from './data/moves'
import { HELD_ITEMS } from './data/heldItems'
import { SPECIES } from './data/species'
import type { Monster, MoveDef, StatKey } from './types'
import type { Rng } from './rng'

export type StageTable = Record<StatKey, number>

export function emptyStages(): StageTable {
  return { atk: 0, def: 0, spAtk: 0, spDef: 0, spd: 0 }
}

export function stageMultiplier(stage: number): number {
  const s = Math.max(-6, Math.min(6, stage))
  return s >= 0 ? (2 + s) / 2 : 2 / (2 - s)
}

export interface DamageResult {
  damage: number
  effectiveness: number
  crit: boolean
  /** True when the defender's Sturdy ability turned a knock-out into 1 HP. */
  sturdy?: boolean
}

export interface DamageContext {
  /** Set once Sturdy has already saved this monster in the current battle. */
  sturdyUsed?: boolean
}

function isPhysical(move: MoveDef): boolean {
  return move.category === 'physical'
}

/** Trait multipliers that apply to the attacking side. */
function attackTraitMultiplier(attacker: Monster, move: MoveDef): number {
  const trait = SPECIES[attacker.species]?.trait
  const lowHp = attacker.hp <= Math.floor(attacker.maxHp / 3)
  if (lowHp && move.type === 'fire' && trait === 'blaze') return 1.5
  if (lowHp && move.type === 'water' && trait === 'torrent') return 1.5
  if (lowHp && move.type === 'grass' && trait === 'overgrow') return 1.5
  if (trait === 'guts' && attacker.status && isPhysical(move)) return 1.5
  return 1
}

/** Held-item multipliers that apply to the attacking side. */
function heldItemMultiplier(attacker: Monster, move: MoveDef): number {
  if (!attacker.heldItem) return 1
  const item = HELD_ITEMS[attacker.heldItem]
  if (!item?.type || !item.boost) return 1
  return item.type === move.type ? item.boost : 1
}

/**
 * Damage for one hit. `attackStage` and `defenseStage` are the stages for the
 * stat pair the move uses: Attack/Defense for physical moves, Sp. Atk/Sp. Def
 * for special moves.
 */
export function computeDamage(
  attacker: Monster,
  defender: Monster,
  move: MoveDef,
  attackStage: number,
  defenseStage: number,
  rng: Rng,
  context: DamageContext = {},
): DamageResult {
  const atkSpecies = SPECIES[attacker.species]
  const defSpecies = SPECIES[defender.species]
  const eff = effectiveness(move.type, defSpecies.types)
  if (move.power <= 0 || move.category === 'status' || eff === 0) {
    return { damage: 0, effectiveness: eff, crit: false }
  }

  const critChance = move.highCrit ? 1 / 8 : 1 / 16
  const crit = rng() < critChance
  const physical = isPhysical(move)
  const rawAtk = physical ? attacker.atk : attacker.spAtk
  const rawDef = physical ? defender.def : defender.spDef

  let atk = rawAtk * stageMultiplier(attackStage)
  if (physical && attacker.status === 'brn') atk *= 0.5
  atk *= attackTraitMultiplier(attacker, move)
  if (crit) atk *= 1.5

  const def = Math.max(1, rawDef * stageMultiplier(defenseStage))
  const stab = atkSpecies.types.includes(move.type) ? 1.5 : 1
  const rand = 0.85 + rng() * 0.15
  const item = heldItemMultiplier(attacker, move)

  let dmg = Math.floor((((2 * attacker.level) / 5 + 2) * move.power * (atk / def)) / 50 + 2)
  dmg = Math.floor(dmg * stab * eff * rand * item)
  dmg = Math.max(1, dmg)

  let sturdy = false
  const sturdyTrait = defSpecies.trait === 'sturdy'
  if (sturdyTrait && !context.sturdyUsed && defender.hp === defender.maxHp && defender.hp > 1 && dmg >= defender.hp) {
    dmg = defender.hp - 1
    sturdy = true
  }

  return { damage: dmg, effectiveness: eff, crit, sturdy }
}

export function catchChance(mon: Monster, ballBonus: number): number {
  const species = SPECIES[mon.species]
  const statusBonus = mon.status === 'slp' || mon.status === 'frz' ? 2 : mon.status ? 1.5 : 1
  const a = ((3 * mon.maxHp - 2 * mon.hp) * species.catchRate * ballBonus * statusBonus) / (3 * mon.maxHp)
  return Math.max(0.03, Math.min(0.95, a / 255))
}

export function canFlee(
  playerSpd: number,
  enemySpd: number,
  attempts: number,
  rng: Rng,
): boolean {
  const odds = ((playerSpd * 32) / Math.max(1, Math.floor(enemySpd / 4))) + 30 * attempts
  if (odds > 255) return true
  return rng() * 256 < odds
}

export function xpReward(defeated: Monster): number {
  const species = SPECIES[defeated.species]
  return Math.max(1, Math.floor((species.xpYield * defeated.level) / 5))
}
