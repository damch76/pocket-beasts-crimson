import { MAPS } from './data/maps'
import { SPECIES } from './data/species'
import { mulberry32, type Rng } from './rng'
import type { ItemId, VariantId } from './types'

/**
 * A daily, deterministic layer over the world.
 *
 * Everything here is derived from the UTC date, so every player sees the same
 * rare beast, variant and gift on a given day without a server. The player's
 * save only records which day they claimed and which variants they caught.
 */

export const VARIANTS: VariantId[] = ['crimson', 'aurora', 'shadow']

export const VARIANT_NAMES: Record<VariantId, string> = {
  crimson: 'Crimson',
  aurora: 'Aurora',
  shadow: 'Shadow',
}

export const VARIANT_COLORS: Record<VariantId, { body: [number, number, number]; accent: [number, number, number] }> = {
  crimson: { body: [206, 42, 58], accent: [246, 196, 92] },
  aurora: { body: [82, 196, 212], accent: [232, 158, 226] },
  shadow: { body: [78, 64, 104], accent: [168, 132, 224] },
}

export interface DailyRare {
  day: string
  species: string
  mapId: string
  mapName: string
  level: number
  variant: VariantId
}

export interface DailyGift {
  item: ItemId
  count: number
  money: number
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const GIFT_ITEMS: ItemId[] = ['potion', 'superpotion', 'greatball', 'ultraball', 'fullheal', 'crimsonball']

/** FNV-1a, kept tiny and shared by the daily tables. */
export function hashString(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** UTC calendar day, the shared seed for every player. */
export function dayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

export function isValidDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY_RE.test(value)) return false
  const time = Date.parse(`${value}T00:00:00.000Z`)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

/** The day before the given one, used for streak continuity. */
export function previousDay(day: string): string {
  if (!isValidDayKey(day)) return ''
  const time = Date.parse(`${day}T00:00:00.000Z`)
  return new Date(time - 86_400_000).toISOString().slice(0, 10)
}

/** A new streak starts at 1; a consecutive day extends the old one. */
export function nextDailyStreak(lastDay: string, streak: number, day: string): number {
  if (!isValidDayKey(day)) return Math.max(0, Math.trunc(streak))
  if (lastDay === day) return Math.max(1, Math.trunc(streak))
  if (lastDay && previousDay(day) === lastDay) return Math.max(1, Math.trunc(streak)) + 1
  return 1
}

function encounterMaps(): typeof MAPS {
  return MAPS.filter((map) => (map.encounters?.table.length ?? 0) > 0)
}

function rollRare(day: string): DailyRare {
  const safeDay = isValidDayKey(day) ? day : dayKey()
  const maps = encounterMaps()
  if (maps.length === 0) {
    return { day: safeDay, species: 'rattletail', mapId: 'route1', mapName: 'Route 1', level: 6, variant: 'crimson' }
  }
  const rng = mulberry32(hashString(`rare:${safeDay}`))
  const map = maps[Math.floor(rng() * maps.length)]
  const table = map.encounters?.table ?? []
  const entry = table[Math.floor(rng() * table.length)]
  const variant = VARIANTS[Math.floor(rng() * VARIANTS.length)]
  // A sighting sits a little above the local wild levels so it feels special
  // without being unusable on an early route.
  const localMax = Math.max(...table.map((row) => row.max))
  const level = Math.min(60, localMax + 1 + Math.floor(rng() * 2))
  return {
    day: safeDay,
    species: entry?.species && SPECIES[entry.species] ? entry.species : 'rattletail',
    mapId: map.id,
    mapName: map.name,
    level,
    variant,
  }
}

/** Today's rare sighting: one species, one map, one palette. */
export function dailyRare(day = dayKey()): DailyRare {
  return rollRare(day)
}

/** Today's free gift from the Willow Town daily scout. */
export function dailyGift(day = dayKey()): DailyGift {
  const safeDay = isValidDayKey(day) ? day : dayKey()
  const rng = mulberry32(hashString(`gift:${safeDay}`))
  const item = GIFT_ITEMS[Math.floor(rng() * GIFT_ITEMS.length)]
  const count = 1 + Math.floor(rng() * 3)
  const money = 50 + Math.floor(rng() * 8) * 25
  return { item, count, money }
}

export function variantKey(species: string, variant: VariantId): string {
  return `${species}:${variant}`
}

export function parseVariantKey(key: string): { species: string; variant: VariantId } | null {
  const [species, variant] = key.split(':')
  if (!species || !SPECIES[species] || !VARIANTS.includes(variant as VariantId)) return null
  return { species, variant: variant as VariantId }
}

export function normaliseVariantKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  for (const entry of value) {
    if (typeof entry !== 'string') continue
    const parsed = parseVariantKey(entry)
    if (parsed) seen.add(variantKey(parsed.species, parsed.variant))
  }
  return [...seen]
}

export function variantLabel(species: string, variant: VariantId): string {
  return `${VARIANT_NAMES[variant]} ${SPECIES[species]?.name ?? species}`
}

/** Exposed for tests and tooling that wants a stable seeded stream. */
export function dailyRng(day: string, salt = 'rare'): Rng {
  return mulberry32(hashString(`${salt}:${day}`))
}
