import { createMonster } from '../monster'
import type { Rng } from '../rng'
import type { HeldItemId, ItemId, Monster, TrainerDef, TypeId } from '../types'
import { SPECIES } from './species'

/**
 * The post-game Battle Frontier. Opponents are generated from data instead of
 * being authored as fixed trainer tables, so a streak can keep scaling without
 * adding hundreds of static teams. Every choice still flows through the game's
 * seeded RNG, which keeps runs reproducible in tests.
 */

export interface FrontierTrainerDef {
  id: string
  name: string
  cls: string
  intro: string
  defeat: string
  species: string[]
}

export interface FrontierBrainDef extends FrontierTrainerDef {
  title: string
  /** The BP bonus paid the first time this brain is beaten. */
  firstClearBp: number
}

export interface RentalTeamDef {
  id: string
  name: string
  desc: string
  party: { species: string; heldItem?: HeldItemId }[]
}

export interface FrontierShopEntry {
  kind: 'item' | 'held'
  id: ItemId | HeldItemId
  cost: number
}

/** Every non-legendary species is eligible for a generated frontier team. */
export const FRONTIER_POOL: string[] = [
  'emberling',
  'aquapup',
  'leafling',
  'cindermaw',
  'tidehowl',
  'titanbud',
  'rattletail',
  'wingpip',
  'sparkmouse',
  'pebblit',
  'vinecrawler',
  'poofume',
  'aquafin',
  'golemite',
  'plumedart',
  'gnawrang',
  'galecrest',
  'voltlynx',
  'thornweaver',
  'miasmaw',
  'riverfang',
  'zaplet',
  'stormwing',
  'cinderkit',
  'pyrelion',
  'cragjaw',
]

export const FRONTIER_TRAINERS: FrontierTrainerDef[] = [
  {
    id: 'wren',
    name: 'Wren',
    cls: 'Ace Trainer',
    intro: 'Wren: The frontier wind favors the quick. Try to keep up!',
    defeat: 'Wren: Faster than the gulls. Well flown!',
    species: ['galecrest', 'stormwing', 'voltlynx', 'plumedart', 'wingpip'],
  },
  {
    id: 'sol',
    name: 'Sol',
    cls: 'Veteran',
    intro: 'Sol: I have climbed this tower more times than I can count. Show me something new.',
    defeat: 'Sol: A new summit. Well fought, challenger.',
    species: ['pyrelion', 'cinderkit', 'cragjaw', 'golemite', 'pebblit'],
  },
  {
    id: 'pia',
    name: 'Pia',
    cls: 'Collector',
    intro: 'Pia: Every beast here has a story. Let me show you mine.',
    defeat: 'Pia: Now that is a story worth retelling. Go on up.',
    species: ['tidehowl', 'riverfang', 'aquafin', 'titanbud', 'thornweaver'],
  },
  {
    id: 'holt',
    name: 'Holt',
    cls: 'Ranger',
    intro: 'Holt: The tower keeps its wilds tamed, but not gentle. Watch the ground.',
    defeat: 'Holt: You read the terrain better than I did. Good climb.',
    species: ['gnawrang', 'miasmaw', 'thornweaver', 'cragjaw', 'poofume'],
  },
  {
    id: 'iris',
    name: 'Iris',
    cls: 'Dancer',
    intro: 'Iris: Battle is a dance. Try to follow my steps!',
    defeat: 'Iris: You never missed a beat. Beautiful.',
    species: ['voltlynx', 'galecrest', 'gnawrang', 'miasmaw', 'sparkmouse'],
  },
  {
    id: 'beck',
    name: 'Beck',
    cls: 'Scholar',
    intro: 'Beck: I have studied every frontier record. Let us test the theory.',
    defeat: 'Beck: The data is clear. You are stronger than the record said.',
    species: ['titanbud', 'pyrelion', 'tidehowl', 'cragjaw', 'stormwing'],
  },
]

export const FRONTIER_BRAINS: FrontierBrainDef[] = [
  {
    id: 'mara',
    name: 'Mara',
    cls: 'Frontier Brain',
    title: 'The Iron Warden',
    intro: 'Mara: The tower tests endurance before strength. Show me both.',
    defeat: 'Mara: You outlasted the mountain itself. The first seal is yours.',
    firstClearBp: 8,
    species: ['cragjaw', 'golemite', 'thornweaver', 'titanbud', 'pebblit', 'aquafin'],
  },
  {
    id: 'ivo',
    name: 'Ivo',
    cls: 'Frontier Brain',
    title: 'The Storm Tactician',
    intro: 'Ivo: Every battle is a puzzle. I have already solved yours.',
    defeat: 'Ivo: A brilliant answer. The second seal is yours.',
    firstClearBp: 10,
    species: ['voltlynx', 'stormwing', 'galecrest', 'sparkmouse', 'plumedart', 'zaplet'],
  },
  {
    id: 'nyx',
    name: 'Nyx',
    cls: 'Frontier Brain',
    title: 'The Frontier Champion',
    intro: 'Nyx: Beyond this door, only the best trainers are remembered. Let us write your name.',
    defeat: 'Nyx: The frontier has a new champion. Wear the title well.',
    firstClearBp: 14,
    species: ['pyrelion', 'cindermaw', 'tidehowl', 'titanbud', 'stormwing', 'cragjaw'],
  },
]

