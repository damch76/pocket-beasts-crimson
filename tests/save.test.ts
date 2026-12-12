import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SAVE_BACKUP_KEY, SAVE_KEY, SAVE_VERSION } from '../src/game/constants'
import {
  deleteSave,
  hasSave,
  loadGame,
  migrateSave,
  newGameState,
  parseSave,
  saveGame,
  takeSaveNotice,
} from '../src/game/save'
import { createMonster } from '../src/game/monster'
import fixture from './fixtures/save-v1.json'
import fixtureV2 from './fixtures/save-v2.json'
import fixtureV3 from './fixtures/save-v3.json'
import fixtureV4 from './fixtures/save-v4.json'
import fixtureV5 from './fixtures/save-v5.json'
import fixtureV6 from './fixtures/save-v6.json'
import fixtureV7 from './fixtures/save-v7.json'
import { MemoryStorage } from './helpers/storage'

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage())
  takeSaveNotice()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('save migration', () => {
  it('loads the shipped v1 fixture and stamps the current version', () => {
    const state = migrateSave(fixture)
    expect(state).not.toBeNull()
    expect(state?.version).toBe(SAVE_VERSION)
    expect(state?.player.name).toBe('Rin')
    expect(state?.player.starter).toBe('emberling')
    expect(state?.player.party[0].species).toBe('emberling')
    expect(state?.player.playtime).toBe(42.5)
    expect(state?.player.party[0].spAtk).toBeGreaterThan(0)
    expect(state?.player.party[0].spDef).toBeGreaterThan(0)
    expect(state?.player.box).toEqual([])
    expect(state?.player.heldItems).toEqual({})
    expect(state?.player.seen).toEqual([])
    expect(state?.player.caught).toEqual([])
  })

  it('loads a v2 save and fills the newer collections', () => {
    const state = migrateSave(fixtureV2)
    expect(state).not.toBeNull()
    expect(state?.version).toBe(SAVE_VERSION)
    expect(state?.player.map).toBe('route1')
    expect(state?.player.party[0].spAtk).toBeGreaterThan(0)
    expect(state?.player.bag.fullheal).toBe(1)
    expect(state?.player.heldItems).toEqual({})
    expect(state?.player.box).toEqual([])
  })

  it('loads a v3 save and fills the Battle Frontier records', () => {
    const state = migrateSave(fixtureV3)
    expect(state).not.toBeNull()
    expect(state?.version).toBe(SAVE_VERSION)
    expect(state?.player.map).toBe('summit')
    expect(state?.player.badges).toBe(3)
    expect(state?.player.heldItems).toEqual({ charcoal: 1, leftovers: 2 })
    expect(state?.player.bag.crimsonball).toBe(5)
    expect(state?.player.caught).toEqual(['pyravane'])
    expect(state?.player.flags.legendary_done).toBe(true)
    expect(state?.player.bp).toBe(0)
    expect(state?.player.frontierStreak).toBe(0)
    expect(state?.player.frontierBest).toBe(0)
  })

  it('loads a v4 save and fills the journal and request records', () => {
    const state = migrateSave(fixtureV4)
    expect(state).not.toBeNull()
    expect(state?.version).toBe(SAVE_VERSION)
    expect(state?.player.map).toBe('frontier')
    expect(state?.player.bp).toBe(27)
    expect(state?.player.frontierStreak).toBe(4)
    expect(state?.player.frontierBest).toBe(9)
    expect(state?.player.journalClaimed).toEqual([])
    expect(state?.player.requestsDone).toEqual([])
  })

  it('loads a v5 save and starts an empty trainer card', () => {
    const state = migrateSave(fixtureV5)
    expect(state).not.toBeNull()
    expect(state?.version).toBe(SAVE_VERSION)
    expect(state?.player.map).toBe('frontier')
    expect(state?.player.journalClaimed).toEqual(['field_notes'])
    expect(state?.player.requestsDone).toEqual(['first_catch'])
    expect(state?.player.achievements).toEqual([])
  })

  it('loads a v6 save and fills the daily world fields', () => {
    const state = migrateSave(fixtureV6)
    expect(state).not.toBeNull()
    expect(state?.version).toBe(SAVE_VERSION)
    expect(state?.player.achievements).toEqual(['first_partner', 'rival_first'])
    expect(state?.player.dailyClaimed).toBe('')
    expect(state?.player.dailyStreak).toBe(0)
    expect(state?.player.variantsCaught).toEqual([])
  })

  it('loads a v7 save without losing any field', () => {
    const state = migrateSave(fixtureV7)
    expect(state).not.toBeNull()
    expect(state?.version).toBe(SAVE_VERSION)
    expect(state?.player).toMatchObject(fixtureV7.player)
    expect(state?.player.party[1].variant).toBe('shadow')
    expect(state?.player.box[0].variant).toBe('crimson')
    expect(state?.player.dailyClaimed).toBe('2026-12-11')
    expect(state?.player.dailyStreak).toBe(6)
    expect(state?.player.variantsCaught).toEqual(['aurelion:shadow', 'emberling:crimson'])
    expect(state?.player.flags.storm_done).toBe(true)
  })

  it('normalises the v7 variant, daily and rare-catch fields', () => {
    const raw = JSON.parse(JSON.stringify(fixtureV6))
    raw.version = SAVE_VERSION
    raw.player.dailyClaimed = '2026-12-11'
    raw.player.dailyStreak = 4
    raw.player.variantsCaught = ['emberling:crimson', 'bad', 'aurelion:shadow', 'emberling:crimson']
    raw.player.party[0].variant = 'aurora'
    const state = migrateSave(raw)
    expect(state?.player.dailyClaimed).toBe('2026-12-11')
    expect(state?.player.dailyStreak).toBe(4)
    expect(state?.player.variantsCaught).toEqual(['emberling:crimson', 'aurelion:shadow'])
    expect(state?.player.party[0].variant).toBe('aurora')
  })

  it('drops invalid variant and daily values instead of rejecting the save', () => {
    const raw = JSON.parse(JSON.stringify(fixtureV6))
    raw.player.dailyClaimed = '2026-13-40'
    raw.player.dailyStreak = -3
    raw.player.variantsCaught = ['emberling:neon', 'nope:shadow']
    raw.player.party[0].variant = 'neon'
    const state = migrateSave(raw)
    expect(state?.player.dailyClaimed).toBe('')
    expect(state?.player.dailyStreak).toBe(0)
    expect(state?.player.variantsCaught).toEqual([])
    expect(state?.player.party[0].variant).toBeUndefined()
  })

  it('keeps held items and the box when they are valid', () => {
    const raw = JSON.parse(JSON.stringify(fixtureV2))
    raw.version = SAVE_VERSION
    raw.player.heldItems = { leftovers: 2, not_real: 4 }
    raw.player.seen = ['aquapup', 'not_real']
    raw.player.caught = ['aquapup']
    raw.player.party[0].heldItem = 'sitrus_berry'
    raw.player.box = [raw.player.party[0]]
    const state = migrateSave(raw)
    expect(state?.player.heldItems).toEqual({ leftovers: 2 })
    expect(state?.player.seen).toEqual(['aquapup'])
    expect(state?.player.caught).toEqual(['aquapup'])
    expect(state?.player.party[0].heldItem).toBe('sitrus_berry')
    expect(state?.player.box).toHaveLength(1)
  })

  it('drops an unknown held item instead of rejecting the save', () => {
    const raw = JSON.parse(JSON.stringify(fixtureV2))
    raw.player.party[0].heldItem = 'not_real'
    const state = migrateSave(raw)
    expect(state?.player.party[0].heldItem).toBeUndefined()
  })

  it('adds defaults for optional fields', () => {
    const state = migrateSave({
      version: 1,
      player: {
        name: 'Rin',
        map: 'willow',
        x: 10,
        y: 8,
        dir: 'down',
        party: [],
      },
    })
    expect(state?.player.money).toBe(0)
    expect(state?.player.badges).toBe(0)
    expect(state?.player.flags).toEqual({})
    expect(state?.player.bag).toEqual({})
    expect(state?.player.playtime).toBe(0)
    expect(state?.player.journalClaimed).toEqual([])
    expect(state?.player.requestsDone).toEqual([])
    expect(state?.player.achievements).toEqual([])
  })

  it('rejects newer saves and corrupt monsters', () => {
    expect(migrateSave({ ...fixture, version: SAVE_VERSION + 1 })).toBeNull()
    const bad = JSON.parse(JSON.stringify(fixture))
    bad.player.party[0].species = 'missingmon'
    expect(migrateSave(bad)).toBeNull()
    expect(parseSave('{not json')).toBeNull()
  })
})

