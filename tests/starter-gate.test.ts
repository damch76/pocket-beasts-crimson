import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MAPS } from '../src/game/data/maps'
import { createMonster } from '../src/game/monster'
import { newGameState } from '../src/game/save'
import { BattleScene, type BattleOpts } from '../src/game/scenes/battle'
import type { Game } from '../src/game/game'

/** Node has no DOM, so give the canvas art code a context that records nothing. */
function fakeContext(): CanvasRenderingContext2D {
  const noop = () => {}
  const target: Record<string, unknown> = {
    measureText: (value: string) => ({ width: value.length * 6 }),
    drawImage: noop,
  }
  return new Proxy(target, {
    get: (obj, key) => (key in obj ? obj[key as string] : noop),
    set: (obj, key, value) => {
      obj[key as string] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D
}

class FakeCanvas {
  width = 0
  height = 0
  getContext() {
    return fakeContext()
  }
}

/** Only the parts of Game that BattleScene touches, so no audio or DOM is needed. */
function stubGame(partySize = 0): { game: Game; pops: () => number; blackouts: () => number } {
  const state = newGameState()
  if (partySize > 0) state.player.party.push(createMonster('emberling', 5))
  let pops = 0
  let blackouts = 0
  const game = {
    state,
    time: 0,
    settings: { reduceMotion: false },
    rng: () => 0.5,
    input: {
      anyPressed: () => false,
      justPressed: () => false,
      isDown: () => false,
    },
    audio: { play: () => {}, sfx: () => {}, playJingle: () => {} },
    textSpeedCps: () => 60,
    currentMusic: () => 'battle',
    refresh: () => {},
    pop: () => {
      pops += 1
    },
    blackout: () => {
      blackouts += 1
    },
  } as unknown as Game
  return { game, pops: () => pops, blackouts: () => blackouts }
}

const wildBattle: BattleOpts = { kind: 'wild', wild: { species: 'rattletail', level: 3 } }

describe('starter gate', () => {
  beforeAll(() => {
    // The monster art builds an offscreen canvas through document.createElement.
    vi.stubGlobal('document', { createElement: () => new FakeCanvas() })
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('gates both Willow warps to Route 1 behind the starter flag', () => {
    const willow = MAPS.find((map) => map.id === 'willow')
    const north = (willow?.warps ?? []).filter((warp) => warp.to === 'route1')
    expect(north).toHaveLength(2)
    expect(north.map((warp) => warp.x).sort()).toEqual([10, 11])
    for (const warp of north) {
      expect(warp.badge).toBeUndefined()
      expect(warp.flag).toBe('got_starter')
    }
  })

  it('leaves the walk back from Route 1 open', () => {
    const route1 = MAPS.find((map) => map.id === 'route1')
    const south = (route1?.warps ?? []).filter((warp) => warp.to === 'willow')
    expect(south).toHaveLength(2)
    for (const warp of south) expect(warp.flag).toBeUndefined()
  })

  it('survives update and render with an empty party', () => {
    const { game } = stubGame()
    const scene = new BattleScene(game, wildBattle)
    expect(() => {
      for (let i = 0; i < 3; i++) scene.update(1 / 60)
      scene.render(fakeContext())
    }).not.toThrow()
  })

  it('still shows the no-beasts message and ends the battle', async () => {
    const { game, blackouts } = stubGame()
    const scene = new BattleScene(game, wildBattle)
    game.input.anyPressed = () => true
    scene.onPush()
    const lines = (scene as unknown as { lines: { text: string }[] }).lines
    expect(lines[0]?.text).toBe('You have no beasts!')
    for (let i = 0; i < 6; i++) {
      scene.update(1 / 60)
      await Promise.resolve()
    }
    // Losing with no beasts blackouts back to Willow Town, which pops the battle.
    expect(blackouts()).toBe(1)
    expect(() => scene.render(fakeContext())).not.toThrow()
  })

  it('keeps the normal battle path working with a party', () => {
    const { game } = stubGame(1)
    const scene = new BattleScene(game, wildBattle)
    expect(() => {
      scene.update(1 / 60)
      scene.render(fakeContext())
    }).not.toThrow()
  })
})
