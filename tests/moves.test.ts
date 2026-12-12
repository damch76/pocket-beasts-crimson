import { describe, expect, it } from 'vitest'
import { createMonster } from '../src/game/monster'
import { forgetMove, learnMove, learnableMoves } from '../src/game/moves'

describe('move tutor helpers', () => {
  it('lists learnset moves a beast could remember, without duplicates', () => {
    const mon = createMonster('emberling', 13)
    const entries = learnableMoves(mon)
    expect(entries.map((entry) => entry.id)).toContain('scratch')
    expect(entries.map((entry) => entry.id)).toContain('growl')
    expect(entries.map((entry) => entry.id)).not.toContain('fire_fang')
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length)
  })

  it('adds a move when there is room', () => {
    const mon = createMonster('emberling', 5)
    mon.moves = mon.moves.slice(0, 2)
    const result = learnMove(mon, 'ember')
    expect(result.ok).toBe(true)
    expect(mon.moves.map((slot) => slot.id)).toContain('ember')
  })

  it('asks for a slot when the beast already knows four moves', () => {
    const mon = createMonster('emberling', 13)
    expect(mon.moves).toHaveLength(4)
    const result = learnMove(mon, 'scratch')
    expect(result.ok).toBe(false)
    expect(result.full).toBe(true)
    expect(mon.moves).toHaveLength(4)
  })

  it('replaces the chosen slot when one is given', () => {
    const mon = createMonster('emberling', 13)
    const target = mon.moves.findIndex((slot) => slot.id === 'quick_attack')
    const result = learnMove(mon, 'scratch', target)
    expect(result.ok).toBe(true)
    expect(mon.moves[target].id).toBe('scratch')
    expect(mon.moves.map((slot) => slot.id)).not.toContain('quick_attack')
    expect(result.message).toContain('forgot')
  })

  it('refuses to teach a known move', () => {
    const mon = createMonster('emberling', 13)
    const result = learnMove(mon, 'mud_slap')
    expect(result.ok).toBe(false)
    expect(result.message).toContain('already knows')
  })

  it('forgets a move but keeps at least one', () => {
    const mon = createMonster('emberling', 8)
    mon.moves = mon.moves.slice(0, 1)
    const last = forgetMove(mon, 0)
    expect(last.ok).toBe(false)
    expect(mon.moves).toHaveLength(1)

    const two = createMonster('emberling', 13)
    const removed = two.moves[0].id
    const result = forgetMove(two, 0)
    expect(result.ok).toBe(true)
    expect(two.moves.map((slot) => slot.id)).not.toContain(removed)
    expect(two.moves).toHaveLength(3)
  })
})
