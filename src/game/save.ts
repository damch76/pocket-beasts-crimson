import { SAVE_BACKUP_KEY, SAVE_KEY, SAVE_VERSION } from './constants'
import { VARIANTS, isValidDayKey, normaliseVariantKeys } from './daily'
import { ACHIEVEMENT_IDS } from './data/achievements'
import { HELD_ITEMS, HELD_ITEM_IDS } from './data/heldItems'
import { ITEMS, START_BAG } from './data/items'
import { JOURNAL_MILESTONES } from './data/journal'
import { MOVES } from './data/moves'
import { FIELD_REQUESTS } from './data/requests'
import { SPECIES } from './data/species'
import { calcStats } from './monster'
import type {
  Dir,
  GameState,
  HeldItemId,
  ItemId,
  Monster,
  MoveSlot,
  PlayerState,
  StatusId,
  VariantId,
} from './types'

const DIRS: Dir[] = ['up', 'down', 'left', 'right']
const ITEM_IDS = Object.keys(ITEMS) as ItemId[]
const HELD_IDS = HELD_ITEM_IDS
const STATUSES: StatusId[] = ['psn', 'tox', 'par', 'slp', 'brn', 'frz', null]
const JOURNAL_IDS = new Set(JOURNAL_MILESTONES.map((entry) => entry.id))
const REQUEST_IDS = new Set(FIELD_REQUESTS.map((entry) => entry.id))

export function newGameState(name = 'Rin'): GameState {
  const player: PlayerState = {
    name,
    map: 'willow',
    x: 10,
    y: 8,
    dir: 'down',
    money: 600,
    badges: 0,
    party: [],
    box: [],
    bag: { ...START_BAG },
    heldItems: {},
    seen: [],
    caught: [],
    journalClaimed: [],
    requestsDone: [],
    achievements: [],
    flags: {},
    playtime: 0,
    bp: 0,
    frontierStreak: 0,
    frontierBest: 0,
    dailyClaimed: '',
    dailyStreak: 0,
    variantsCaught: [],
  }
  return { version: SAVE_VERSION, player }
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function number(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function integer(value: unknown, fallback: number): number {
  return Math.trunc(number(value, fallback))
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value))
}

function normaliseMoveSlot(value: unknown): MoveSlot | null {
  if (!isRecord(value) || typeof value.id !== 'string') return null
  const def = MOVES[value.id]
  if (!def) return null
  const maxPp = Math.max(1, integer(value.maxPp, def.pp))
  const pp = clamp(integer(value.pp, maxPp), 0, maxPp)
  return { id: value.id, pp, maxPp }
}

function normaliseMonster(value: unknown): Monster | null {
  if (!isRecord(value) || typeof value.species !== 'string') return null
  const species = SPECIES[value.species]
  if (!species) return null
  const level = clamp(integer(value.level, 1), 1, 100)
  const calc = calcStats(species, level)
  const maxHp = Math.max(1, integer(value.maxHp, calc.maxHp))
  const hp = clamp(integer(value.hp, maxHp), 0, maxHp)
  if (!Array.isArray(value.moves)) return null
  const moves = value.moves.map(normaliseMoveSlot)
  if (moves.length === 0 || moves.some((m) => m === null)) return null
  const status = STATUSES.includes(value.status as StatusId) ? (value.status as StatusId) : null
  const nickname = typeof value.nickname === 'string' && value.nickname.trim() ? value.nickname.trim().slice(0, 12) : undefined
  const heldItem =
    typeof value.heldItem === 'string' && HELD_ITEMS[value.heldItem as HeldItemId]
      ? (value.heldItem as HeldItemId)
      : undefined
  const variant =
    typeof value.variant === 'string' && VARIANTS.includes(value.variant as VariantId)
      ? (value.variant as VariantId)
      : undefined
  return {
    species: value.species,
    nickname,
    variant,
    level,
    xp: Math.max(0, integer(value.xp, level * level * level)),
    hp,
    maxHp,
    atk: Math.max(1, integer(value.atk, calc.atk)),
    def: Math.max(1, integer(value.def, calc.def)),
    spAtk: Math.max(1, integer(value.spAtk, calc.spAtk)),
    spDef: Math.max(1, integer(value.spDef, calc.spDef)),
    spd: Math.max(1, integer(value.spd, calc.spd)),
    moves: moves as MoveSlot[],
    status,
    statusTurns: Math.max(0, integer(value.statusTurns, 0)),
    heldItem,
  }
}

function normaliseBag(value: unknown): Partial<Record<ItemId, number>> {
  const bag: Partial<Record<ItemId, number>> = {}
  if (!isRecord(value)) return bag
  for (const id of ITEM_IDS) {
    const count = integer(value[id], 0)
    if (count > 0) bag[id] = count
  }
  return bag
}

function normaliseHeldItems(value: unknown): Partial<Record<HeldItemId, number>> {
  const items: Partial<Record<HeldItemId, number>> = {}
  if (!isRecord(value)) return items
  for (const id of HELD_IDS) {
    const count = integer(value[id], 0)
    if (count > 0) items[id] = count
  }
  return items
}

function normaliseSpeciesList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(value.filter((id): id is string => typeof id === 'string' && Boolean(SPECIES[id]))))
}

function normaliseKnownIds(value: unknown, known: Set<string>): string[] {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(value.filter((id): id is string => typeof id === 'string' && known.has(id))))
}

