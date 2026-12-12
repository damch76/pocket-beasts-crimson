import { computeDamage, xpReward } from './battle'
import { MOVES } from './data/moves'
import { MAPS } from './data/maps'
import { SPECIES } from './data/species'
import { createMonster, movesFor, xpForLevel } from './monster'
import type { Rng } from './rng'
import type { Monster } from './types'

export interface BalanceRow {
  species: string
  level: number
  move: string
  category: string
  damage: number
  hitsToKO: number
  xpToNext: number
}

export interface MatchupRow {
  species: string
  level: number
  target: string
  move: string
  effectiveness: number
  damage: number
  hitsToKO: number
  /** Targets this species has no non-immune damaging move against. */
  immuneTargets: string[]
}

export interface WildPacingRow {
  level: number
  averageXp: number
  fightsToNext: number
}

// Deterministic, middle-of-the-road rolls: no crit, average variance.
const fixedRng: Rng = () => 0.5

function bestDamage(attacker: Monster, target: Monster) {
  let damage = 0
  let move = 'none'
  let category = 'none'
  let effectiveness = 1
  for (const slot of attacker.moves) {
    const def = MOVES[slot.id]
    if (!def || def.power <= 0) continue
    const result = computeDamage(attacker, target, def, 0, 0, fixedRng)
    if (result.effectiveness > 0 && result.damage > damage) {
      damage = result.damage
      move = def.name
      category = def.category
      effectiveness = result.effectiveness
    }
  }
  return { damage, move, category, effectiveness }
}

/**
 * A quick, readable balance table: each species' best damaging move against a
 * neutral same-level target, plus the XP needed for its next level. Outliers
 * here are usually one-shot kills or fights that drag past ten turns.
 */
export function balanceTable(level = 10, targetSpecies = 'rattletail'): BalanceRow[] {
  const target = createMonster(targetSpecies, level)
  return Object.keys(SPECIES).map((species) => {
    const attacker = createMonster(species, level)
    const best = bestDamage(attacker, target)
    return {
      species,
      level,
      move: best.move,
      category: best.category,
      damage: best.damage,
      hitsToKO: best.damage > 0 ? Math.ceil(target.maxHp / best.damage) : 999,
      xpToNext: xpForLevel(level + 1) - xpForLevel(level),
    }
  })
}

/**
 * For each species, find the same-level matchup that takes the longest to win
 * while still being damageable. This catches bulky walls and type coverage
 * holes that the neutral table hides.
 */
export function matchupTable(level = 10): MatchupRow[] {
  const ids = Object.keys(SPECIES)
  return ids.map((species) => {
    const attacker = createMonster(species, level)
    let worst: MatchupRow = {
      species,
      level,
      target: 'none',
      move: 'none',
      effectiveness: 1,
      damage: 0,
      hitsToKO: 0,
      immuneTargets: [],
    }
    for (const targetId of ids) {
      const target = createMonster(targetId, level)
      const best = bestDamage(attacker, target)
      if (best.damage === 0) {
        worst.immuneTargets.push(targetId)
        continue
      }
      const hitsToKO = Math.ceil(target.maxHp / best.damage)
      if (hitsToKO > worst.hitsToKO) {
        worst = {
          species,
          level,
          target: targetId,
          move: best.move,
          effectiveness: best.effectiveness,
          damage: best.damage,
          hitsToKO,
          immuneTargets: worst.immuneTargets,
        }
      }
    }
    return worst
  })
}

/**
 * Expected wild encounters needed per level on a map, using the midpoint of
 * each encounter's level range and the current XP formula.
 */
export function wildXpPacing(mapId = 'route1', fromLevel = 5, toLevel = 13): WildPacingRow[] {
  const map = MAPS.find((entry) => entry.id === mapId)
  const table = map?.encounters?.table ?? []
  if (table.length === 0) return []
  const rows: WildPacingRow[] = []
  for (let level = fromLevel; level < toLevel; level += 1) {
    let total = 0
    let samples = 0
    for (const entry of table) {
      for (let wildLevel = entry.min; wildLevel <= entry.max; wildLevel += 1) {
        total += xpReward(createMonster(entry.species, wildLevel))
        samples += 1
      }
    }
    const averageXp = samples > 0 ? total / samples : 0
    const needed = xpForLevel(level + 1) - xpForLevel(level)
    rows.push({
      level,
      averageXp,
      fightsToNext: averageXp > 0 ? needed / averageXp : 999,
    })
  }
  return rows
}

/** Moves a species can know by a level; used by the validation tests. */
export function knownMovesAt(species: string, level: number): string[] {
  return movesFor(species, level).map((slot) => slot.id)
}
