import {
  HELD_ITEMS,
  HELD_SHOP_STOCK,
  HELD_SHOP_STOCK_BASIC,
  HELD_SHOP_STOCK_EMBER,
} from './heldItems'
import { ACHIEVEMENTS, CARD_RANKS } from './achievements'
import { FRONTIER_BRAINS, FRONTIER_POOL, FRONTIER_SHOP, FRONTIER_TRAINERS, RENTAL_TEAMS } from './frontier'
import { ITEMS, SHOP_STOCK, SHOP_STOCK_EMBER, SHOP_STOCK_SUMMIT, SHOP_STOCK_TIDE, SHOP_STOCK_WILLOW } from './items'
import { JOURNAL_MILESTONES, SPECIES_ORDER, type RewardBundle } from './journal'
import { MAPS, validateMaps, unreachableMaps } from './maps'
import { MOVES } from './moves'
import { FIELD_REQUESTS } from './requests'
import { SPECIES, STARTERS } from './species'
import { TRAITS } from './traits'
import { TRAINERS } from './trainers'
import type { HeldItemId, ItemId, MoveCategory, StatKey, StatusId, TypeId } from '../types'

const TYPES: TypeId[] = ['normal', 'fire', 'water', 'grass', 'electric', 'rock', 'flying', 'poison', 'bug', 'ground']
const STATUSES: Exclude<StatusId, null>[] = ['psn', 'tox', 'par', 'slp', 'brn', 'frz']
const CATEGORIES: MoveCategory[] = ['physical', 'special', 'status']
const STATS: StatKey[] = ['atk', 'def', 'spAtk', 'spDef', 'spd']

function finiteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function validateReward(problems: string[], label: string, reward: RewardBundle) {
  let hasReward = false
  if (reward.money !== undefined) {
    if (!finiteNumber(reward.money) || reward.money <= 0) problems.push(`${label}: bad money reward`)
    else hasReward = true
  }
  if (reward.bp !== undefined) {
    if (!Number.isInteger(reward.bp) || reward.bp <= 0) problems.push(`${label}: bad BP reward`)
    else hasReward = true
  }
  for (const [id, count] of Object.entries(reward.items ?? {})) {
    if (!ITEMS[id as ItemId]) problems.push(`${label}: item reward "${id}" is missing`)
    if (!Number.isInteger(count) || (count as number) <= 0) problems.push(`${label}: bad item count for "${id}"`)
    else hasReward = true
  }
  for (const [id, count] of Object.entries(reward.heldItems ?? {})) {
    if (!HELD_ITEMS[id as HeldItemId]) problems.push(`${label}: held item reward "${id}" is missing`)
    if (!Number.isInteger(count) || (count as number) <= 0) problems.push(`${label}: bad held item count for "${id}"`)
    else hasReward = true
  }
  if (!hasReward) problems.push(`${label}: reward is empty`)
}

