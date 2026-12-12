import { describe, expect, it } from 'vitest'
import {
  ACHIEVEMENTS,
  CARD_RANKS,
  achievementCount,
  achievementStatus,
  cardRank,
  claimAchievement,
} from '../src/game/data/achievements'
import { FRONTIER_BRAINS } from '../src/game/data/frontier'
import { JOURNAL_MILESTONES, SPECIES_ORDER, rewardText } from '../src/game/data/journal'
import { FIELD_REQUESTS } from '../src/game/data/requests'
import { validateContent } from '../src/game/data/validate'
import { createMonster } from '../src/game/monster'
import { newGameState } from '../src/game/save'

function player() {
  return newGameState().player
}

function achievement(id: string) {
  const found = ACHIEVEMENTS.find((entry) => entry.id === id)
  if (!found) throw new Error(`missing achievement ${id}`)
  return found
}

describe('trainer card achievements', () => {
  it('starts every medal locked on a fresh save', () => {
    const p = player()
    for (const entry of ACHIEVEMENTS) expect(achievementStatus(p, entry)).toBe('locked')
  })

  it('checks trainer and story feats', () => {
    const p = player()
    p.flags.got_starter = true
    expect(achievementStatus(p, achievement('first_partner'))).toBe('ready')

    p.caught = [SPECIES_ORDER[0]]
    expect(achievementStatus(p, achievement('first_catch'))).toBe('ready')

    p.party = ['emberling', 'aquapup', 'leafling', 'rattletail', 'sparkmouse', 'pebblit'].map((id) =>
      createMonster(id, 10),
    )
    expect(achievementStatus(p, achievement('team_six'))).toBe('ready')
    expect(achievementStatus(p, achievement('six_types'))).toBe('ready')

    p.flags.beat_rival = true
    expect(achievementStatus(p, achievement('rival_first'))).toBe('ready')

    p.badges = 1
    expect(achievementStatus(p, achievement('first_badge'))).toBe('ready')
    p.badges = 2
    expect(achievementStatus(p, achievement('second_badge'))).toBe('ready')
    p.badges = 3
    expect(achievementStatus(p, achievement('third_badge'))).toBe('ready')

    p.flags.beat_rival_final = true
    expect(achievementStatus(p, achievement('rival_final'))).toBe('ready')

    p.flags.legendary_done = true
    expect(achievementStatus(p, achievement('shrine_champion'))).toBe('ready')
    p.flags.storm_done = true
    expect(achievementStatus(p, achievement('storm_crowned'))).toBe('ready')
    p.variantsCaught = ['emberling:crimson']
    expect(achievementStatus(p, achievement('variant_hunter'))).toBe('ready')
    p.dailyStreak = 3
    expect(achievementStatus(p, achievement('daily_devotee'))).toBe('ready')
  })

  it('checks journal, request and frontier feats', () => {
    const p = player()

    p.caught = SPECIES_ORDER.slice(0, 5)
    expect(achievementStatus(p, achievement('journal_5'))).toBe('ready')
    p.caught = SPECIES_ORDER.slice(0, 10)
    expect(achievementStatus(p, achievement('journal_10'))).toBe('ready')
    p.caught = SPECIES_ORDER.slice(0, 18)
    expect(achievementStatus(p, achievement('journal_18'))).toBe('ready')
    p.caught = SPECIES_ORDER.slice()
    expect(achievementStatus(p, achievement('journal_full'))).toBe('ready')

    p.requestsDone = FIELD_REQUESTS.slice(0, 4).map((entry) => entry.id)
    expect(achievementStatus(p, achievement('requests_4'))).toBe('ready')
    p.requestsDone = FIELD_REQUESTS.map((entry) => entry.id)
    expect(achievementStatus(p, achievement('requests_all'))).toBe('ready')

    p.frontierBest = 1
    expect(achievementStatus(p, achievement('frontier_first'))).toBe('ready')
    p.frontierBest = 10
    expect(achievementStatus(p, achievement('frontier_10'))).toBe('ready')
    p.frontierBest = 21
    expect(achievementStatus(p, achievement('frontier_endless'))).toBe('ready')

    for (const brain of FRONTIER_BRAINS) p.flags[`frontier_brain_${brain.id}`] = true
    expect(achievementStatus(p, achievement('brain_seals'))).toBe('ready')

    p.flags.beat_leader_flint_rematch = true
    p.flags.beat_leader_lumen_rematch = true
    p.flags.beat_leader_vesta_rematch = true
    expect(achievementStatus(p, achievement('rematch_round'))).toBe('ready')
  })

  it('pays a medal once and records it', () => {
    const p = player()
    p.flags.got_starter = true
    const money = p.money

    expect(claimAchievement(p, 'first_partner')?.id).toBe('first_partner')
    expect(p.money).toBe(money + 200)
    expect(achievementStatus(p, achievement('first_partner'))).toBe('claimed')
    expect(achievementCount(p)).toBe(1)
    expect(claimAchievement(p, 'first_partner')).toBeNull()
  })

  it('maps medal counts to card ranks', () => {
    expect(cardRank(0).name).toBe('ROOKIE')
    expect(cardRank(4).name).toBe('ROOKIE')
    expect(cardRank(5).name).toBe('BRONZE')
    expect(cardRank(10).name).toBe('SILVER')
    expect(cardRank(15).name).toBe('GOLD')
    expect(cardRank(20).name).toBe('CRIMSON')
    expect(cardRank(99).name).toBe('CRIMSON')
    expect(CARD_RANKS[0].min).toBe(0)
  })

  it('keeps every reward displayable and the content valid', () => {
    for (const entry of ACHIEVEMENTS) {
      expect(entry.title).not.toBe('')
      expect(entry.desc).not.toBe('')
      expect(rewardText(entry.reward)).not.toBe('')
    }
    expect(ACHIEVEMENTS).toHaveLength(24)
    expect(new Set(ACHIEVEMENTS.map((entry) => entry.id)).size).toBe(ACHIEVEMENTS.length)
    expect(validateContent()).toEqual([])
    expect(JOURNAL_MILESTONES.length).toBeGreaterThan(0)
  })
})
