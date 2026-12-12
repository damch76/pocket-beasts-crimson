import type { Game } from '../game'
import { COLORS, SCREEN_H, SCREEN_W, TILE, WALK_TIME } from '../constants'
import {
  FRONTIER_BRAINS,
  RENTAL_TEAMS,
  createRentalTeam,
  frontierBossTitle,
  frontierIsEndless,
  frontierOpponent,
  frontierRank,
  frontierRentalLevel,
  frontierReward,
  isFrontierBoss,
  nextFrontierBrain,
} from '../data/frontier'
import { ITEMS } from '../data/items'
import { MAP_BY_ID } from '../data/maps'
import { shopStockFor } from '../data/shopStock'
import { SPECIES, STARTERS, starterCounter } from '../data/species'
import { dailyGift, dailyRare, dayKey, nextDailyStreak, variantLabel } from '../daily'
import { TRAINERS, finalRival } from '../data/trainers'
import { createMonster, nameOf } from '../monster'
import { animatedTile, mapLayer } from '../render/mapLayer'
import { drawMonster } from '../render/monsters'
import { LOOKS, drawPerson } from '../render/pixels'
import { drawTile, isBlocked, isTallGrass } from '../render/tiles'
import { panel, text } from '../render/ui'
import type { Dir, HeldItemId, ItemId, MapBeastDef, MapDef, Monster, NpcDef, TrainerDef } from '../types'

import type { Scene } from './scene'
import { EndingScene } from './ending'
import { FrontierShopScene } from './frontierShop'
import { MenuScene } from './menu'
import { MoveTutorScene } from './moveTutor'
import { RequestBoardScene } from './requestBoard'
import { ShopScene } from './shop'

const DIRS: Dir[] = ['up', 'down', 'left', 'right']
const DX: Record<Dir, number> = { up: 0, down: 0, left: -1, right: 1 }
const DY: Record<Dir, number> = { up: -1, down: 1, left: 0, right: 0 }

export class OverworldScene implements Scene {
  opaque = true
  private game: Game
  private map: MapDef
  private x = 0
  private y = 0
  private dir: Dir = 'down'
  private moving: { fromX: number; fromY: number; toX: number; toY: number; t: number } | null = null
  private frame = 0
  private cooldown = 0.5

  constructor(game: Game) {
    this.game = game
    this.map = MAP_BY_ID['willow']
    this.loadFromState()
  }

  private get player() {
    return this.game.state.player
  }

  loadFromState(forceMusic = false) {
    const p = this.player
    this.map = MAP_BY_ID[p.map] ?? MAP_BY_ID['willow']
    this.x = p.x
    this.y = p.y
    this.dir = p.dir
    this.moving = null
    this.cooldown = 0.6
    if (forceMusic) this.game.audio.play(this.map.music)
  }

  private hidden(hideFlag?: string): boolean {
    return Boolean(hideFlag && this.flag(hideFlag))
  }

  private npcAt(tx: number, ty: number): NpcDef | undefined {
    return this.map.npcs?.find((n) => n.x === tx && n.y === ty && !this.hidden(n.hideFlag))
  }

  private beastAt(tx: number, ty: number): MapBeastDef | undefined {
    return this.map.beasts?.find((b) => b.x === tx && b.y === ty && !this.hidden(b.hideFlag))
  }