/** Check every data table the game reads. Tests call this; a release build can too. */
export function validateContent(): string[] {
  const problems: string[] = []

  for (const [key, species] of Object.entries(SPECIES)) {
    if (species.id !== key) problems.push(`species "${key}": id is "${species.id}"`)
    if (!species.name) problems.push(`species "${key}": has no name`)
    if (!Array.isArray(species.types) || species.types.length === 0) problems.push(`species "${key}": has no types`)
    for (const type of species.types ?? []) {
      if (!TYPES.includes(type)) problems.push(`species "${key}": unknown type "${type}"`)
    }
    for (const [stat, value] of Object.entries(species.base ?? {})) {
      if (!finiteNumber(value) || value <= 0) problems.push(`species "${key}": base ${stat} is invalid`)
    }
    for (const stat of STATS) {
      if (!finiteNumber(species.base?.[stat])) problems.push(`species "${key}": base ${stat} is missing`)
    }
    if (!finiteNumber(species.catchRate) || species.catchRate < 1 || species.catchRate > 255) {
      problems.push(`species "${key}": catchRate must be 1..255`)
    }
    if (!finiteNumber(species.xpYield) || species.xpYield <= 0) problems.push(`species "${key}": xpYield must be positive`)
    if (!species.trait || !TRAITS[species.trait]) problems.push(`species "${key}": unknown trait "${species.trait}"`)
    if (!Array.isArray(species.learnset) || species.learnset.length === 0) {
      problems.push(`species "${key}": has no learnset`)
    }
    for (const entry of species.learnset ?? []) {
      if (!MOVES[entry.move]) problems.push(`species "${key}": learnset move "${entry.move}" is missing`)
      if (!Number.isInteger(entry.level) || entry.level < 1 || entry.level > 100) {
        problems.push(`species "${key}": bad learn level ${entry.level} for ${entry.move}`)
      }
    }
    if (species.evolvesAt !== undefined) {
      if (!Number.isInteger(species.evolvesAt) || species.evolvesAt < 2 || species.evolvesAt > 100) {
        problems.push(`species "${key}": bad evolvesAt ${species.evolvesAt}`)
      }
      if (!species.evolvesTo || !SPECIES[species.evolvesTo]) problems.push(`species "${key}": evolvesTo "${species.evolvesTo}" is missing`)
    }
  }

  for (const starter of STARTERS) {
    if (!SPECIES[starter]) problems.push(`starter "${starter}" is missing`)
  }
  for (const [key, trait] of Object.entries(TRAITS)) {
    if (!trait.name || !trait.desc) problems.push(`trait "${key}": needs a name and description`)
  }

  for (const [key, move] of Object.entries(MOVES)) {
    if (move.id !== key) problems.push(`move "${key}": id is "${move.id}"`)
    if (!move.name) problems.push(`move "${key}": has no name`)
    if (!TYPES.includes(move.type)) problems.push(`move "${key}": unknown type "${move.type}"`)
    if (!CATEGORIES.includes(move.category)) problems.push(`move "${key}": bad category "${move.category}"`)
    if (!Number.isInteger(move.pp) || move.pp < 1) problems.push(`move "${key}": bad PP ${move.pp}`)
    if (!finiteNumber(move.acc) || move.acc < 0 || move.acc > 100) problems.push(`move "${key}": bad accuracy ${move.acc}`)
    if (!finiteNumber(move.power) || move.power < 0) problems.push(`move "${key}": bad power ${move.power}`)
    if (move.category === 'status' && move.power > 0) problems.push(`move "${key}": status moves cannot have power`)
    if (move.category !== 'status' && move.power === 0) problems.push(`move "${key}": damaging moves need power`)
    if (move.power === 0 && !move.stat && !move.status && !move.heal) problems.push(`move "${key}": does nothing`)
    if (move.priority !== undefined && !Number.isInteger(move.priority)) problems.push(`move "${key}": bad priority`)
    if (move.status && !STATUSES.includes(move.status)) problems.push(`move "${key}": bad status "${move.status}"`)
    if (move.statusChance !== undefined && (!finiteNumber(move.statusChance) || move.statusChance < 0 || move.statusChance > 100)) {
      problems.push(`move "${key}": bad status chance`)
    }
    if (move.stat) {
      if (!STATS.includes(move.stat.target)) problems.push(`move "${key}": bad stat target`)
      if (!Number.isInteger(move.stat.stages) || move.stat.stages === 0) problems.push(`move "${key}": bad stat stages`)
      if (move.statChance !== undefined && (!finiteNumber(move.statChance) || move.statChance < 0 || move.statChance > 100)) {
        problems.push(`move "${key}": bad stat chance`)
      }
    }
    if (move.drain !== undefined && (!finiteNumber(move.drain) || move.drain <= 0 || move.drain > 1)) {
      problems.push(`move "${key}": bad drain ratio`)
    }
    if (move.recoil !== undefined && (!finiteNumber(move.recoil) || move.recoil <= 0 || move.recoil > 1)) {
      problems.push(`move "${key}": bad recoil ratio`)
    }
    if (move.heal !== undefined && (!finiteNumber(move.heal) || move.heal <= 0 || move.heal > 1)) {
      problems.push(`move "${key}": bad heal ratio`)
    }
    if (move.multiHit) {
      const { min, max } = move.multiHit
      if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min || max > 5) {
        problems.push(`move "${key}": bad multi-hit range`)
      }
    }
  }

  for (const [key, item] of Object.entries(ITEMS)) {
    if (item.id !== key) problems.push(`item "${key}": id is "${item.id}"`)
    if (!finiteNumber(item.price) || item.price < 0) problems.push(`item "${key}": bad price`)
    if (!['heal', 'cure', 'ball'].includes(item.kind)) problems.push(`item "${key}": bad kind "${item.kind}"`)
    if (item.kind === 'heal' && (!finiteNumber(item.amount) || item.amount <= 0)) problems.push(`item "${key}": heal needs an amount`)
    if (item.kind === 'ball' && (!finiteNumber(item.bonus) || item.bonus <= 0)) problems.push(`item "${key}": ball needs a bonus`)
  }
  for (const stock of [SHOP_STOCK, SHOP_STOCK_WILLOW, SHOP_STOCK_EMBER, SHOP_STOCK_TIDE, SHOP_STOCK_SUMMIT]) {
    for (const id of stock) {
      if (!ITEMS[id]) problems.push(`shop stock item "${id}" is missing`)
    }
  }

  for (const [key, item] of Object.entries(HELD_ITEMS)) {
    if (item.id !== key) problems.push(`held item "${key}": id is "${item.id}"`)
    if (!item.name) problems.push(`held item "${key}": has no name`)
    if (!finiteNumber(item.price) || item.price < 0) problems.push(`held item "${key}": bad price`)
    if (item.type && !TYPES.includes(item.type)) problems.push(`held item "${key}": unknown type "${item.type}"`)
    if (item.boost !== undefined && (!finiteNumber(item.boost) || item.boost <= 0)) problems.push(`held item "${key}": bad boost`)
    if (item.heal !== undefined && (!finiteNumber(item.heal) || item.heal <= 0 || item.heal > 1)) {
      problems.push(`held item "${key}": bad heal ratio`)
    }
    if (!item.type && !item.heal) problems.push(`held item "${key}": does nothing`)
  }
  for (const stock of [HELD_SHOP_STOCK, HELD_SHOP_STOCK_BASIC, HELD_SHOP_STOCK_EMBER]) {
    for (const id of stock) {
      if (!HELD_ITEMS[id]) problems.push(`held shop stock item "${id}" is missing`)
    }
  }

  for (const [key, trainer] of Object.entries(TRAINERS)) {
    if (trainer.id !== key) problems.push(`trainer "${key}": id is "${trainer.id}"`)
    if (!trainer.name) problems.push(`trainer "${key}": has no name`)
    if (!Array.isArray(trainer.party) || trainer.party.length === 0) problems.push(`trainer "${key}": has no party`)
    for (const member of trainer.party ?? []) {
      if (!SPECIES[member.species]) problems.push(`trainer "${key}": species "${member.species}" is missing`)
      if (!Number.isInteger(member.level) || member.level < 1 || member.level > 100) {
        problems.push(`trainer "${key}": bad level ${member.level}`)
      }
      if (member.heldItem && !HELD_ITEMS[member.heldItem]) {
        problems.push(`trainer "${key}": held item "${member.heldItem}" is missing`)
      }
    }
  }

  for (const id of FRONTIER_POOL) {
    if (!SPECIES[id]) problems.push(`frontier pool species "${id}" is missing`)
  }
  for (const trainer of [...FRONTIER_TRAINERS, ...FRONTIER_BRAINS]) {
    if (!trainer.id || !trainer.name || !trainer.cls) problems.push(`frontier trainer "${trainer.id}" is incomplete`)
    if (!trainer.intro || !trainer.defeat) problems.push(`frontier trainer "${trainer.id}" needs intro and defeat lines`)
    if (trainer.species.length < 3) problems.push(`frontier trainer "${trainer.id}" needs at least three species`)
    for (const id of trainer.species) {
      if (!SPECIES[id]) problems.push(`frontier trainer "${trainer.id}" species "${id}" is missing`)
    }
  }
  for (const team of RENTAL_TEAMS) {
    if (!team.id || !team.name || !team.desc) problems.push(`rental team "${team.id}" is incomplete`)
    if (team.party.length === 0) problems.push(`rental team "${team.id}" is empty`)
    for (const member of team.party) {
      if (!SPECIES[member.species]) problems.push(`rental team "${team.id}" species "${member.species}" is missing`)
      if (member.heldItem && !HELD_ITEMS[member.heldItem]) {
        problems.push(`rental team "${team.id}" held item "${member.heldItem}" is missing`)
      }
    }
  }
  for (const entry of FRONTIER_SHOP) {
    if (!Number.isInteger(entry.cost) || entry.cost < 1) problems.push(`frontier shop entry "${entry.id}" has a bad BP cost`)
    if (entry.kind === 'item' && !ITEMS[entry.id as ItemId]) problems.push(`frontier shop item "${entry.id}" is missing`)
    if (entry.kind === 'held' && !HELD_ITEMS[entry.id as HeldItemId]) {
      problems.push(`frontier shop held item "${entry.id}" is missing`)
    }
  }

  const journalIds = new Set<string>()
  let previousCaught = 0
  for (const milestone of JOURNAL_MILESTONES) {
    if (!milestone.id || journalIds.has(milestone.id)) problems.push(`journal milestone "${milestone.id}" is missing or duplicated`)
    journalIds.add(milestone.id)
    if (!milestone.title || !milestone.desc) problems.push(`journal milestone "${milestone.id}" needs a title and description`)
    if (!Number.isInteger(milestone.caught) || milestone.caught < 1 || milestone.caught > SPECIES_ORDER.length) {
      problems.push(`journal milestone "${milestone.id}" has a bad caught target`)
    } else if (milestone.caught <= previousCaught) {
      problems.push(`journal milestone "${milestone.id}" is not in ascending order`)
    }
    previousCaught = milestone.caught
    validateReward(problems, `journal milestone "${milestone.id}"`, milestone.reward)
  }
  if (!JOURNAL_MILESTONES.some((milestone) => milestone.caught === SPECIES_ORDER.length)) {
    problems.push('journal has no milestone for a complete species record')
  }

  const requestIds = new Set<string>()
  for (const request of FIELD_REQUESTS) {
    if (!request.id || requestIds.has(request.id)) problems.push(`field request "${request.id}" is missing or duplicated`)
    requestIds.add(request.id)
    if (!request.title || !request.desc || !request.hint) problems.push(`field request "${request.id}" needs title, description and hint`)
    if (typeof request.check !== 'function') problems.push(`field request "${request.id}" has no requirement check`)
    validateReward(problems, `field request "${request.id}"`, request.reward)
  }

  const achievementIds = new Set<string>()
  const achievementCategories = new Set(['TRAINER', 'STORY', 'JOURNAL', 'REQUESTS', 'FRONTIER'])
  for (const achievement of ACHIEVEMENTS) {
    if (!achievement.id || achievementIds.has(achievement.id)) {
      problems.push(`achievement "${achievement.id}" is missing or duplicated`)
    }
    achievementIds.add(achievement.id)
    if (!achievement.title || !achievement.desc) problems.push(`achievement "${achievement.id}" needs a title and description`)
    if (!achievementCategories.has(achievement.category)) {
      problems.push(`achievement "${achievement.id}" has an unknown category "${achievement.category}"`)
    }
    if (typeof achievement.check !== 'function') problems.push(`achievement "${achievement.id}" has no requirement check`)
    validateReward(problems, `achievement "${achievement.id}"`, achievement.reward)
  }

  let previousRank = -1
  for (const rank of CARD_RANKS) {
    if (!rank.name || !rank.color) problems.push(`trainer rank "${rank.name}" needs a name and colour`)
    if (!Number.isInteger(rank.min) || rank.min < 0 || rank.min <= previousRank) {
      problems.push(`trainer rank "${rank.name}" has a bad threshold`)
    }
    previousRank = rank.min
  }
  if (CARD_RANKS[0]?.min !== 0) problems.push('trainer ranks must start at zero')

  problems.push(...validateMaps())
  for (const id of unreachableMaps()) problems.push(`map "${id}" is unreachable from willow`)
  if (MAPS.length === 0) problems.push('no maps are loaded')

  return problems
}

/** Type-only helper used by tests to keep the item ids honest. */
export function isItemId(value: string): value is ItemId {
  return Boolean(ITEMS[value as ItemId])
}
