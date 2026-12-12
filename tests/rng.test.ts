import { describe, expect, it } from 'vitest'
import { makeSeed, mulberry32 } from '../src/game/rng'

describe('seeded rng', () => {
  it('repeats the same stream for the same seed', () => {
    const a = mulberry32(12345)
    const b = mulberry32(12345)
    const left = Array.from({ length: 20 }, () => a())
    const right = Array.from({ length: 20 }, () => b())
    expect(left).toEqual(right)
  })

  it('produces values in [0, 1) and changes with the seed', () => {
    const a = mulberry32(1)
    const b = mulberry32(2)
    for (let i = 0; i < 100; i++) {
      const value = a()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
    expect(Array.from({ length: 5 }, () => a())).not.toEqual(Array.from({ length: 5 }, () => b()))
  })

  it('makes an unsigned 32-bit seed', () => {
    const seed = makeSeed()
    expect(Number.isInteger(seed)).toBe(true)
    expect(seed).toBeGreaterThanOrEqual(0)
    expect(seed).toBeLessThanOrEqual(0xffffffff)
  })
})
