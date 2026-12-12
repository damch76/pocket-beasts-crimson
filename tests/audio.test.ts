import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioEngine } from '../src/game/audio'
import { MemoryStorage } from './helpers/storage'

function trackOf(audio: AudioEngine): string | null {
  return (audio as unknown as { trackName: string | null }).trackName
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('localStorage', new MemoryStorage())
  vi.stubGlobal('window', {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('victory jingle', () => {
  it('plays the fanfare and then returns to the map music', () => {
    const audio = new AudioEngine()
    audio.playJingle('victory', 2, 'town')
    expect(trackOf(audio)).toBe('victory')
    vi.advanceTimersByTime(1999)
    expect(trackOf(audio)).toBe('victory')
    vi.advanceTimersByTime(1)
    expect(trackOf(audio)).toBe('town')
  })

  it('drops a pending hand-back when the engine stops', () => {
    const audio = new AudioEngine()
    audio.playJingle('victory', 2, 'town')
    audio.stop()
    vi.advanceTimersByTime(5000)
    expect(trackOf(audio)).toBeNull()
  })
})
