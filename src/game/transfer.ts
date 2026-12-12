import { SAVE_VERSION } from './constants'
import { formatPlaytime } from './format'
import { migrateSave } from './save'
import type { GameState } from './types'

/**
 * Portable save transfer.
 *
 * A save can leave the browser as either the plain JSON file written by
 * `saveGame()` or as a compact text code. The code is:
 *
 *   PBC-SAVE-1:<fnv1a checksum>:<base64url JSON>
 *
 * Whitespace is ignored while reading a code, so a code wrapped by a chat app
 * or an email client still loads. Every path goes through `migrateSave()`, so
 * old and current saves are validated exactly like a localStorage load.
 */
export const SAVE_CODE_PREFIX = 'PBC-SAVE-1'

export interface SaveSummary {
  name: string
  badges: number
  party: number
  caught: number
  playtime: string
}

export type SaveDecodeResult = { ok: true; state: GameState } | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** FNV-1a, 32-bit, as eight lowercase hex digits. */
function checksum(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  // Keep the argument list to String.fromCharCode small enough for every engine.
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(payload: string): string {
  const padded = payload.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (payload.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export function summariseSave(state: GameState): SaveSummary {
  const player = state.player
  return {
    name: player.name,
    badges: player.badges,
    party: player.party.length,
    caught: player.caught.length,
    playtime: formatPlaytime(player.playtime),
  }
}

export function exportFileName(state: GameState, date = new Date()): string {
  const slug =
    state.player.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'trainer'
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `pocket-beasts-crimson-${slug}-${date.getFullYear()}${month}${day}.json`
}

/** Encode a current save as a shareable text code. */
export function encodeSaveCode(state: GameState): string {
  const json = JSON.stringify({ version: SAVE_VERSION, player: state.player })
  return `${SAVE_CODE_PREFIX}:${checksum(json)}:${toBase64Url(json)}`
}

function decodeJson(json: string): SaveDecodeResult {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    return { ok: false, error: 'The save data is not valid JSON.' }
  }
  if (!isRecord(value)) return { ok: false, error: 'The save data is not a Pocket Beasts save.' }
  const version = value.version
  if (typeof version === 'number' && Number.isFinite(version) && version > SAVE_VERSION) {
    return { ok: false, error: 'This save was made by a newer version of the game.' }
  }
  const state = migrateSave(value)
  if (!state) return { ok: false, error: 'The save data is damaged or not valid for this version.' }
  return { ok: true, state }
}

/**
 * Read a code or a plain JSON save file. Returns a player-facing error instead
 * of throwing so the import dialog can show what went wrong.
 */
export function decodeSaveCode(raw: string): SaveDecodeResult {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: false, error: 'Paste a save code or choose a save file first.' }
  if (trimmed.startsWith('{')) return decodeJson(trimmed)

  const compact = trimmed.replace(/\s+/g, '')
  const parts = compact.split(':')
  if (parts.length !== 3 || parts[0] !== SAVE_CODE_PREFIX) {
    return { ok: false, error: 'That is not a Pocket Beasts save code.' }
  }
  const [, expected, payload] = parts
  let json: string
  try {
    json = fromBase64Url(payload)
  } catch {
    return { ok: false, error: 'The save code is damaged or incomplete.' }
  }
  if (checksum(json) !== expected.toLowerCase()) {
    return { ok: false, error: 'The save code is incomplete or was mistyped.' }
  }
  return decodeJson(json)
}