function normaliseFlags(value: unknown): Record<string, boolean> {
  const flags: Record<string, boolean> = {}
  if (!isRecord(value)) return flags
  for (const [key, flag] of Object.entries(value)) {
    if (typeof flag === 'boolean') flags[key] = flag
  }
  return flags
}

/** Turn stored JSON (any version we have shipped) into a validated GameState. */
export function migrateSave(value: unknown): GameState | null {
  if (!isRecord(value)) return null
  if (typeof value.version !== 'number' || !Number.isInteger(value.version)) return null
  const version = value.version
  if (version < 1 || version > SAVE_VERSION) return null
  const rawPlayer = value.player
  if (!isRecord(rawPlayer)) return null

  // v1 and v2 share the old player shape. v3 adds the special-stat split,
  // held items, the box and the seen/caught records; v4 adds Battle Frontier
  // Battle Points and streak records; v5 adds journal and field-request
  // rewards; v6 adds Trainer Card achievements. Defaults fill the gaps for
  // old saves.
  const party: Monster[] = []
  if (!Array.isArray(rawPlayer.party)) return null
  for (const entry of rawPlayer.party) {
    const mon = normaliseMonster(entry)
    if (!mon) return null
    party.push(mon)
  }

  const box: Monster[] = []
  if (Array.isArray(rawPlayer.box)) {
    for (const entry of rawPlayer.box) {
      const mon = normaliseMonster(entry)
      if (mon) box.push(mon)
    }
  }

  const dir = DIRS.includes(rawPlayer.dir as Dir) ? (rawPlayer.dir as Dir) : 'down'
  const starter = typeof rawPlayer.starter === 'string' && SPECIES[rawPlayer.starter] ? rawPlayer.starter : undefined
  const player: PlayerState = {
    name: typeof rawPlayer.name === 'string' && rawPlayer.name.trim() ? rawPlayer.name.trim().slice(0, 12) : 'Rin',
    map: typeof rawPlayer.map === 'string' && rawPlayer.map ? rawPlayer.map : 'willow',
    x: Math.max(0, integer(rawPlayer.x, 10)),
    y: Math.max(0, integer(rawPlayer.y, 8)),
    dir,
    money: Math.max(0, integer(rawPlayer.money, 0)),
    badges: clamp(integer(rawPlayer.badges, 0), 0, 8),
    party,
    box,
    bag: normaliseBag(rawPlayer.bag),
    heldItems: normaliseHeldItems(rawPlayer.heldItems),
    seen: normaliseSpeciesList(rawPlayer.seen),
    caught: normaliseSpeciesList(rawPlayer.caught),
    journalClaimed: normaliseKnownIds(rawPlayer.journalClaimed, JOURNAL_IDS),
    requestsDone: normaliseKnownIds(rawPlayer.requestsDone, REQUEST_IDS),
    achievements: normaliseKnownIds(rawPlayer.achievements, ACHIEVEMENT_IDS),
    flags: normaliseFlags(rawPlayer.flags),
    starter,
    playtime: Math.max(0, number(rawPlayer.playtime, 0)),
    bp: Math.max(0, integer(rawPlayer.bp, 0)),
    frontierStreak: Math.max(0, integer(rawPlayer.frontierStreak, 0)),
    frontierBest: Math.max(0, integer(rawPlayer.frontierBest, 0)),
    dailyClaimed: isValidDayKey(rawPlayer.dailyClaimed) ? rawPlayer.dailyClaimed : '',
    dailyStreak: Math.max(0, integer(rawPlayer.dailyStreak, 0)),
    variantsCaught: normaliseVariantKeys(rawPlayer.variantsCaught),
  }
  player.frontierBest = Math.max(player.frontierBest, player.frontierStreak)
  return { version: SAVE_VERSION, player }
}

export function parseSave(raw: string): GameState | null {
  try {
    return migrateSave(JSON.parse(raw))
  } catch {
    return null
  }
}

let lastNotice: string | null = null

/** A message about the last load, e.g. a recovered backup. Clears on read. */
export function takeSaveNotice(): string | null {
  const notice = lastNotice
  lastNotice = null
  return notice
}

export function saveGame(state: GameState) {
  const store = storage()
  if (!store) return false
  try {
    const json = JSON.stringify({ ...state, version: SAVE_VERSION })
    const previous = store.getItem(SAVE_KEY)
    if (previous) store.setItem(SAVE_BACKUP_KEY, previous)
    store.setItem(SAVE_KEY, json)
    return true
  } catch {
    return false
  }
}

export function loadGame(): GameState | null {
  const store = storage()
  if (!store) return null
  let primary: string | null = null
  let backup: string | null = null
  try {
    primary = store.getItem(SAVE_KEY)
    backup = store.getItem(SAVE_BACKUP_KEY)
  } catch {
    return null
  }

  if (primary) {
    const parsed = parseSave(primary)
    if (parsed) return parsed
  }
  if (backup) {
    const parsed = parseSave(backup)
    if (parsed) {
      try {
        store.setItem(SAVE_KEY, backup)
      } catch {
        /* the backup still loads this session */
      }
      lastNotice = 'Your save was damaged, so the backup was restored.'
      return parsed
    }
  }
  return null
}

export function hasSave(): boolean {
  const store = storage()
  if (!store) return false
  try {
    return store.getItem(SAVE_KEY) !== null || store.getItem(SAVE_BACKUP_KEY) !== null
  } catch {
    return false
  }
}

export function deleteSave() {
  const store = storage()
  if (!store) return
  try {
    store.removeItem(SAVE_KEY)
    store.removeItem(SAVE_BACKUP_KEY)
  } catch {
    /* ignore */
  }
}