describe('save storage', () => {
  it('round-trips a journey', () => {
    const state = newGameState('Rin')
    state.player.flags.started = true
    state.player.money = 999
    expect(saveGame(state)).toBe(true)
    expect(hasSave()).toBe(true)
    const loaded = loadGame()
    expect(loaded?.version).toBe(SAVE_VERSION)
    expect(loaded?.player.money).toBe(999)
    expect(loaded?.player.flags.started).toBe(true)
  })

  it('round-trips the v3 collections', () => {
    const state = newGameState('Rin')
    state.player.heldItems = { leftovers: 2 }
    state.player.seen = ['aquapup']
    state.player.caught = ['aquapup']
    state.player.box = [createMonster('pebblit', 6)]
    state.player.party = [createMonster('emberling', 7)]
    state.player.party[0].heldItem = 'leftovers'
    expect(saveGame(state)).toBe(true)
    const loaded = loadGame()
    expect(loaded?.player.heldItems).toEqual({ leftovers: 2 })
    expect(loaded?.player.seen).toEqual(['aquapup'])
    expect(loaded?.player.caught).toEqual(['aquapup'])
    expect(loaded?.player.box).toHaveLength(1)
    expect(loaded?.player.box[0].species).toBe('pebblit')
    expect(loaded?.player.party[0].heldItem).toBe('leftovers')
  })

  it('round-trips a rare variant and the daily streak', () => {
    const state = newGameState('Rin')
    const mon = createMonster('aurelion', 40)
    mon.variant = 'shadow'
    state.player.party = [mon]
    state.player.dailyClaimed = '2026-12-11'
    state.player.dailyStreak = 5
    state.player.variantsCaught = ['aurelion:shadow']
    expect(saveGame(state)).toBe(true)
    const loaded = loadGame()
    expect(loaded?.player.party[0].variant).toBe('shadow')
    expect(loaded?.player.dailyClaimed).toBe('2026-12-11')
    expect(loaded?.player.dailyStreak).toBe(5)
    expect(loaded?.player.variantsCaught).toEqual(['aurelion:shadow'])
  })

  it('round-trips the Phase 2 held items', () => {
    const state = newGameState('Rin')
    state.player.heldItems = { soft_sand: 1, poison_barb: 2 }
    state.player.party = [createMonster('gnawrang', 18)]
    state.player.party[0].heldItem = 'soft_sand'
    expect(saveGame(state)).toBe(true)
    const loaded = loadGame()
    expect(loaded?.player.heldItems).toEqual({ soft_sand: 1, poison_barb: 2 })
    expect(loaded?.player.party[0].heldItem).toBe('soft_sand')
  })

  it('round-trips the Crimson Summit finale state', () => {
    const state = newGameState('Rin')
    state.player.map = 'summit'
    state.player.badges = 3
    state.player.bag.crimsonball = 5
    state.player.flags.badge3 = true
    state.player.flags.beat_rival_final = true
    state.player.flags.legendary_done = true
    state.player.flags.ending_seen = true
    state.player.party = [createMonster('pyravane', 32)]
    state.player.caught = ['pyravane']
    expect(saveGame(state)).toBe(true)
    const loaded = loadGame()
    expect(loaded?.player.map).toBe('summit')
    expect(loaded?.player.badges).toBe(3)
    expect(loaded?.player.bag.crimsonball).toBe(5)
    expect(loaded?.player.flags.legendary_done).toBe(true)
    expect(loaded?.player.party[0].species).toBe('pyravane')
  })

  it('round-trips the Battle Frontier records', () => {
    const state = newGameState('Rin')
    state.player.bp = 47
    state.player.frontierStreak = 9
    state.player.frontierBest = 14
    state.player.bag.apexball = 1
    state.player.flags.frontier_brain_mara = true
    expect(saveGame(state)).toBe(true)
    const loaded = loadGame()
    expect(loaded?.player.bp).toBe(47)
    expect(loaded?.player.frontierStreak).toBe(9)
    expect(loaded?.player.frontierBest).toBe(14)
    expect(loaded?.player.bag.apexball).toBe(1)
    expect(loaded?.player.flags.frontier_brain_mara).toBe(true)
  })

  it('round-trips journal and request rewards', () => {
    const state = newGameState('Rin')
    state.player.journalClaimed = ['field_notes', 'deep_ledger']
    state.player.requestsDone = ['first_catch', 'champion']
    expect(saveGame(state)).toBe(true)
    const loaded = loadGame()
    expect(loaded?.player.journalClaimed).toEqual(['field_notes', 'deep_ledger'])
    expect(loaded?.player.requestsDone).toEqual(['first_catch', 'champion'])
  })

  it('round-trips trainer card achievements', () => {
    const state = newGameState('Rin')
    state.player.achievements = ['first_partner', 'shrine_champion']
    expect(saveGame(state)).toBe(true)
    const loaded = loadGame()
    expect(loaded?.player.achievements).toEqual(['first_partner', 'shrine_champion'])
  })

  it('drops unknown achievement ids instead of rejecting the save', () => {
    const raw = JSON.parse(JSON.stringify(fixtureV5))
    raw.player.achievements = ['first_partner', 'not_real']
    const state = migrateSave(raw)
    expect(state?.player.achievements).toEqual(['first_partner'])
  })

  it('keeps the previous save as a backup and recovers it', () => {
    const first = newGameState('First')
    expect(saveGame(first)).toBe(true)
    const second = newGameState('Second')
    expect(saveGame(second)).toBe(true)
    expect(localStorage.getItem(SAVE_BACKUP_KEY)).not.toBeNull()

    localStorage.setItem(SAVE_KEY, '{broken')
    const recovered = loadGame()
    expect(recovered?.player.name).toBe('First')
    expect(takeSaveNotice()).toMatch(/backup/i)
    expect(parseSave(localStorage.getItem(SAVE_KEY) ?? '')?.player.name).toBe('First')
  })

  it('returns null when both copies are unusable', () => {
    localStorage.setItem(SAVE_KEY, '{broken')
    localStorage.setItem(SAVE_BACKUP_KEY, '[]')
    expect(loadGame()).toBeNull()
  })

  it('erases both the save and the backup', () => {
    saveGame(newGameState('A'))
    saveGame(newGameState('B'))
    deleteSave()
    expect(hasSave()).toBe(false)
    expect(loadGame()).toBeNull()
  })
})
