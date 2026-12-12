import { describe, expect, it } from 'vitest'
import { SPECIES } from '../src/game/data/species'
import { calcStats, createMonster, grantXp, healMonster, movesFor, statusLabel, xpForLevel } from '../src/game/monster'

describe('monster progression', () => {
  it('creates stats from the species base', () => {
    const mon = createMonster('emberling', 5)
    const stats = calcStats(SPECIES.emberling, 5)
    expect(mon.maxHp).toBe(stats.maxHp)
    expect(mon.atk).toBe(stats.atk)
    expect(mon.def).toBe(stats.def)
    expect(mon.spAtk).toBe(stats.spAtk)
    expect(mon.spDef).toBe(stats.spDef)
    expect(mon.spd).toBe(stats.spd)
    expect(mon.hp).toBe(mon.maxHp)
  })

  it('never knows more than four moves', () => {
    for (const id of Object.keys(SPECIES)) {
      expect(movesFor(id, 50).length).toBeLessThanOrEqual(4)
    }
  })

  it('levels up and evolves at the species threshold', () => {
    const mon = createMonster('emberling', 12)
    mon.xp = xpForLevel(12)
    const result = grantXp(mon, xpForLevel(13) - mon.xp)
    expect(mon.level).toBe(13)
    expect(mon.species).toBe('cindermaw')
    expect(result.evolvedInto).toBe('cindermaw')
    expect(result.messages.some((message) => message.includes('evolving'))).toBe(true)
  })

  it('replaces the oldest move when a full set learns a new one', () => {
    const mon = createMonster('rattletail', 13)
    expect(mon.moves.map((move) => move.id)).toContain('tackle')
    const result = grantXp(mon, xpForLevel(14) - mon.xp)
    expect(mon.moves).toHaveLength(4)
    expect(mon.moves.map((move) => move.id)).toContain('bite')
    expect(mon.moves.map((move) => move.id)).not.toContain('tackle')
    expect(result.messages.some((message) => message.includes('forgot'))).toBe(true)
  })

  it('keeps coverage moves through evolution', () => {
    const mon = createMonster('emberling', 12)
    expect(mon.moves.map((move) => move.id)).toContain('mud_slap')
    mon.xp = xpForLevel(12)
    grantXp(mon, xpForLevel(13) - mon.xp)
    expect(mon.species).toBe('cindermaw')
    expect(mon.moves.map((move) => move.id)).toContain('mud_slap')
  })

  it('stops at level 100', () => {
    const mon = createMonster('rattletail', 100)
    grantXp(mon, 999999)
    expect(mon.level).toBe(100)
  })

  it('labels every status and clears them on healing', () => {
    expect(statusLabel('psn')).toBe('PSN')
    expect(statusLabel('tox')).toBe('TOX')
    expect(statusLabel('brn')).toBe('BRN')
    expect(statusLabel('frz')).toBe('FRZ')
    const mon = createMonster('emberling', 8)
    mon.status = 'brn'
    mon.statusTurns = 2
    mon.moves[0].pp = 0
    healMonster(mon)
    expect(mon.status).toBeNull()
    expect(mon.statusTurns).toBe(0)
    expect(mon.moves[0].pp).toBe(mon.moves[0].maxPp)
  })
})