  private canWalk(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0) return false
    const ch = this.map.rows[ty]?.[tx]
    if (ch === undefined) return false
    if (isBlocked(ch)) return false
    if (this.npcAt(tx, ty)) return false
    if (this.beastAt(tx, ty)) return false
    return true
  }

  update(dt: number) {
    if (this.game.isTransitioning()) return
    this.cooldown = Math.max(0, this.cooldown - dt)
    const input = this.game.input

    if (this.moving) {
      this.moving.t += dt / WALK_TIME
      this.frame = Math.floor(this.moving.t * 8) % 2
      if (this.moving.t >= 1) {
        const { toX, toY } = this.moving
        this.moving = null
        this.x = toX
        this.y = toY
        this.player.x = toX
        this.player.y = toY
        this.frame = 0
        this.onStep()
      }
      return
    }

    if (input.justPressed('start')) {
      this.game.audio.sfx('confirm')
      this.game.push(new MenuScene(this.game))
      return
    }

    if (input.justPressed('a')) {
      this.interact()
      return
    }

    let dir = DIRS.find((d) => input.justPressed(d))
    const fresh = Boolean(dir)
    if (!dir) dir = DIRS.find((d) => input.isDown(d))
    if (dir) this.tryMove(dir, fresh)
  }

  private tryMove(dir: Dir, fresh: boolean) {
    this.dir = dir
    this.player.dir = dir
    const tx = this.x + DX[dir]
    const ty = this.y + DY[dir]
    if (!this.canWalk(tx, ty)) {
      if (fresh) this.game.audio.sfx('bump')
      return
    }
    const warp = this.map.warps?.find((w) => w.x === tx && w.y === ty)
    if (warp?.badge && this.player.badges < warp.badge) {
      if (fresh) {
        this.game.audio.sfx('bump')
        this.game.say([this.badgeGateMessage(warp.badge)])
      }
      return
    }
    if (warp?.flag && !this.flag(warp.flag)) {
      if (fresh) {
        this.game.audio.sfx('bump')
        this.game.say([this.flagGateMessage(warp.flag)])
      }
      return
    }
    this.moving = { fromX: this.x, fromY: this.y, toX: tx, toY: ty, t: 0 }
  }

  private badgeGateMessage(badge: number): string {
    if (badge <= 1) return 'The road is closed. Earn the EMBER BADGE first.'
    if (badge <= 2) return 'The road is closed. Earn the VOLT BADGE first.'
    if (badge <= 3) return 'The shrine is sealed. Earn the CRIMSON BADGE first.'
    return 'That road is not open yet.'
  }

  private flagGateMessage(flag: string): string {
    if (flag === 'got_starter') return 'See Prof. Alder in the lab. Choose a partner first.'
    if (flag === 'legendary_done') return 'The ferry only sails for the champion of the Crimson Summit.'
    if (flag === 'storm_ready') return 'The storm gate is sealed. Find the three storm shards.'
    return 'That way is not open yet.'
  }

  private onStep() {
    const ch = this.map.rows[this.y]?.[this.x]
    const warp = this.map.warps?.find((w) => w.x === this.x && w.y === this.y)
    if (warp) {
      this.game.transition(() => {
        const p = this.player
        p.map = warp.to
        p.x = warp.tx
        p.y = warp.ty
        p.dir = warp.dir ?? 'down'
        this.loadFromState()
        this.game.audio.play(this.map.music)
        this.game.notify(this.map.name)
        this.game.refresh()
      })
      return
    }
    if (isTallGrass(ch) && this.map.encounters && this.cooldown <= 0) {
      this.cooldown = 1.2
      if (this.game.rng() < this.map.encounters.rate) this.startWildBattle()
    }
  }

  private startWildBattle() {
    // A save that was made beyond Willow before the starter gate existed can
    // have no party at all. Do not drop a battle on a trainer with no beasts.
    if (this.player.party.length === 0) return
    const table = this.map.encounters?.table ?? []
    if (table.length === 0) return
    // The daily sighting can appear on its map before the ordinary roll. It
    // carries a palette variant and a level slightly above the local wilds.
    const daily = dailyRare()
    if (daily.mapId === this.map.id && this.game.rng() < 0.1) {
      this.game.audio.sfx('encounter')
      this.game.startBattle({
        kind: 'wild',
        wild: { species: daily.species, level: daily.level, variant: daily.variant },
      })
      return
    }
    const entry = table[Math.floor(this.game.rng() * table.length)]
    const level = entry.min + Math.floor(this.game.rng() * (entry.max - entry.min + 1))
    this.game.audio.sfx('encounter')
    this.game.startBattle({ kind: 'wild', wild: { species: entry.species, level } })
  }

  private facingTile(): { x: number; y: number } {
    return { x: this.x + DX[this.dir], y: this.y + DY[this.dir] }
  }

  private interact() {
    const { x, y } = this.facingTile()
    const npc = this.npcAt(x, y)
    if (npc) {
      this.game.audio.sfx('confirm')
      this.runScript(npc.script, npc)
      return
    }
    const beast = this.beastAt(x, y)
    if (beast) {
      this.game.audio.sfx('confirm')
      this.runScript(beast.script)
      return
    }
    const trigger = this.map.triggers?.find((t) => t.x === x && t.y === y)
    if (trigger) {
      this.game.audio.sfx('confirm')
      this.runScript(trigger.script)
    }
  }

  private flag(key: string): boolean {
    return Boolean(this.player.flags[key])
  }

  private setFlag(key: string, value = true) {
    this.player.flags[key] = value
    this.game.refresh()
  }

  private runScript(id: string, npc?: NpcDef) {
    switch (id) {
      case 'prof':
        this.professorScript()
        break
      case 'rival':
        this.rivalScript()
        break
      case 'nurse': {
        this.game.say(['Nurse: Welcome to the Beast Center! Shall I heal your partners?'], () => {
          this.game.healParty()
          this.game.audio.sfx('heal')
          this.game.save()
          this.game.say(['Nurse: All better! Come back any time.'])
        })
        break
      }
      case 'shop': {
        const [items, held] = this.shopStock()
        this.game.push(new ShopScene(this.game, items, held))
        break
      }
      case 'move_tutor':
        this.game.push(new MoveTutorScene(this.game))
        break
      case 'request_board':
        this.game.push(new RequestBoardScene(this.game))
        break
      case 'frontier_reception':
        this.frontierReceptionScript()
        break
      case 'frontier_shop':
        this.game.push(new FrontierShopScene(this.game))
        break
      case 'frontier_guide':
        this.frontierGuideScript()
        break
      case 'ferry_sailor':
        this.ferrySailorScript()
        break
      case 'sign_ferry':
        this.game.say(['CINDER CAY FERRY', 'Battle Frontier · champions only.'])
        break
      case 'sign_frontier':
        this.game.say(['BATTLE FRONTIER', 'Win streaks · Brain battles · BP exchange'])
        break
      case 'mom':
        this.game.say(['Mom: Off on an adventure? Take care of your beasts.', 'Mom: And call home once in a while!'], () => {
          this.game.healParty()
          this.game.audio.sfx('heal')
        })
        break
      case 'scout_mira':
      case 'hiker_brom':
      case 'scout_nessa':
      case 'hiker_corvin':
      case 'gym_trainer_joule':
      case 'gym_trainer_amps':
      case 'scout_route3':
      case 'scout_ridge':
      case 'hiker_obsidian':
      case 'gym_trainer_sera':
        this.trainerScript(id)
        break
      case 'leader':
        this.leaderScript()
        break
      case 'leader_lumen':
        this.leaderScriptLumen()
        break
      case 'leader_vesta':
        this.leaderScriptVesta()
        break
      case 'rival_route3':
        this.rivalRoute3Script()
        break
      case 'rival_summit':
        this.rivalSummitScript()
        break
      case 'legendary':
        this.legendaryScript()
        break
      case 'daily_scout':
        this.dailyScoutScript()
        break
      case 'shard_keeper_1':
        this.shardKeeperScript(1)
        break
      case 'shard_keeper_2':
        this.shardKeeperScript(2)
        break
      case 'shard_keeper_3':
        this.shardKeeperScript(3)
        break
      case 'warden_elowen':
        this.wardenElowenScript()
        break
      case 'legendary_storm':
        this.legendaryStormScript()
        break
      case 'gate_guard':
        this.game.say(
          this.player.badges >= 1
            ? ['Guard: The east road to Route 2 is open. Tidehollow is over the hill.']
            : ['Guard: Hold on. Route 2 is closed to trainers without the EMBER BADGE.'],
        )
        break
      case 'gate_guard2':
        this.game.say(
          this.player.badges >= 2
            ? ['Guard: Route 3 is open. Beyond it lies the Crimson Summit.']
            : ['Guard: Route 3 is closed. Lumen of the Tidehollow Gym holds the key.'],
        )
        break
      case 'kid':
        this.game.say([
          'Boy: Wild beasts hide in the tall grass on Route 1.',
          'Boy: Never walk in without a partner!',
          'Boy: That board by the sign pays for field work. Check it out!',
        ])
        break
      case 'woman_willow':
        this.game.say(['Woman: Prof. Alder is in the lab east of here.', 'Woman: He gives young trainers their first beast.'])
        break
      case 'woman_ember':
        this.game.say(['Woman: Flint leads the Ember Gym. His beasts shrug off hits.', 'Woman: Water and grass moves work wonders on rock.'])
        break
      case 'woman_tide':
        this.game.say(['Woman: Orin in the house south-east can wake an old move for $300.', 'Woman: He can also help a beast forget one it no longer needs.'])
        break
      case 'sailor_route2':
        this.game.say(['Sailor: Tidehollow\'s gym runs on lightning.', 'Sailor: Bring a ground beast, or something that can take a shock.'])
        break
      case 'sailor_tide':
        this.game.say(['Sailor: Lumen hands out the VOLT BADGE.', 'Sailor: Her Magnet makes electric moves hit harder. Worth a look!'])
        break
      case 'kid_summit':
        this.game.say([
          'Kid: The shrine at the top is guarded by a crimson beast.',
          'Kid: The elder in the lodge says a Crimson Ball can calm it.',
        ])
        break
      case 'elder_summit':
        this.elderSummitScript()
        break
      case 'gym_guide':
        this.game.say(['Guide: The Gym Leader waits at the back.', 'Guide: Stock up on Potions before you go in!'])
        break
      case 'sign_willow':
        this.game.say(['WILLOW TOWN', 'Where every journey begins.'])
        break
      case 'sign_ember':
        this.game.say(['EMBER CITY', 'The gym burns bright on the hill.'])
        break
      case 'sign_route2':
        this.game.say(['ROUTE 2', 'Tidehollow Town ahead. Tall grass on both sides.'])
        break
      case 'sign_tidehollow':
        this.game.say(['TIDEHOLLOW TOWN', 'Where the storm meets the sea.'])
        break
      case 'sign_crimson':
        this.game.say(['CRIMSON SUMMIT', 'The trail begins east. Only the third badge opens the shrine.'])
        break
      case 'sign_route4':
        this.game.say(['CRIMSON TRAIL', 'Ash underfoot, fire overhead. Crimson Summit ahead.'])
        break
      case 'sign_summit':
        this.game.say(['CRIMSON SUMMIT', 'Beast Center west · Mart east', 'Gym south-west · Lodge south-east · Shrine north'])
        break
      default:
        if (npc) this.game.say([`${npc.name}: ...`])
        break
    }
  }

  private shopStock(): [ItemId[], HeldItemId[]] {
    return shopStockFor(this.map.id)
  }

  private professorScript() {
    if (!this.flag('got_starter')) {
      this.game.say(
        [
          'Prof. Alder: There you are! I have been waiting.',
          'Prof. Alder: Every trainer needs a partner. Choose one of these three beasts.',
        ],
        () => {
          this.game.choose(
            'Which beast will you take?',
            ['Emberling  (Fire)', 'Aquapup  (Water)', 'Leafling  (Grass)'],
            (pick) => this.takeStarter(STARTERS[pick]),
          )
        },
      )
      return
    }
    if (!this.flag('beat_rival')) {
      this.game.say(['Prof. Alder: Kai is spoiling for a battle. Talk to him when you are ready.'])
    } else if (this.player.badges === 0) {
      this.game.say(['Prof. Alder: Ember City is north along Route 1.', 'Prof. Alder: Flint of the Ember Gym will test you.'])
    } else if (this.player.badges < 2) {
      this.game.say([
        'Prof. Alder: The Ember Badge! I knew you had it in you.',
        'Prof. Alder: The east road leads to Route 2 and Tidehollow Town.',
        'Prof. Alder: Lumen runs an electric gym there. Ground moves are your friend.',
      ])
    } else if (this.player.badges < 3) {
      this.game.say([
        'Prof. Alder: Two badges! You are making the old stories proud.',
        'Prof. Alder: Route 3 climbs east to the Crimson Trail and the summit town.',
        'Prof. Alder: Vesta keeps the Crimson Gym there. Her badge opens the shrine.',
      ])
    } else if (!this.flag('legendary_done')) {
      this.game.say([
        'Prof. Alder: The Crimson Badge. The old shrine has finally accepted a challenger.',
        'Prof. Alder: Beyond the summit path waits Pyravane, the crimson guardian.',
        'Prof. Alder: A Crimson Ball from the summit mart is your best chance to calm it.',
      ])
    } else {
      this.game.say([
        'Prof. Alder: So the guardian chose you. The shrine fire is steady again.',
        'Prof. Alder: The gym leaders have been asking after you. They want rematches.',
        'Prof. Alder: Go on. Show them how far the summit carried you.',
      ])
    }
  }

  private takeStarter(species: string) {
    const mon = createMonster(species, 5)
    this.player.party.push(mon)
    if (!this.player.seen.includes(species)) this.player.seen.push(species)
    if (!this.player.caught.includes(species)) this.player.caught.push(species)
    this.player.starter = species
    this.setFlag('got_starter')
    this.game.audio.sfx('level')
    this.game.refresh()
    this.game.say([`You received ${nameOf(mon)}!`], () => {
      this.game.say(
        ['Kai: Hey! That was going to be mine!', 'Kai: Fine. Prove you can use it. Battle me!'],
        () => this.startRivalBattle(),
      )
    })
  }

  private rivalScript() {
    if (!this.flag('got_starter')) {
      this.game.say(['Kai: Grandpa has been waiting for you. Go on, pick one already.'])
      return
    }
    if (this.flag('beat_rival_final')) {
      this.game.say(['Kai: The summit is yours. I am already training for our next rematch.'])
      return
    }
    if (this.flag('beat_rival3')) {
      this.game.say(['Kai: The summit is next. I will be ready before you are.'])
      return
    }
    if (this.player.badges >= 2) {
      this.game.say(['Kai: I hear you beat Lumen. I will be on Route 3.', 'Kai: Do not keep me waiting.'])
      return
    }
    if (this.flag('beat_rival')) {
      this.game.say(['Kai: I am going to train on Route 1 and get stronger.', 'Kai: Next time, I win.'])
      return
    }
    this.startRivalBattle()
  }

  private startRivalBattle() {
    const counter = starterCounter(this.player.starter ?? 'emberling')
    const trainer: TrainerDef = {
      id: 'rival',
      name: 'Kai',
      cls: 'Rival',
      money: 300,
      intro: 'Kai: My beast is stronger than yours. Watch!',
      defeat: 'Kai: ...You got lucky. That is all.',
      party: [{ species: counter, level: 4 }],
    }
    this.game.startBattle({
      kind: 'trainer',
      trainer,
      onEnd: (result) => {
        if (result === 'win') {
          this.setFlag('beat_rival')
          this.game.say(['Kai: Hmph. I am going to train on Route 1.', 'Kai: Do not get cocky!'])
        }
      },
    })
  }

  private trainerScript(id: string) {
    const def = TRAINERS[id]
    if (!def) return
    if (this.flag(`beat_${id}`)) {
      this.game.say([def.defeat])
      return
    }
    this.game.say([def.intro], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer: def,
        onEnd: (result) => {
          if (result === 'win') {
            this.setFlag(`beat_${id}`)
            this.game.say([def.defeat])
          }
        },
      })
    })
  }

  private leaderScript() {
    if (this.flag('badge1')) {
      if (this.flag('legendary_done')) {
        this.rematchScript('leader_flint_rematch')
        return
      }
      this.game.say(['Flint: The Ember Badge suits you.', 'Flint: Come back when your team is ready for a rematch.'])
      return
    }
    const def = TRAINERS.leader_flint
    this.game.say([def.intro], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer: def,
        onEnd: (result) => {
          if (result !== 'win') return
          this.setFlag('badge1')
          this.player.badges = Math.max(1, this.player.badges)
          this.game.refresh()
          this.game.audio.sfx('badge')
          this.game.save()
          this.game.say([
            'Flint: Ha! Your spark burns brighter than mine.',
            'Flint: Take the EMBER BADGE. You have earned it.',
            'The badge glints in the firelight. The east road is open!',
          ])
        },
      })
    })
  }

  private leaderScriptLumen() {
    if (this.flag('badge2')) {
      if (this.flag('legendary_done')) {
        this.rematchScript('leader_lumen_rematch')
        return
      }
      this.game.say(['Lumen: The storm still answers to you.', 'Lumen: Come back when you want to test the current again.'])
      return
    }
    const def = TRAINERS.leader_lumen
    this.game.say([def.intro], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer: def,
        onEnd: (result) => {
          if (result !== 'win') return
          this.setFlag('badge2')
          this.player.badges = Math.max(2, this.player.badges)
          this.player.heldItems.magnet = (this.player.heldItems.magnet ?? 0) + 1
          this.game.refresh()
          this.game.audio.sfx('badge')
          this.game.save()
          this.game.say([
            'Lumen: Brilliant! You stood in the storm and did not flinch.',
            'Lumen: Take the VOLT BADGE, and this Magnet for your team.',
            'The east road to Route 3 is open. The Crimson Summit waits beyond.',
          ])
        },
      })
    })
  }

  private rematchScript(id: string) {
    const def = TRAINERS[id]
    if (!def) return
    this.game.say([def.intro], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer: def,
        onEnd: (result) => {
          if (result !== 'win') return
          this.setFlag(`beat_${id}`)
          this.game.save()
          this.game.say([def.defeat])
        },
      })
    })
  }

  private leaderScriptVesta() {
    if (this.flag('badge3')) {
      if (this.flag('legendary_done')) {
        this.rematchScript('leader_vesta_rematch')
        return
      }
      this.game.say([
        'Vesta: The Crimson Badge is yours. The shrine path is open.',
        'Vesta: Kai waits at the top. Whatever the guardian decides, come back and tell me.',
      ])
      return
    }
    const def = TRAINERS.leader_vesta
    this.game.say([def.intro], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer: def,
        onEnd: (result) => {
          if (result !== 'win') return
          this.setFlag('badge3')
          this.player.badges = Math.max(3, this.player.badges)
          this.player.bag.crimsonball = (this.player.bag.crimsonball ?? 0) + 5
          this.game.refresh()
          this.game.audio.sfx('badge')
          this.game.save()
          this.game.say([
            'Vesta: The forge roars its approval. You have earned the CRIMSON BADGE.',
            'Vesta: Take these five Crimson Balls. The shrine guardian respects a worthy throw.',
            'The sealed path at the top of the summit is open. Kai is already waiting.',
          ])
        },
      })
    })
  }

  private rivalSummitScript() {
    if (!this.flag('got_starter')) {
      this.game.say(['Kai: No starter, no final battle. Even the shrine knows that.'])
      return
    }
    if (this.flag('beat_rival_final')) {
      this.game.say([
        'Kai: The guardian is yours to face. I will be at the lodge.',
        'Kai: When you are done, find me. I want a rematch that actually counts.',
      ])
      return
    }
    if (this.player.badges < 3) {
      this.game.say(['Kai: Vesta holds the Crimson Badge. The shrine will not open until you beat her.'])
      return
    }
    const trainer = finalRival(this.player.starter ?? 'emberling')
    this.game.say([trainer.intro], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer,
        onEnd: (result) => {
          if (result !== 'win') return
          this.setFlag('beat_rival_final')
          this.game.healParty()
          this.game.audio.sfx('heal')
          this.game.save()
          this.game.say([
            'Kai: ...You are the better trainer. The summit is yours.',
            'Kai: Go on. The shrine is open, and the guardian is waiting.',
            'Kai: I will be at the lodge when you come back down.',
          ])
        },
      })
    })
  }

  private legendaryScript() {
    if (this.flag('legendary_done')) {
      this.game.say(['The altar is cool and quiet. A single crimson feather rests on the stone.'])
      return
    }
    if (this.player.badges < 3) {
      this.game.say(['The guardian sleeps. The shrine will not answer a trainer without the Crimson Badge.'])
      return
    }
    this.game.say(
      [
        'Pyravane: The crimson guardian opens one golden eye.',
        'Pyravane: Heat rolls off its wings. This is the shrine\'s final trial.',
      ],
      () => {
        this.game.startBattle({
          kind: 'wild',
          wild: { species: 'pyravane', level: 32 },
          onEnd: (result) => {
            if (result === 'catch') {
              this.setFlag('legendary_done')
              this.setFlag('ending_seen')
              this.game.audio.playJingle('victory', 2.6, 'ending')
              this.game.save()
              this.game.say(
                [
                  'The shrine fire steadies. Pyravane has chosen its new trainer.',
                  'The Crimson Summit is at peace. A new chapter begins.',
                ],
                () => this.game.push(new EndingScene(this.game)),
              )
            } else if (result === 'win') {
              this.game.say([
                'Pyravane scatters into embers and sinks back into the altar.',
                'The shrine whispers: it will rekindle. Return with a Crimson Ball.',
              ])
            }
          },
        })
      },
    )
  }

  private dailyScoutScript() {
    const p = this.player
    const day = dayKey()
    const rare = dailyRare(day)
    const gift = dailyGift(day)
    const sighting = `${variantLabel(rare.species, rare.variant)} on ${rare.mapName}`

    if (p.dailyClaimed === day) {
      this.game.say([
        `Scout: Today's sighting is a ${sighting}.`,
        `Scout: You already collected today's gift. Streak: ${p.dailyStreak} day${p.dailyStreak === 1 ? '' : 's'}.`,
        'Scout: Come back tomorrow. The world rolls a new sighting at midnight UTC.',
      ])
      return
    }

    const streak = nextDailyStreak(p.dailyClaimed, p.dailyStreak, day)
    p.dailyClaimed = day
    p.dailyStreak = streak
    p.money += gift.money
    p.bag[gift.item] = (p.bag[gift.item] ?? 0) + gift.count
    this.game.save()
    this.game.refresh()
    this.game.audio.sfx('level')
    this.game.say([
      `Scout: Today's rare sighting is a ${sighting}.`,
      'Scout: Variants keep their usual strengths, but their colours are one of a kind.',
      `Scout: Daily gift: $${gift.money} and ${gift.count} ${ITEMS[gift.item].name}.`,
      `Scout: Streak: ${streak} day${streak === 1 ? '' : 's'}. Miss a day and it starts again.`,
    ])
  }

  private shardKeeperScript(index: 1 | 2 | 3) {
    const p = this.player
    const flag = `storm_shard_${index}`
    if (!this.flag('legendary_done')) {
      this.game.say([
        'Keeper: The storm above the summit is still wild.',
        'Keeper: Calm the Crimson guardian first. The shards will answer a summit champion.',
      ])
      return
    }
    if (this.flag(flag)) {
      this.game.say(['Keeper: Your storm shard is already humming. Keep it close.'])
      return
    }
    p.flags[flag] = true
    const shards = [1, 2, 3].filter((n) => this.flag(`storm_shard_${n}`)).length
    if (shards === 3) p.flags.storm_ready = true
    this.game.save()
    this.game.refresh()
    this.game.audio.sfx('badge')
    if (shards === 3) {
      this.game.say([
        'Keeper: Then the third shard is yours. Take it.',
        'The three shards resonate in your pack. Lightning walks the Crimson Summit.',
        'The storm gate on the summit walkway has opened. The Storm Spire is waiting.',
      ])
      return
    }
    this.game.say([
      'Keeper: The summit champion. I have kept this shard for a day like this.',
      `You received a Storm Shard! ${shards}/3 are now yours.`,
      shards === 1
        ? 'Keeper: The other keepers watch Routes 2 and 3.'
        : 'Keeper: One more keeper remains on the route you have not visited.',
    ])
  }

  private wardenElowenScript() {
    if (!this.flag('legendary_done')) {
      this.game.say([
        'Elowen: I watch the storm above the summit. It has been restless since the shrine woke.',
        'Elowen: Calm Pyravane, and the storm may recognize you.',
      ])
      return
    }
    if (this.flag('storm_done')) {
      this.game.say([
        'Elowen: Aurelion has chosen you. The storm above the summit is finally quiet.',
        'Elowen: First Pyravane, now the crowned thunder. The old stories did not expect two guardians.',
      ])
      return
    }
    if (this.flag('storm_ready')) {
      this.game.say([
        'Elowen: The three shards are singing. The storm gate on the west walkway is open.',
        'Elowen: Aurelion waits at the top of the Storm Spire. Bring Apex Balls and a steady hand.',
      ])
      return
    }
    const shards = [1, 2, 3].filter((n) => this.flag(`storm_shard_${n}`)).length
    this.game.say([
      `Elowen: The Storm Spire answers three shards. You carry ${shards}/3.`,
      'Elowen: Their keepers wait on Routes 1, 2 and 3. Each will test a summit champion.',
      'Elowen: When all three sing together, the gate on the west walkway will open.',
    ])
  }

  private legendaryStormScript() {
    if (this.flag('storm_done')) {
      this.game.say(['The altar is cool. A single blue feather floats above it, crackling softly.'])
      return
    }
    if (!this.flag('storm_ready')) {
      this.game.say(['The altar is dark. Three storm shards must be set before the spire will answer.'])
      return
    }
    this.game.say(
      [
        'Aurelion: The crowned thunder opens one golden eye.',
        'Aurelion: The shards burn in your pack. The spire has accepted your challenge.',
      ],
      () => {
        this.game.startBattle({
          kind: 'wild',
          wild: { species: 'aurelion', level: 40 },
          onEnd: (result) => {
            if (result === 'catch') {
              this.setFlag('storm_done')
              this.player.bp += 20
              this.player.bag.apexball = (this.player.bag.apexball ?? 0) + 1
              this.game.audio.sfx('badge')
              this.game.save()
              this.game.say([
                'The storm folds its wings. Aurelion has chosen its new trainer.',
                'The Storm Spire falls silent. You earned 20 BP and an Apex Ball.',
                'Elowen will want to hear about this. So will the Battle Frontier.',
              ])
            } else if (result === 'win') {
              this.game.say([
                'Aurelion scatters into sparks and reforms above the altar.',
                'The spire whispers: the storm will gather again. Return with an Apex Ball.',
              ])
            }
          },
        })
      },
    )
  }

  private elderSummitScript() {
    if (this.flag('legendary_done')) {
      this.game.say([
        'Elder: The shrine fire has not been this calm in a hundred winters.',
        'Elder: Pyravane chose well. Stay as long as you like, champion.',
      ])
      return
    }
    if (!this.flag('got_crimson_balls')) {
      this.setFlag('got_crimson_balls')
      this.player.bag.crimsonball = (this.player.bag.crimsonball ?? 0) + 5
      this.game.save()
      this.game.say(
        [
          'Elder: So Vesta sent you up. The shrine guardian is no ordinary wild beast.',
          'Elder: Take these five Crimson Balls. A strong bond and a true throw may calm it.',
          'Elder: The guardian waits beyond the sealed path at the summit\'s crown.',
        ],
        () => this.game.say(['You received five Crimson Balls!']),
      )
      return
    }
    this.game.say([
      'Elder: Pyravane has guarded the shrine since the first ember.',
      'Elder: Weaken it, then throw a Crimson Ball. If it refuses, the fire will let you try again.',
      'Elder: The mart east of here also stocks Crimson Balls, if you need more.',
    ])
  }

  private frontierReceptionScript() {
    const p = this.player
    if (!this.flag('legendary_done')) {
      this.game.say([
        'Receptionist: The Battle Frontier opens only to the champion of the Crimson Summit.',
        'Receptionist: Calm the shrine guardian, then take the ferry from Tidehollow.',
      ])
      return
    }
    const streak = p.frontierStreak
    const boss = isFrontierBoss(streak)
    const brain = nextFrontierBrain(streak)
    const rank = frontierRank(streak)
    const lines = [
      'Receptionist: Welcome to the Battle Frontier.',
      `Receptionist: ${rank.name} rank · Streak ${streak} · Best ${p.frontierBest} · ${p.bp} BP.`,
    ]
    if (boss) {
      lines.push(
        `Receptionist: Your next match is a Brain battle. ${brain.name}, ${frontierBossTitle(brain, streak)}, is waiting.`,
      )
    } else {
      lines.push('Receptionist: Win to extend your streak. A loss resets it to zero.')
    }
    if (frontierIsEndless(streak)) {
      lines.push('Receptionist: Endless mode is active. The tower no longer caps a challenger\'s level.')
    }
    this.game.say(lines, () => {
      this.game.choose(
        'Battle Frontier',
        ['Own team', 'Rental team', 'Records', 'Leave'],
        (pick) => {
          if (pick === 0) this.startFrontierBattle()
          else if (pick === 1) this.chooseFrontierRental()
          else if (pick === 2) this.frontierRecords()
        },
        true,
      )
    })
  }

  private chooseFrontierRental() {
    this.game.choose(
      'Choose a rental team',
      RENTAL_TEAMS.map((team) => team.name),
      (pick) => {
        const team = RENTAL_TEAMS[pick] ?? RENTAL_TEAMS[0]
        const names = team.party.map((member) => SPECIES[member.species].name).join(', ')
        this.game.say([`Receptionist: ${team.name}. ${team.desc}`, `Receptionist: Your rental team is ${names}.`], () =>
          this.startFrontierBattle(team.id),
        )
      },
      true,
    )
  }

  private startFrontierBattle(rentalId?: string) {
    const p = this.player
    if (!rentalId && p.party.length === 0) {
      this.game.say(['Receptionist: You need at least one beast before you can challenge the tower.'])
      return
    }
    const streak = p.frontierStreak
    const boss = isFrontierBoss(streak)
    const brain = boss ? nextFrontierBrain(streak) : undefined
    const reward = frontierReward(streak, boss)
    const trainer = frontierOpponent(streak, this.game.rng)
    const realParty = p.party
    let rentalTeam: Monster[] | undefined
    if (rentalId) {
      rentalTeam = createRentalTeam(rentalId, frontierRentalLevel(streak))
      p.party = rentalTeam
    } else {
      this.game.healParty()
    }
    this.game.refresh()
    const lead = rentalId ? 'Receptionist: Your rental team is ready. Good luck.' : 'Receptionist: Your team is healed. Good luck.'
    this.game.say([lead], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer,
        noBlackout: true,
        music: boss ? 'frontier_boss' : 'battle',
        onEnd: (result) => {
          if (rentalTeam) p.party = realParty
          if (result === 'win') {
            p.frontierStreak += 1
            p.frontierBest = Math.max(p.frontierBest, p.frontierStreak)
            p.bp += reward
            let bonus = 0
            let apex = false
            if (brain) {
              const flag = `frontier_brain_${brain.id}`
              if (!p.flags[flag]) {
                p.flags[flag] = true
                bonus = brain.firstClearBp
                p.bp += bonus
              }
              if (!p.flags.frontier_apex_gift) {
                p.flags.frontier_apex_gift = true
                p.bag.apexball = (p.bag.apexball ?? 0) + 1
                apex = true
              }
            }
            this.game.healParty()
            this.game.refresh()
            this.game.save()
            const lines = [
              trainer.defeat,
              `You earned ${reward} BP!`,
              `${frontierRank(p.frontierStreak).name} rank · Streak ${p.frontierStreak} · Best ${p.frontierBest} · ${p.bp} BP.`,
            ]
            if (bonus > 0 && brain) lines.push(`${brain.name}'s first-clear bonus: ${bonus} BP.`)
            if (apex) lines.push('The Frontier awards you an Apex Ball!')
            if (boss) lines.push('A new seal glows on the frontier gate.')
            this.game.say(lines)
          } else if (result === 'lose') {
            const run = p.frontierStreak
            p.frontierStreak = 0
            p.frontierBest = Math.max(p.frontierBest, run)
            this.game.healParty()
            this.game.refresh()
            this.game.save()
            this.game.say([
              `Your streak ends at ${run} win${run === 1 ? '' : 's'}.`,
              `Best streak: ${p.frontierBest} · ${frontierRank(p.frontierBest).name} rank.`,
              frontierIsEndless(run)
                ? 'The endless landing waits. Climb back up when you are ready.'
                : 'The tower will be ready when you are.',
            ])
          }
        },
      })
    })
  }

  private frontierRecords() {
    const p = this.player
    const won = FRONTIER_BRAINS.filter((brain) => p.flags[`frontier_brain_${brain.id}`])
    const seals = won.length > 0 ? won.map((brain) => brain.name).join(', ') : 'none yet'
    const rank = frontierRank(p.frontierBest)
    this.game.say([
      `Receptionist: Best streak ${p.frontierBest} · ${rank.name} rank. Battle Points ${p.bp}.`,
      `Receptionist: Brain seals earned: ${seals}.`,
      'Receptionist: Every seventh win brings a Frontier Brain. First wins pay a BP bonus.',
      frontierIsEndless(p.frontierBest)
        ? 'Receptionist: Past 21 wins the tower enters Endless mode. Levels keep climbing to the cap.'
        : 'Receptionist: Reach 21 wins to unlock Endless mode and the higher ranks.',
    ])
  }

  private frontierGuideScript() {
    if (!this.flag('legendary_done')) {
      this.game.say(['Guide: Only a summit champion may ride the ferry to Cinder Cay.'])
      return
    }
    if (this.player.frontierBest === 0) {
      this.game.say([
        'Guide: The tower rewards consistency. Win, and your streak grows.',
        'Guide: Every seventh win is a Frontier Brain. Beat one for a BP bonus and a seal.',
        'Guide: Rent a team at the counter if yours needs a rest.',
      ])
      return
    }
    const endless = frontierIsEndless(this.player.frontierBest)
    this.game.say([
      `Guide: Best streak ${this.player.frontierBest} · ${frontierRank(this.player.frontierBest).name} rank. The Brains are watching.`,
      endless
        ? 'Guide: You have reached the endless landings. The tower keeps scaling past the old ceiling.'
        : 'Guide: Reach 21 wins to unlock Endless mode. The Brains return stronger after that.',
      'Guide: Spend BP at the exchange counter. Apex Balls are the top prize.',
    ])
  }

  private ferrySailorScript() {
    if (!this.flag('legendary_done')) {
      this.game.say(['Sailor: The ferry to Cinder Cay only runs for the champion of the Crimson Summit.'])
      return
    }
    this.game.say([
      'Sailor: Cinder Cay is a short ride east. Step onto the pier whenever you are ready.',
      'Sailor: The Battle Frontier is open. Win streaks, Brain battles and BP await.',
    ])
  }

  private rivalRoute3Script() {
    if (!this.flag('got_starter')) {
      this.game.say(['Kai: No starter, no rival battle. That is the rule.'])
      return
    }
    if (this.flag('beat_rival3')) {
      this.game.say(['Kai: Next time I will be the one standing at the summit.'])
      return
    }
    if (this.player.badges < 2) {
      this.game.say(['Kai: Lumen first. Then come find me on Route 3.'])
      return
    }
    const counter = starterCounter(this.player.starter ?? 'emberling')
    const evolved: Record<string, string> = {
      aquapup: 'tidehowl',
      leafling: 'titanbud',
      emberling: 'cindermaw',
    }
    const ace = evolved[counter] ?? counter
    const trainer: TrainerDef = {
      id: 'rival_route3',
      name: 'Kai',
      cls: 'Rival',
      money: 1200,
      intro: 'Kai: Two badges. Good. Now show me the team that earned them!',
      defeat: 'Kai: ...Fine. You are stronger. For now.',
      party: [
        { species: ace, level: 22 },
        { species: 'galecrest', level: 20 },
      ],
    }
    this.game.say([trainer.intro], () => {
      this.game.startBattle({
        kind: 'trainer',
        trainer,
        onEnd: (result) => {
          if (result !== 'win') return
          this.setFlag('beat_rival3')
          this.game.say([
            'Kai: The summit is yours to find. I will catch up.',
            'Kai: Do not think this means I am done with you.',
          ])
        },
      })
    })
  }

  render(ctx: CanvasRenderingContext2D) {
    const mapPxW = this.map.rows[0].length * TILE
    const mapPxH = this.map.rows.length * TILE
    const playerX = Math.round(this.playerPixelX())
    const playerY = Math.round(this.playerPixelY())
    let camX = playerX + 8 - 80
    let camY = playerY + 8 - 72
    camX = Math.max(0, Math.min(camX, mapPxW - 160))
    camY = Math.max(0, Math.min(camY, mapPxH - 144))
    if (mapPxW <= 160) camX = (mapPxW - 160) / 2
    if (mapPxH <= 144) camY = (mapPxH - 144) / 2
    // Whole-pixel camera keeps the baked layer and sprites crisp and aligned.
    camX = Math.round(camX)
    camY = Math.round(camY)

    const layer = mapLayer(this.map)
    const sx = Math.max(0, camX)
    const sy = Math.max(0, camY)
    const sw = Math.min(SCREEN_W, layer.width - sx)
    const sh = Math.min(SCREEN_H, layer.height - sy)
    if (sw > 0 && sh > 0) {
      ctx.drawImage(layer, sx, sy, sw, sh, sx - camX, sy - camY, sw, sh)
    }

    // Only animated tiles need redrawing on top of the baked layer.
    const startX = Math.floor(camX / TILE)
    const startY = Math.floor(camY / TILE)
    const indoor = Boolean(this.map.indoor)
    for (let ty = startY; ty <= startY + 9; ty++) {
      for (let tx = startX; tx <= startX + 10; tx++) {
        const ch = this.map.rows[ty]?.[tx]
        if (ch === undefined || !animatedTile(ch)) continue
        const bx = tx * TILE - camX
        const by = ty * TILE - camY
        drawTile(ctx, ch, bx, by, tx, ty, this.game.time, indoor, this.map.rows[ty + 1]?.[tx])
      }
    }

    type Entity = { y: number; draw: () => void }
    const entities: Entity[] = []
    for (const npc of this.map.npcs ?? []) {
      if (this.hidden(npc.hideFlag)) continue
      entities.push({
        y: npc.y * TILE,
        draw: () => {
          const look = LOOKS[npc.look] ?? LOOKS.man
          drawPerson(ctx, npc.x * TILE - camX, npc.y * TILE - camY, npc.dir, 0, look)
        },
      })
    }
    for (const beast of this.map.beasts ?? []) {
      if (this.hidden(beast.hideFlag)) continue
      entities.push({
        y: beast.y * TILE,
        draw: () => {
          drawMonster(ctx, beast.species, beast.x * TILE - camX - 4, beast.y * TILE - camY - 8, 1, false)
        },
      })
    }
    entities.push({
      y: this.playerPixelY(),
      draw: () => {
        drawPerson(ctx, playerX - camX, playerY - camY, this.dir, this.frame, LOOKS.player)
        if (isTallGrass(this.map.rows[this.y]?.[this.x])) {
          const sx = playerX - camX
          const sy = playerY - camY
          ctx.fillStyle = COLORS.tallGrass
          ctx.fillRect(sx + 2, sy + 10, 2, 6)
          ctx.fillRect(sx + 6, sy + 9, 2, 7)
          ctx.fillRect(sx + 11, sy + 10, 2, 6)
          ctx.fillStyle = COLORS.tallGrassLight
          ctx.fillRect(sx + 2, sy + 10, 2, 2)
          ctx.fillRect(sx + 6, sy + 9, 2, 2)
          ctx.fillRect(sx + 11, sy + 10, 2, 2)
        }
      },
    })
    entities.sort((a, b) => a.y - b.y)
    for (const e of entities) e.draw()

    if (this.map.indoor) {
      ctx.fillStyle = 'rgba(20,16,24,0.06)'
      ctx.fillRect(0, 0, 160, 16)
    }

    // map label
    if (this.cooldown > 0.1) {
      panel(ctx, 4, 4, 78, 16)
      text(ctx, this.map.name, 9, 8, COLORS.ink, 8)
    }
  }

  private playerPixelX(): number {
    if (!this.moving) return this.x * TILE
    const t = Math.min(1, this.moving.t)
    return (this.moving.fromX + (this.moving.toX - this.moving.fromX) * t) * TILE
  }

  private playerPixelY(): number {
    if (!this.moving) return this.y * TILE
    const t = Math.min(1, this.moving.t)
    return (this.moving.fromY + (this.moving.toY - this.moving.fromY) * t) * TILE
  }
}