export const RENTAL_TEAMS: RentalTeamDef[] = [
  {
    id: 'tide_flame',
    name: 'Tide & Flame',
    desc: 'Balanced attackers with strong special coverage.',
    party: [
      { species: 'tidehowl', heldItem: 'mystic_water' },
      { species: 'pyrelion', heldItem: 'charcoal' },
      { species: 'titanbud', heldItem: 'miracle_seed' },
    ],
  },
  {
    id: 'storm',
    name: 'Storm Chasers',
    desc: 'Fast electric and flying beasts that strike first.',
    party: [
      { species: 'voltlynx', heldItem: 'magnet' },
      { species: 'galecrest', heldItem: 'sharp_beak' },
      { species: 'stormwing', heldItem: 'magnet' },
    ],
  },
  {
    id: 'bulwark',
    name: 'Iron Bulwark',
    desc: 'Heavy beasts built to outlast a long streak.',
    party: [
      { species: 'cragjaw', heldItem: 'hard_stone' },
      { species: 'golemite', heldItem: 'hard_stone' },
      { species: 'thornweaver', heldItem: 'leftovers' },
    ],
  },
]

const TYPE_HELD: Partial<Record<TypeId, HeldItemId>> = {
  fire: 'charcoal',
  water: 'mystic_water',
  grass: 'miracle_seed',
  electric: 'magnet',
  rock: 'hard_stone',
  flying: 'sharp_beak',
  poison: 'poison_barb',
  bug: 'silver_powder',
  ground: 'soft_sand',
}

/** A boss battle happens on the 7th, 14th, 21st ... win of a streak. */
export function isFrontierBoss(streak: number): boolean {
  return (streak + 1) % 7 === 0
}

/** Endless mode begins after the third brain falls (streak 21). */
export function frontierTier(streak: number): number {
  return Math.max(0, Math.floor(streak / 21))
}

export function frontierIsEndless(streak: number): boolean {
  return frontierTier(streak) > 0
}

export const ENDLESS_TITLES = ['Awakened', 'Ascendant', 'Eternal', 'Mythic'] as const

export interface FrontierRank {
  min: number
  name: string
  color: string
}

/** Streak ranks shown by the receptionist and the trainer card. */
export const FRONTIER_RANKS: FrontierRank[] = [
  { min: 0, name: 'SEEKER', color: '#8a7f76' },
  { min: 7, name: 'CHALLENGER', color: '#b06a3a' },
  { min: 14, name: 'VETERAN', color: '#7f93a8' },
  { min: 21, name: 'ELITE', color: '#4a9ad8' },
  { min: 35, name: 'MASTER', color: '#d8a838' },
  { min: 49, name: 'LEGEND', color: '#d94848' },
  { min: 70, name: 'MYTHIC', color: '#a86ae0' },
]

export function frontierRank(streak: number): FrontierRank {
  let rank = FRONTIER_RANKS[0]
  for (const entry of FRONTIER_RANKS) {
    if (streak >= entry.min) rank = entry
  }
  return rank
}

export function frontierBossTitle(brain: FrontierBrainDef, streak: number): string {
  const tier = frontierTier(streak)
  if (tier <= 0) return brain.title
  return `${brain.title} · ${ENDLESS_TITLES[Math.min(tier - 1, ENDLESS_TITLES.length - 1)]}`
}

/**
 * Endless levels keep climbing instead of capping at the old 50–52 ceiling.
 * The 100 cap is the global beast level cap, so a long streak is a genuine
 * marathon rather than a broken stat spiral.
 */
export function frontierLevel(streak: number, boss = isFrontierBoss(streak)): number {
  const level = boss ? 35 + Math.floor(streak / 2) : 32 + Math.floor(streak / 3)
  return Math.min(100, level)
}

export function frontierRentalLevel(streak: number): number {
  return Math.min(100, 33 + Math.floor(streak / 3) + (isFrontierBoss(streak) ? 2 : 0))
}

export function frontierReward(streak: number, boss = isFrontierBoss(streak)): number {
  if (boss) return 12 + Math.floor(streak / 7) * 4
  return 2 + Math.floor(streak / 3)
}

function roman(tier: number): string {
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
  if (tier <= numerals.length) return numerals[tier - 1]
  return `${tier}`
}

