import { describe, expect, it } from 'vitest'
import { SAVE_VERSION } from '../src/game/constants'
import { createMonster } from '../src/game/monster'
import { newGameState } from '../src/game/save'
import {
  SAVE_CODE_PREFIX,
  decodeSaveCode,
  encodeSaveCode,
  exportFileName,
  summariseSave,
} from '../src/game/transfer'

function sampleSave() {
  const state = newGameState('Rin')
  state.player.badges = 2
  state.player.money = 1450
  state.player.playtime = 3 * 3600 + 7 * 60 + 12
  state.player.party = [createMonster('emberling', 12), createMonster('aquapup', 9)]
  state.player.box = [createMonster('leafling', 7)]
  state.player.caught = ['emberling', 'aquapup', 'leafling']
  state.player.seen = ['emberling', 'aquapup', 'leafling', 'rattletail']
  state.player.flags.started = true
  state.player.party[0].nickname = 'Cinder'
  return state
}

describe('save transfer codes', () => {
  it('round-trips a save through a text code', () => {
    const state = sampleSave()
    const code = encodeSaveCode(state)
    expect(code.startsWith(`${SAVE_CODE_PREFIX}:`)).toBe(true)
    const decoded = decodeSaveCode(code)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.state.version).toBe(SAVE_VERSION)
    expect(decoded.state.player.name).toBe('Rin')
    expect(decoded.state.player.badges).toBe(2)
    expect(decoded.state.player.party.map((mon) => mon.species)).toEqual(['emberling', 'aquapup'])
    expect(decoded.state.player.party[0].nickname).toBe('Cinder')
    expect(decoded.state.player.box[0].species).toBe('leafling')
  })

  it('ignores whitespace from wrapped codes', () => {
    const code = encodeSaveCode(sampleSave())
    const wrapped = `${code.slice(0, 40)}\n  ${code.slice(40, 120)}\r\n${code.slice(120)}`
    const decoded = decodeSaveCode(wrapped)
    expect(decoded.ok).toBe(true)
  })

  it('imports a plain JSON save file', () => {
    const state = sampleSave()
    const decoded = decodeSaveCode(JSON.stringify({ version: SAVE_VERSION, player: state.player }, null, 2))
    expect(decoded.ok).toBe(true)
    if (decoded.ok) expect(decoded.state.player.money).toBe(1450)
  })

  it('rejects a code whose checksum does not match', () => {
    const code = encodeSaveCode(sampleSave())
    const parts = code.split(':')
    const broken = `${parts[0]}:deadbeef:${parts[2]}`
    const decoded = decodeSaveCode(broken)
    expect(decoded).toEqual({ ok: false, error: 'The save code is incomplete or was mistyped.' })
  })

  it('rejects truncated, malformed and non-save data', () => {
    const code = encodeSaveCode(sampleSave())
    expect(decodeSaveCode('')).toMatchObject({ ok: false })
    expect(decodeSaveCode('hello there')).toMatchObject({ ok: false })
    expect(decodeSaveCode(`${SAVE_CODE_PREFIX}:00000000:not-base64!`)).toMatchObject({ ok: false })
    expect(decodeSaveCode(code.slice(0, code.length - 20))).toMatchObject({ ok: false })
    expect(decodeSaveCode('{"version":6}')).toMatchObject({ ok: false })
  })

  it('rejects a save from a newer version', () => {
    const raw = JSON.stringify({ version: SAVE_VERSION + 1, player: sampleSave().player })
    const decoded = decodeSaveCode(raw)
    expect(decoded).toEqual({ ok: false, error: 'This save was made by a newer version of the game.' })
  })

  it('keeps Unicode player names intact', () => {
    const state = newGameState('Rin')
    state.player.name = 'Aoi★'
    state.player.party = [createMonster('emberling', 5)]
    state.player.flags.started = true
    const decoded = decodeSaveCode(encodeSaveCode(state))
    expect(decoded.ok).toBe(true)
    if (decoded.ok) expect(decoded.state.player.name).toBe('Aoi★')
  })

  it('summarises and names a save for the UI', () => {
    const state = sampleSave()
    expect(summariseSave(state)).toEqual({
      name: 'Rin',
      badges: 2,
      party: 2,
      caught: 3,
      playtime: '3:07',
    })
    expect(exportFileName(state, new Date(2026, 11, 11))).toBe('pocket-beasts-crimson-rin-20261211.json')
  })
})
