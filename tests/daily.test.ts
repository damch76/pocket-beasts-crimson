import { describe, expect, it } from 'vitest'
import {
  VARIANTS,
  VARIANT_NAMES,
  dailyGift,
  dailyRare,
  dailyRng,
  dayKey,
  hashString,
  isValidDayKey,
  nextDailyStreak,
  normaliseVariantKeys,
  parseVariantKey,
  previousDay,
  variantKey,
  variantLabel,
} from '../src/game/daily'
import { MAP_BY_ID } from '../src/game/data/maps'
import { SPECIES } from '../src/game/data/species'

describe('daily world', () => {
  it('uses a validated UTC day key', () => {
    expect(dayKey(new Date('2026-12-11T23:59:59.000Z'))).toBe('2026-12-11')
    expect(isValidDayKey('2026-12-11')).toBe(true)
    expect(isValidDayKey('2026-02-30')).toBe(false)
    expect(isValidDayKey('11/12/2026')).toBe(false)
    expect(previousDay('2026-01-01')).toBe('2025-12-31')
    expect(previousDay('not-a-day')).toBe('')
  })

  it('extends a streak only on consecutive days', () => {
    expect(nextDailyStreak('', 0, '2026-12-11')).toBe(1)
    expect(nextDailyStreak('2026-12-10', 2, '2026-12-11')).toBe(3)
    expect(nextDailyStreak('2026-12-09', 4, '2026-12-11')).toBe(1)
    expect(nextDailyStreak('2026-12-11', 3, '2026-12-11')).toBe(3)
  })

  it('keeps the rare sighting deterministic for a day', () => {
    const first = dailyRare('2026-12-11')
    const second = dailyRare('2026-12-11')
    expect(first).toEqual(second)
    expect(SPECIES[first.species]).toBeDefined()
    expect(VARIANTS).toContain(first.variant)
    const map = MAP_BY_ID[first.mapId]
    expect(map?.encounters?.table.some((entry) => entry.species === first.species)).toBe(true)
    expect(first.level).toBeGreaterThan(0)
  })

  it('rolls a different sighting on a different day', () => {
    const days = ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15']
    const sightings = days.map((day) => dailyRare(day))
    expect(new Set(sightings.map((sighting) => `${sighting.mapId}:${sighting.species}:${sighting.variant}`)).size).toBeGreaterThan(1)
    expect(dailyRng('2026-12-11')()).toBe(dailyRng('2026-12-11')())
  })

  it('keeps the daily gift deterministic and useful', () => {
    const gift = dailyGift('2026-12-11')
    expect(dailyGift('2026-12-11')).toEqual(gift)
    expect(gift.count).toBeGreaterThan(0)
    expect(gift.money).toBeGreaterThan(0)
  })

  it('parses and normalises variant keys', () => {
    expect(variantKey('emberling', 'crimson')).toBe('emberling:crimson')
    expect(parseVariantKey('emberling:crimson')).toEqual({ species: 'emberling', variant: 'crimson' })
    expect(parseVariantKey('emberling:neon')).toBeNull()
    expect(parseVariantKey('missingmon:crimson')).toBeNull()
    expect(normaliseVariantKeys(['emberling:crimson', 'emberling:crimson', 'bad', 'aurelion:shadow'])).toEqual([
      'emberling:crimson',
      'aurelion:shadow',
    ])
    expect(variantLabel('emberling', 'aurora')).toBe(`${VARIANT_NAMES.aurora} Emberling`)
  })

  it('hashes strings consistently', () => {
    expect(hashString('pocket-beasts')).toBe(hashString('pocket-beasts'))
    expect(hashString('a')).not.toBe(hashString('b'))
  })
})
