import { describe, expect, it } from 'vitest'
import {
  JOURNAL_MILESTONES,
  SPECIES_ORDER,
  caughtCount,
  claimJournalMilestone,
  evolutionLine,
  habitatsFor,
  milestoneStatus,
  rewardText,
} from '../src/game/data/journal'
import { FIELD_REQUESTS, claimFieldRequest, requestStatus } from '../src/game/data/requests'
import { validateContent } from '../src/game/data/validate'
import { createMonster } from '../src/game/monster'
import { newGameState } from '../src/game/save'
import type { FieldRequest } from '../src/game/data/requests'
import type { PlayerState } from '../src/game/types'

function player(): PlayerState {
  return newGameState('Rin').player
}

function request(id: string): FieldRequest {
  const found = FIELD_REQUESTS.find((entry) => entry.id === id)
  if (!found) throw new Error(`missing request ${id}`)
  return found
}

describe('beast journal', () => {
  it('counts unique, valid caught species', () => {
    const p = player()
    p.caught = ['emberling', 'emberling', 'aquapup', 'not_real']
    expect(caughtCount(p)).toBe(2)
  })

  it('offers ascending milestones that end with the full record', () => {
    expect(JOURNAL_MILESTONES.length).toBeGreaterThanOrEqual(4)
    expect(JOURNAL_MILESTONES[JOURNAL_MILESTONES.length - 1].caught).toBe(SPECIES_ORDER.length)
    for (let i = 1; i < JOURNAL_MILESTONES.length; i++) {
      expect(JOURNAL_MILESTONES[i].caught).toBeGreaterThan(JOURNAL_MILESTONES[i - 1].caught)
    }
  })

  it('gates milestone rewards until the target is reached and pays only once', () => {
    const p = player()
    const first = JOURNAL_MILESTONES[0]
    expect(milestoneStatus(p, first)).toBe('locked')
    expect(claimJournalMilestone(p, first.id)).toBeNull()

    p.caught = SPECIES_ORDER.slice(0, first.caught)
    expect(milestoneStatus(p, first)).toBe('ready')
    const before = p.bp
    const claimed = claimJournalMilestone(p, first.id)
    expect(claimed?.id).toBe(first.id)
    expect(p.bp).toBe(before + (first.reward.bp ?? 0))
    expect(p.bag.greatball).toBe(first.reward.items?.greatball)
    expect(milestoneStatus(p, first)).toBe('claimed')
    expect(claimJournalMilestone(p, first.id)).toBeNull()
  })

  it('derives habitats and evolution families from the content tables', () => {
    expect(habitatsFor('rattletail')).toEqual(expect.arrayContaining(['Route 1', 'Route 2']))
    expect(evolutionLine('cindermaw')).toEqual(['emberling', 'cindermaw'])
    expect(evolutionLine('pyravane')).toEqual(['pyravane'])
  })

  it('keeps every reward displayable and valid', () => {
    for (const milestone of JOURNAL_MILESTONES) {
      expect(rewardText(milestone.reward)).not.toBe('')
    }
    expect(validateContent()).toEqual([])
  })
})

describe('field requests', () => {
  it('starts every request locked on a fresh save', () => {
    const p = player()
    for (const entry of FIELD_REQUESTS) expect(requestStatus(p, entry)).toBe('locked')
  })

  it('checks each request against live player state', () => {
    const p = player()

    p.caught = SPECIES_ORDER.slice(0, 3)
    expect(requestStatus(p, request('first_catch'))).toBe('ready')

    p.party = [createMonster('sparkmouse', 10)]
    expect(requestStatus(p, request('spark_trial'))).toBe('ready')

    p.party = [createMonster('pebblit', 10)]
    expect(requestStatus(p, request('stone_trial'))).toBe('ready')

    p.party = ['emberling', 'aquapup', 'leafling', 'pebblit'].map((id) => createMonster(id, 15))
    expect(requestStatus(p, request('full_team'))).toBe('ready')

    // A larger team still qualifies with four trained members.
    p.party = [
      ...['emberling', 'aquapup', 'leafling', 'pebblit'].map((id) => createMonster(id, 16)),
      createMonster('rattletail', 5),
      createMonster('sparkmouse', 5),
    ]
    expect(requestStatus(p, request('full_team'))).toBe('ready')

    p.badges = 3
    expect(requestStatus(p, request('summit_proof'))).toBe('ready')

    p.caught = SPECIES_ORDER.slice(0, 15)
    expect(requestStatus(p, request('scholar'))).toBe('ready')

    p.frontierBest = 3
    expect(requestStatus(p, request('frontier_proof'))).toBe('ready')

    p.flags.legendary_done = true
    expect(requestStatus(p, request('champion'))).toBe('ready')
  })

  it('pays a request once and records it', () => {
    const p = player()
    p.caught = SPECIES_ORDER.slice(0, 3)
    const entry = request('first_catch')
    const money = p.money
    const potions = p.bag.potion ?? 0

    expect(claimFieldRequest(p, entry.id)?.id).toBe(entry.id)
    expect(p.money).toBe(money + (entry.reward.money ?? 0))
    expect(p.bag.potion).toBe(potions + (entry.reward.items?.potion ?? 0))
    expect(requestStatus(p, entry)).toBe('done')
    expect(claimFieldRequest(p, entry.id)).toBeNull()
  })

  it('never ships a request without a reward', () => {
    for (const entry of FIELD_REQUESTS) {
      expect(rewardText(entry.reward)).not.toBe('')
      expect(entry.hint).not.toBe('')
    }
  })
})
