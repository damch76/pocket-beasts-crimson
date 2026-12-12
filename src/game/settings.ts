/**
 * Player comfort settings.
 *
 * These live beside the save rather than inside it so they survive a new game
 * (and matching the original save key, erase save never loses the player's
 * accessibility choices). The stored object is normalised on every load so an
 * edited or older settings blob can never crash a scene.
 */
export type TextSpeed = 'slow' | 'normal' | 'fast' | 'instant'

export interface GameSettings {
  textSpeed: TextSpeed
  /** Music volume steps: 0 off, 1 low, 2 medium, 3 high. */
  music: number
  /** Sound-effect volume steps: 0 off, 1 low, 2 medium, 3 high. */
  sfx: number
  /** Stop battle screen shake. */
  reduceMotion: boolean
}

export const SETTINGS_KEY = 'pocket-beasts-crimson-settings-v1'

export const TEXT_SPEED_ORDER: TextSpeed[] = ['slow', 'normal', 'fast', 'instant']
export const TEXT_SPEED_LABELS: Record<TextSpeed, string> = {
  slow: 'SLOW',
  normal: 'NORMAL',
  fast: 'FAST',
  instant: 'INSTANT',
}

/** Characters per second used by dialogue and battle text. */
export const TEXT_SPEED_CPS: Record<TextSpeed, number> = {
  slow: 22,
  normal: 42,
  fast: 90,
  instant: Number.POSITIVE_INFINITY,
}

export const VOLUME_LABELS = ['OFF', 'LOW', 'MED', 'HIGH']
export const MAX_VOLUME = VOLUME_LABELS.length - 1

export const DEFAULT_SETTINGS: GameSettings = {
  textSpeed: 'normal',
  music: MAX_VOLUME,
  sfx: MAX_VOLUME,
  reduceMotion: false,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function volume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.max(0, Math.min(MAX_VOLUME, Math.trunc(value)))
}

export function normaliseSettings(value: unknown): GameSettings {
  if (!isRecord(value)) return { ...DEFAULT_SETTINGS }
  const speed = value.textSpeed
  return {
    textSpeed: TEXT_SPEED_ORDER.includes(speed as TextSpeed) ? (speed as TextSpeed) : DEFAULT_SETTINGS.textSpeed,
    music: volume(value.music, DEFAULT_SETTINGS.music),
    sfx: volume(value.sfx, DEFAULT_SETTINGS.sfx),
    reduceMotion: typeof value.reduceMotion === 'boolean' ? value.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
  }
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function loadSettings(): GameSettings {
  const store = storage()
  if (!store) return { ...DEFAULT_SETTINGS }
  try {
    const raw = store.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return normaliseSettings(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: GameSettings): boolean {
  const store = storage()
  if (!store) return false
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(normaliseSettings(settings)))
    return true
  } catch {
    return false
  }
}

/** Audio gain multiplier for a saved volume step. */
export function volumeGain(level: number): number {
  if (level <= 0) return 0
  if (level === 1) return 0.35
  if (level === 2) return 0.65
  return 1
}

export function textSpeedCps(speed: TextSpeed): number {
  return TEXT_SPEED_CPS[speed] ?? TEXT_SPEED_CPS.normal
}
