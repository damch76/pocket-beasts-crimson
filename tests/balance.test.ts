import { describe, expect, it } from 'vitest'
import { balanceTable, matchupTable, wildXpPacing } from '../src/game/balance'
import { SPECIES } from '../src/game/data/species'

describe('balance baseline', () => {
  it('gives every species a damaging move and a sane neutral time-to-KO', () => {
    const rows = balanceTable(10)
    console.table(rows)
    expect(rows).toHaveLength(Object.keys(SPECIES).length)
    for (const row of rows) {
      expect(row.damage, `${row.species} does no damage`).toBeGreaterThan(0)
      expect(row.hitsToKO, `${row.species} takes too long to KO`).toBeLessThanOrEqual(5)
      expect(row.hitsToKO, `${row.species} one-shots a neutral target`).toBeGreaterThanOrEqual(2)
      expect(row.xpToNext).toBeGreaterThan(0)
    }
  })

  it('keeps every same-level matchup winnable at gym level', () => {
    const rows = matchupTable(13)
    console.table(rows)
    for (const row of rows) {
      expect(row.immuneTargets, `${row.species} cannot damage ${row.immuneTargets.join(', ')}`).toEqual([])
      expect(row.hitsToKO, `${row.species} needs too long against ${row.target}`).toBeLessThanOrEqual(12)
    }
  })

  it('levels at most once per eight wild wins on Route 1', () => {
    const rows = wildXpPacing()
    console.table(rows)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      expect(row.fightsToNext, `level ${row.level} needs too many wild wins`).toBeLessThanOrEqual(8)
    }
  })

  it('keeps Route 2, Route 3 and the Crimson Trail pacing under eight wins per level', () => {
    const route2 = wildXpPacing('route2', 12, 18)
    const route3 = wildXpPacing('route3', 18, 24)
    const route4 = wildXpPacing('route4', 24, 30)
    expect(route2.length).toBeGreaterThan(0)
    expect(route3.length).toBeGreaterThan(0)
    expect(route4.length).toBeGreaterThan(0)
    for (const row of [...route2, ...route3, ...route4]) {
      expect(row.fightsToNext, `level ${row.level} needs too many wild wins`).toBeLessThanOrEqual(8)
    }
  })
})
