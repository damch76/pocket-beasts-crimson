import { MOVES } from './data/moves'
import { SPECIES } from './data/species'
import { learnMove } from './moves'
import type { Monster, MoveSlot, SpeciesDef, StatusId } from './types'

export interface CalcStats {
  maxHp: number
  atk: number
  def: number
  spAtk: number
  spDef: number
  spd: number
}

export function xpForLevel(level: number): number {
  return level * level * level
}

export function calcStats(species: SpeciesDef, level: number): CalcStats {
  const b = species.base
  return {
    maxHp: Math.floor((b.hp * 2 * level) / 100) + level + 10,
    atk: Math.floor((b.atk * 2 * level) / 100) + 5,
    def: Math.floor((b.def * 2 * level) / 100) + 5,
    spAtk: Math.floor((b.spAtk * 2 * level) / 100) + 5,
    spDef: Math.floor((b.spDef * 2 * level) / 100) + 5,
    spd: Math.floor((b.spd * 2 * level) / 100) + 5,
  }
}

export function movesFor(speciesId: string, level: number): MoveSlot[] {
  const species = SPECIES[speciesId]
  const known = species.learnset.filter((l) => l.level <= level)
  if (known.length === 0) known.push(species.learnset[0])
  const picked = known.slice(-4)
  return picked.map((entry) => {
    const def = MOVES[entry.move]
    return { id: entry.move, pp: def.pp, maxPp: def.pp }
  })
}

export function createMonster(speciesId: string, level: number): Monster {
  const species = SPECIES[speciesId]
  if (!species) throw new Error(`Unknown species: ${speciesId}`)
  const stats = calcStats(species, level)
  return {
    species: speciesId,
    level,
    xp: xpForLevel(level),
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    atk: stats.atk,
    def: stats.def,
    spAtk: stats.spAtk,
    spDef: stats.spDef,
    spd: stats.spd,
    moves: movesFor(speciesId, level),
    status: null,
    statusTurns: 0,
  }
}

export function nameOf(mon: Monster): string {
  return mon.nickname ?? SPECIES[mon.species].name
}

export function speciesOf(mon: Monster): SpeciesDef {
  return SPECIES[mon.species]
}

function recalc(mon: Monster, keepRatio: boolean) {
  const species = SPECIES[mon.species]
  const stats = calcStats(species, mon.level)
  const ratio = mon.maxHp > 0 ? mon.hp / mon.maxHp : 1
  mon.maxHp = stats.maxHp
  mon.atk = stats.atk
  mon.def = stats.def
  mon.spAtk = stats.spAtk
  mon.spDef = stats.spDef
  mon.spd = stats.spd
  mon.hp = keepRatio ? Math.max(1, Math.round(stats.maxHp * ratio)) : stats.maxHp
}

export interface GrowthResult {
  messages: string[]
  evolvedInto?: string
}

export function grantXp(mon: Monster, amount: number): GrowthResult {
  const messages: string[] = []
  mon.xp += amount
  while (mon.level < 100 && mon.xp >= xpForLevel(mon.level + 1)) {
    mon.level += 1
    const oldMax = mon.maxHp
    recalc(mon, false)
    mon.hp += mon.maxHp - oldMax
    messages.push(`${nameOf(mon)} grew to Lv ${mon.level}!`)

    const species = SPECIES[mon.species]
    for (const entry of species.learnset) {
      if (entry.level !== mon.level) continue
      if (mon.moves.some((m) => m.id === entry.move)) continue
      // Level-up learning still auto-replaces the oldest move; Orin the move
      // tutor in Tidehollow lets the player rebuild a set deliberately.
      const result = learnMove(mon, entry.move, mon.moves.length >= 4 ? 0 : undefined)
      if (result.ok) messages.push(result.message)
    }

    if (species.evolvesAt && mon.level >= species.evolvesAt && species.evolvesTo) {
      const from = nameOf(mon)
      mon.species = species.evolvesTo
      mon.nickname = undefined
      recalc(mon, true)
      // Keep the moves the beast already knows. The evolved form's learnset
      // takes over on later levels, so coverage moves are not erased by the
      // evolution itself.
      messages.push(`${from} is evolving!`)
      messages.push(`It became ${SPECIES[mon.species].name}!`)
      return { messages, evolvedInto: mon.species }
    }
  }
  if (messages.length === 0) messages.push(`${nameOf(mon)} gained ${amount} XP.`)
  return { messages }
}

export function healMonster(mon: Monster) {
  mon.hp = mon.maxHp
  mon.status = null
  mon.statusTurns = 0
  for (const m of mon.moves) m.pp = m.maxPp
}

export function statusLabel(status: StatusId): string {
  if (status === 'psn') return 'PSN'
  if (status === 'tox') return 'TOX'
  if (status === 'par') return 'PAR'
  if (status === 'slp') return 'SLP'
  if (status === 'brn') return 'BRN'
  if (status === 'frz') return 'FRZ'
  return ''
}

export function statusName(status: StatusId): string {
  if (status === 'psn') return 'poisoned'
  if (status === 'tox') return 'badly poisoned'
  if (status === 'par') return 'paralyzed'
  if (status === 'slp') return 'asleep'
  if (status === 'brn') return 'burned'
  if (status === 'frz') return 'frozen'
  return 'healthy'
}
