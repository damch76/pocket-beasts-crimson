import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  TEXT_SPEED_ORDER,
  loadSettings,
  normaliseSettings,
  saveSettings,
  textSpeedCps,
  volumeGain,
} from '../src/game/settings'
import { MemoryStorage } from './helpers/storage'

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('game settings', () => {
  it('starts with readable defaults', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    expect(DEFAULT_SETTINGS.textSpeed).toBe('normal')
    expect(DEFAULT_SETTINGS.reduceMotion).toBe(false)
  })

  it('round-trips a saved settings blob', () => {
    const next = { textSpeed: 'fast' as const, music: 1, sfx: 2, reduceMotion: true }
    expect(saveSettings(next)).toBe(true)
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '')).toMatchObject(next)
    expect(loadSettings()).toEqual(next)
  })

  it('normalises unknown values instead of throwing', () => {
    expect(normaliseSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(
      normaliseSettings({
        textSpeed: 'warp',
        music: 99,
        sfx: -4,
        reduceMotion: 'yes',
      }),
    ).toEqual({ textSpeed: 'normal', music: 3, sfx: 0, reduceMotion: false })
  })

  it('accepts every text-speed step and exposes increasing rates', () => {
    for (const speed of TEXT_SPEED_ORDER) {
      expect(normaliseSettings({ textSpeed: speed }).textSpeed).toBe(speed)
    }
    expect(textSpeedCps('slow')).toBeLessThan(textSpeedCps('normal'))
    expect(textSpeedCps('normal')).toBeLessThan(textSpeedCps('fast'))
    expect(textSpeedCps('instant')).toBe(Number.POSITIVE_INFINITY)
  })

  it('maps volume steps to a muted-to-full gain range', () => {
    expect(volumeGain(0)).toBe(0)
    expect(volumeGain(1)).toBeGreaterThan(0)
    expect(volumeGain(3)).toBe(1)
    expect(volumeGain(99)).toBe(1)
  })

  it('falls back to defaults when stored JSON is damaged', () => {
    localStorage.setItem(SETTINGS_KEY, '{not json')
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
  })
})