function shuffled<T>(values: T[], rng: Rng): T[] {
  const copy = [...values]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

function distinctPicks(values: string[], count: number, rng: Rng): string[] {
  const unique = [...new Set(values.filter((id) => Boolean(SPECIES[id])))]
  const picks = shuffled(unique, rng).slice(0, count)
  if (picks.length >= count) return picks
  for (const id of shuffled(FRONTIER_POOL, rng)) {
    if (picks.length >= count) break
    if (!picks.includes(id)) picks.push(id)
  }
  return picks
}

function heldItemFor(species: string, rng: Rng, boss: boolean): HeldItemId | undefined {
  if (!boss && rng() >= 0.45) return undefined
  const type = SPECIES[species].types[0]
  const item = TYPE_HELD[type]
  if (item) return item
  return rng() < 0.5 ? 'leftovers' : 'sitrus_berry'
}

function buildParty(
  speciesList: string[],
  size: number,
  level: number,
  rng: Rng,
  boss: boolean,
): TrainerDef['party'] {
  const picks = distinctPicks(speciesList, size, rng)
  return picks.map((species, index) => {
    const aceBonus = index === picks.length - 1 ? (boss ? 2 : 1) : 0
    return {
      species,
      level: Math.min(100, level + aceBonus),
      heldItem: heldItemFor(species, rng, boss),
    }
  })
}

/** Build the next opponent for the current streak. */
export function frontierOpponent(streak: number, rng: Rng): TrainerDef {
  const boss = isFrontierBoss(streak)
  if (boss) {
    const brain = FRONTIER_BRAINS[Math.floor(streak / 7) % FRONTIER_BRAINS.length]
    const tier = frontierTier(streak)
    const level = frontierLevel(streak, true)
    const size = Math.min(6, 4 + Math.floor(streak / 14))
    return {
      id: `frontier_${brain.id}${tier > 0 ? `_${tier}` : ''}`,
      name: tier > 0 ? `${brain.name} ${roman(tier + 1)}` : brain.name,
      cls: tier > 0 ? 'Endless Brain' : brain.cls,
      money: 0,
      intro:
        tier > 0
          ? `${brain.name}: The tower remembers every climb. This one is ${ENDLESS_TITLES[Math.min(tier - 1, ENDLESS_TITLES.length - 1)]}.`
          : brain.intro,
      defeat:
        tier > 0
          ? `${brain.name}: The storm climbs higher still. I will be waiting at the next landing.`
          : brain.defeat,
      party: buildParty(brain.species, size, level, rng, true),
    }
  }

  const trainer = FRONTIER_TRAINERS[Math.floor(rng() * FRONTIER_TRAINERS.length)]
  const level = frontierLevel(streak, false)
  const size = Math.min(5, 3 + Math.floor(streak / 8))
  return {
    id: `frontier_${trainer.id}`,
    name: trainer.name,
    cls: trainer.cls,
    money: 0,
    intro: trainer.intro,
    defeat: trainer.defeat,
    party: buildParty(trainer.species, size, level, rng, false),
  }
}

export function createRentalTeam(id: string, level: number): Monster[] {
  const team = RENTAL_TEAMS.find((entry) => entry.id === id) ?? RENTAL_TEAMS[0]
  return team.party.map((member, index) => {
    const mon = createMonster(member.species, Math.min(100, level + (index === team.party.length - 1 ? 1 : 0)))
    mon.heldItem = member.heldItem
    return mon
  })
}

export const FRONTIER_SHOP: FrontierShopEntry[] = [
  { kind: 'item', id: 'potion', cost: 2 },
  { kind: 'item', id: 'superpotion', cost: 4 },
  { kind: 'item', id: 'hyperpotion', cost: 8 },
  { kind: 'item', id: 'fullheal', cost: 3 },
  { kind: 'item', id: 'ultraball', cost: 6 },
  { kind: 'item', id: 'crimsonball', cost: 10 },
  { kind: 'item', id: 'apexball', cost: 32 },
  { kind: 'held', id: 'charcoal', cost: 8 },
  { kind: 'held', id: 'mystic_water', cost: 8 },
  { kind: 'held', id: 'miracle_seed', cost: 8 },
  { kind: 'held', id: 'magnet', cost: 8 },
  { kind: 'held', id: 'hard_stone', cost: 8 },
  { kind: 'held', id: 'sharp_beak', cost: 8 },
  { kind: 'held', id: 'poison_barb', cost: 8 },
  { kind: 'held', id: 'silver_powder', cost: 8 },
  { kind: 'held', id: 'soft_sand', cost: 8 },
  { kind: 'held', id: 'leftovers', cost: 20 },
  { kind: 'held', id: 'sitrus_berry', cost: 6 },
]

/** The next brain the player will meet, used for the receptionist preview. */
export function nextFrontierBrain(streak: number): FrontierBrainDef {
  return FRONTIER_BRAINS[Math.floor(streak / 7) % FRONTIER_BRAINS.length]
}
