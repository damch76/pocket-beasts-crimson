import { describe, expect, it } from 'vitest'
import { TRACKS } from '../src/game/audio'
import { ACHIEVEMENTS, CARD_RANKS } from '../src/game/data/achievements'
import {
  FRONTIER_BRAINS,
  FRONTIER_SHOP,
  RENTAL_TEAMS,
  createRentalTeam,
  frontierIsEndless,
  frontierLevel,
  frontierOpponent,
  frontierRank,
  frontierReward,
  isFrontierBoss,
} from '../src/game/data/frontier'
import { HELD_ITEMS } from '../src/game/data/heldItems'
import { ITEMS } from '../src/game/data/items'
import { JOURNAL_MILESTONES, SPECIES_ORDER } from '../src/game/data/journal'
import { MAPS } from '../src/game/data/maps'
import { MOVES } from '../src/game/data/moves'
import { FIELD_REQUESTS } from '../src/game/data/requests'
import { SPECIES } from '../src/game/data/species'
import { TRAITS } from '../src/game/data/traits'
import { shopStockFor } from '../src/game/data/shopStock'
import { TRAINERS, finalRival } from '../src/game/data/trainers'
import { validateContent } from '../src/game/data/validate'
import { mulberry32 } from '../src/game/rng'

describe('content validation', () => {
  it('has no missing ids, moves, warps or encounter species', () => {
    expect(validateContent()).toEqual([])
  })

  it('ships the expected baseline amount of content', () => {
    expect(Object.keys(SPECIES).length).toBeGreaterThanOrEqual(28)
    expect(Object.keys(MOVES).length).toBeGreaterThanOrEqual(92)
    expect(Object.keys(ITEMS).length).toBeGreaterThanOrEqual(10)
    expect(Object.keys(HELD_ITEMS).length).toBeGreaterThanOrEqual(11)
    expect(Object.keys(TRAITS).length).toBeGreaterThanOrEqual(9)
    expect(Object.keys(TRAINERS).length).toBeGreaterThanOrEqual(16)
    expect(MAPS.length).toBeGreaterThanOrEqual(27)
  })

  it('includes the Phase 2 region and its trainers', () => {
    const ids = MAPS.map((map) => map.id)
    expect(ids).toEqual(expect.arrayContaining(['route2', 'tidehollow', 'gym2', 'tutor', 'route3']))
    expect(MAPS.find((map) => map.id === 'route2')?.encounters?.table.length).toBeGreaterThan(0)
    expect(MAPS.find((map) => map.id === 'route3')?.encounters?.table.length).toBeGreaterThan(0)
    expect(TRAINERS.leader_lumen?.party.length).toBeGreaterThanOrEqual(3)
    expect(SPECIES.rattletail.evolvesTo).toBe('gnawrang')
    expect(SPECIES.zaplet.evolvesTo).toBe('stormwing')
  })

  it('tiers shop stock by town interior', () => {
    const [willow, willowHeld] = shopStockFor('shop')
    const [ember, emberHeld] = shopStockFor('shop2')
    const [tide, tideHeld] = shopStockFor('shop3')
    const [summit, summitHeld] = shopStockFor('shop4')
    expect(willow).not.toContain('ultraball')
    expect(ember).toContain('greatball')
    expect(ember).not.toContain('ultraball')
    expect(tide).toContain('ultraball')
    expect(summit).toContain('crimsonball')
    expect(willowHeld.length).toBeLessThan(emberHeld.length)
    expect(emberHeld.length).toBeLessThan(tideHeld.length)
    expect(summitHeld.length).toBeGreaterThanOrEqual(tideHeld.length)
    expect(shopStockFor('willow')).toEqual([willow, willowHeld])
  })

  it('includes the Crimson Summit finale and its cast', () => {
    const ids = MAPS.map((map) => map.id)
    expect(ids).toEqual(expect.arrayContaining(['route4', 'summit', 'center4', 'shop4', 'gym3', 'lodge', 'shrine']))
    expect(MAPS.find((map) => map.id === 'route4')?.encounters?.table.length).toBeGreaterThan(0)
    expect(MAPS.find((map) => map.id === 'shrine')?.beasts?.[0].species).toBe('pyravane')
    expect(TRAINERS.leader_vesta?.party.length).toBeGreaterThanOrEqual(3)
    expect(TRAINERS.leader_vesta_rematch?.party.length).toBeGreaterThanOrEqual(3)
    expect(SPECIES.pyravane.types).toEqual(['fire', 'flying'])
    expect(SPECIES.cinderkit.evolvesTo).toBe('pyrelion')
    expect(MOVES.crimson_gale.status).toBe('brn')
  })

  it('gives the final rival an evolved counter-starter', () => {
    expect(finalRival('emberling').party[0].species).toBe('tidehowl')
    expect(finalRival('aquapup').party[0].species).toBe('titanbud')
    expect(finalRival('leafling').party[0].species).toBe('cindermaw')
    expect(finalRival('emberling').party.length).toBeGreaterThanOrEqual(3)
  })

  it('has a music track for every map and the Frontier Brain theme', () => {
    const missing = MAPS.filter((map) => !TRACKS[map.music]).map((map) => `${map.id}:${map.music}`)
    expect(missing).toEqual([])
    expect(TRACKS.frontier_boss).toBeDefined()
  })

  it('ships the post-game Battle Frontier', () => {
    const ids = MAPS.map((map) => map.id)
    expect(ids).toEqual(expect.arrayContaining(['frontier', 'tower']))
    const ferry = MAPS.find((map) => map.id === 'tidehollow')?.warps?.find((warp) => warp.to === 'frontier')
    expect(ferry?.flag).toBe('legendary_done')
    expect(MAPS.find((map) => map.id === 'frontier')?.music).toBe('harbor')
    expect(FRONTIER_BRAINS).toHaveLength(3)
    expect(RENTAL_TEAMS.length).toBeGreaterThanOrEqual(3)
    expect(FRONTIER_SHOP.some((entry) => entry.kind === 'item' && entry.id === 'apexball')).toBe(true)
    expect(ITEMS.apexball.bonus ?? 0).toBeGreaterThan(ITEMS.crimsonball.bonus ?? 0)
  })

  it('generates deterministic frontier opponents with scaling teams', () => {
    const first = frontierOpponent(0, mulberry32(7))
    const second = frontierOpponent(0, mulberry32(7))
    expect(first).toEqual(second)
    expect(first.party.length).toBe(3)
    expect(first.money).toBe(0)
    expect(first.party.every((member) => SPECIES[member.species] && member.level >= 32)).toBe(true)

    expect(isFrontierBoss(6)).toBe(true)
    expect(isFrontierBoss(5)).toBe(false)
    const boss = frontierOpponent(6, mulberry32(11))
    expect(boss.cls).toBe('Frontier Brain')
    expect(boss.party.length).toBeGreaterThanOrEqual(4)
    expect(boss.party.every((member) => member.level >= 38)).toBe(true)
    expect(frontierReward(6, true)).toBeGreaterThan(frontierReward(5, false))
  })

  it('builds full rental teams at the requested level', () => {
    for (const team of RENTAL_TEAMS) {
      const monsters = createRentalTeam(team.id, 35)
      expect(monsters).toHaveLength(team.party.length)
      for (const mon of monsters) {
        expect(mon.hp).toBe(mon.maxHp)
        expect(mon.level).toBeGreaterThanOrEqual(35)
        expect(mon.moves.length).toBeGreaterThan(0)
      }
    }
  })

  it('ships the beast journal and field requests', () => {
    expect(JOURNAL_MILESTONES.length).toBeGreaterThanOrEqual(4)
    expect(JOURNAL_MILESTONES[JOURNAL_MILESTONES.length - 1].caught).toBe(SPECIES_ORDER.length)
    expect(FIELD_REQUESTS.length).toBeGreaterThanOrEqual(8)
    const boards = MAPS.flatMap((map) => (map.triggers ?? []).map((trigger) => ({ map, trigger }))).filter(
      (entry) => entry.trigger.script === 'request_board',
    )
    expect(boards.some((entry) => entry.map.id === 'willow')).toBe(true)
    expect(boards.some((entry) => entry.map.id === 'tidehollow')).toBe(true)
  })

  it('ships a trainer card with medals and ranks', () => {
    expect(ACHIEVEMENTS).toHaveLength(24)
    expect(new Set(ACHIEVEMENTS.map((entry) => entry.id)).size).toBe(24)
    expect(ACHIEVEMENTS.some((entry) => entry.category === 'FRONTIER')).toBe(true)
    expect(ACHIEVEMENTS.some((entry) => entry.id === 'storm_crowned')).toBe(true)
    expect(ACHIEVEMENTS.some((entry) => entry.id === 'variant_hunter')).toBe(true)
    expect(CARD_RANKS[0].min).toBe(0)
    expect(CARD_RANKS[CARD_RANKS.length - 1].name).toBe('CRIMSON')
  })

  it('ships the Storm Spire legendary side story', () => {
    const ids = MAPS.map((map) => map.id)
    expect(ids).toContain('spire')
    const spire = MAPS.find((map) => map.id === 'spire')
    expect(spire?.beasts?.[0].species).toBe('aurelion')
    expect(spire?.beasts?.[0].script).toBe('legendary_storm')
    expect(SPECIES.aurelion.types).toEqual(['electric', 'flying'])
    expect(MOVES.storm_crown.power).toBeGreaterThan(0)
    const gate = MAPS.find((map) => map.id === 'summit')?.warps?.find((warp) => warp.to === 'spire')
    expect(gate?.flag).toBe('storm_ready')
    const keepers = MAPS.flatMap((map) => map.npcs ?? []).filter((npc) => npc.script.startsWith('shard_keeper_'))
    expect(keepers).toHaveLength(3)
    expect(MAPS.flatMap((map) => map.npcs ?? []).some((npc) => npc.script === 'warden_elowen')).toBe(true)
  })

  it('scales the Battle Frontier into endless mode', () => {
    expect(frontierLevel(6, true)).toBeGreaterThanOrEqual(38)
    expect(frontierLevel(60, false)).toBeGreaterThan(50)
    expect(frontierLevel(200, true)).toBe(100)
    expect(frontierIsEndless(20)).toBe(false)
    expect(frontierIsEndless(21)).toBe(true)
    expect(frontierRank(0).name).toBe('SEEKER')
    expect(frontierRank(21).name).toBe('ELITE')
    expect(frontierRank(70).name).toBe('MYTHIC')
    const boss = frontierOpponent(27, mulberry32(3))
    expect(boss.cls).toBe('Endless Brain')
    expect(boss.party.every((member) => member.level >= 40)).toBe(true)
  })

  it('guards the new roads behind the right badges', () => {
    const gated = MAPS.flatMap((map) => (map.warps ?? []).map((warp) => ({ map, warp }))).filter(
      (entry) => entry.warp.badge !== undefined,
    )
    expect(gated.some((entry) => entry.map.id === 'ember' && entry.warp.badge === 1)).toBe(true)
    expect(gated.some((entry) => entry.map.id === 'tidehollow' && entry.warp.badge === 2)).toBe(true)
    expect(gated.some((entry) => entry.map.id === 'summit' && entry.warp.badge === 3)).toBe(true)
    for (const { warp } of gated) {
      expect(warp.to).not.toBe('')
    }
  })
})
