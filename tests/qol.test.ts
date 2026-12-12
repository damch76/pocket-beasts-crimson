import { describe, expect, it } from 'vitest'
import { createMonster, nameOf } from '../src/game/monster'
import { NICKNAME_MAX, setNickname, sortBox, swapMoves } from '../src/game/qol'

describe('quality-of-life helpers', () => {
  it('stores a trimmed nickname and caps it at twelve characters', () => {
    const mon = createMonster('emberling', 5)
    setNickname(mon, '  Cinder   Cat  ')
    expect(mon.nickname).toBe('Cinder Cat')
    setNickname(mon, 'A'.repeat(NICKNAME_MAX + 5))
    expect(mon.nickname).toHaveLength(NICKNAME_MAX)
  })

  it('clears a nickname that is empty or repeats the species name', () => {
    const mon = createMonster('emberling', 5)
    setNickname(mon, 'Sparky')
    setNickname(mon, 'emberling')
    expect(mon.nickname).toBeUndefined()
    setNickname(mon, 'Sparky')
    setNickname(mon, '   ')
    expect(mon.nickname).toBeUndefined()
  })

  it('sorts the box by name, level and primary type without changing the input', () => {
    const ember = createMonster('emberling', 5)
    const water = createMonster('aquapup', 9)
    const grass = createMonster('leafling', 7)
    const box = [grass, ember, water]

    expect(sortBox(box, 'box')).toEqual(box)
    expect(sortBox(box, 'name').map(nameOf)).toEqual(['Aquapup', 'Emberling', 'Leafling'])
    expect(sortBox(box, 'level').map(nameOf)).toEqual(['Aquapup', 'Leafling', 'Emberling'])
    expect(sortBox(box, 'type').map(nameOf)).toEqual(['Emberling', 'Leafling', 'Aquapup'])
    expect(box.map(nameOf)).toEqual(['Leafling', 'Emberling', 'Aquapup'])
  })

  it('swaps move slots and rejects out-of-range choices', () => {
    const mon = createMonster('emberling', 10)
    const before = mon.moves.map((slot) => slot.id)
    expect(swapMoves(mon, 0, 1)).toBe(true)
    expect(mon.moves.map((slot) => slot.id)).toEqual([before[1], before[0], ...before.slice(2)])
    expect(swapMoves(mon, 0, 0)).toBe(false)
    expect(swapMoves(mon, -1, 0)).toBe(false)
    expect(swapMoves(mon, 0, 99)).toBe(false)
  })
})
