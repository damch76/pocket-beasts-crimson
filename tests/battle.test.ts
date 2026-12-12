import { describe, expect, it } from 'vitest'
import { computeDamage, canFlee, catchChance, emptyStages, stageMultiplier, xpReward } from '../src/game/battle'
import { MOVES } from '../src/game/data/moves'
import { createMonster } from '../src/game/monster'
import type { Rng } from '../src/game/rng'

const noCrit: Rng = () => 0.5

describe('damage', () => {
  it('is positive and deterministic with a fixed rng', () => {
    const result = computeDamage(
      createMonster('emberling', 10),
      createMonster('leafling', 10),
      MOVES.ember,
      0,
      0,
      noCrit,
    )
    expect(result.crit).toBe(false)
    expect(result.damage).toBeGreaterThan(0)
  })

  it('applies type effectiveness', () => {
    const fire = createMonster('emberling', 10)
    const grass = createMonster('leafling', 10)
    const water = createMonster('aquapup', 10)
    const strong = computeDamage(fire, grass, MOVES.ember, 0, 0, noCrit)
    const weak = computeDamage(fire, water, MOVES.ember, 0, 0, noCrit)
    expect(strong.effectiveness).toBe(2)
    expect(weak.effectiveness).toBe(0.5)
    expect(strong.damage).toBeGreaterThan(weak.damage)
  })

  it('does no damage to a type that is immune', () => {
    const result = computeDamage(
      createMonster('sparkmouse', 10),
      createMonster('golemite', 10),
      MOVES.spark,
      0,
      0,
      noCrit,
    )
    expect(result.effectiveness).toBe(0)
    expect(result.damage).toBe(0)
  })

  it('reports critical hits when the rng rolls low', () => {
    const alwaysCrit: Rng = () => 0
    const result = computeDamage(createMonster('rattletail', 10), createMonster('rattletail', 10), MOVES.tackle, 0, 0, alwaysCrit)
    expect(result.crit).toBe(true)
  })

  it('uses Attack for physical moves and Sp. Atk for special moves', () => {
    const attacker = createMonster('emberling', 10)
    const target = createMonster('rattletail', 10)
    attacker.atk = 200
    attacker.spAtk = 1
    const physical = computeDamage(attacker, target, MOVES.tackle, 0, 0, noCrit)
    const special = computeDamage(attacker, target, MOVES.ember, 0, 0, noCrit)
    expect(physical.damage).toBeGreaterThan(special.damage)
  })

  it('halves physical damage from a burned attacker but not special damage', () => {
    const attacker = createMonster('rattletail', 10)
    const target = createMonster('rattletail', 10)
    const physical = computeDamage(attacker, target, MOVES.tackle, 0, 0, noCrit)
    const special = computeDamage(attacker, target, MOVES.swift, 0, 0, noCrit)
    attacker.status = 'brn'
    const burnedPhysical = computeDamage(attacker, target, MOVES.tackle, 0, 0, noCrit)
    const burnedSpecial = computeDamage(attacker, target, MOVES.swift, 0, 0, noCrit)
    expect(burnedPhysical.damage).toBeLessThan(physical.damage)
    expect(burnedSpecial.damage).toBe(special.damage)
  })

  it('boosts a starter type move at low HP', () => {
    const attacker = createMonster('emberling', 10)
    const target = createMonster('rattletail', 10)
    const healthy = computeDamage(attacker, target, MOVES.ember, 0, 0, noCrit)
    attacker.hp = 1
    const low = computeDamage(attacker, target, MOVES.ember, 0, 0, noCrit)
    expect(low.damage).toBeGreaterThan(healthy.damage)
  })

  it('boosts a matching held item but not a different type', () => {
    const attacker = createMonster('emberling', 10)
    const target = createMonster('rattletail', 10)
    const plain = computeDamage(attacker, target, MOVES.ember, 0, 0, noCrit)
    attacker.heldItem = 'charcoal'
    const boosted = computeDamage(attacker, target, MOVES.ember, 0, 0, noCrit)
    attacker.heldItem = 'mystic_water'
    const wrong = computeDamage(attacker, target, MOVES.ember, 0, 0, noCrit)
    expect(boosted.damage).toBeGreaterThan(plain.damage)
    expect(wrong.damage).toBe(plain.damage)
  })

  it('leaves a full-HP Sturdy defender at 1 HP once', () => {
    const attacker = createMonster('golemite', 30)
    const defender = createMonster('pebblit', 5)
    const first = computeDamage(attacker, defender, MOVES.earthquake, 0, 0, noCrit)
    expect(first.sturdy).toBe(true)
    const second = computeDamage(attacker, defender, MOVES.earthquake, 0, 0, noCrit, { sturdyUsed: true })
    expect(second.sturdy).toBeFalsy()
    expect(second.damage).toBeGreaterThan(1)
  })

  it('applies stat stages with the usual curve', () => {
    expect(stageMultiplier(0)).toBe(1)
    expect(stageMultiplier(2)).toBe(2)
    expect(stageMultiplier(-2)).toBe(0.5)
    expect(Object.values(emptyStages()).every((value) => value === 0)).toBe(true)
  })
})

describe('catching and fleeing', () => {
  it('has an easier catch at low HP and stays inside the bounds', () => {
    const full = createMonster('rattletail', 5)
    const low = createMonster('rattletail', 5)
    low.hp = 1
    const fullChance = catchChance(full, 1)
    const lowChance = catchChance(low, 1)
    expect(lowChance).toBeGreaterThan(fullChance)
    expect(fullChance).toBeGreaterThanOrEqual(0.03)
    expect(lowChance).toBeLessThanOrEqual(0.95)
  })

  it('makes statused beasts easier to catch', () => {
    const healthy = createMonster('rattletail', 5)
    const asleep = createMonster('rattletail', 5)
    asleep.status = 'slp'
    expect(catchChance(asleep, 1)).toBeGreaterThan(catchChance(healthy, 1))
  })

  it('always flees with a zero roll and can fail with a high roll', () => {
    expect(canFlee(20, 1000, 0, () => 0)).toBe(true)
    expect(canFlee(1, 1000, 0, () => 0.999)).toBe(false)
  })

  it('pays more XP for higher levels', () => {
    expect(xpReward(createMonster('rattletail', 10))).toBeGreaterThan(xpReward(createMonster('rattletail', 5)))
  })
})
