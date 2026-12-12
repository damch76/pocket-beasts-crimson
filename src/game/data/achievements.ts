import { FRONTIER_BRAINS } from './frontier'
import { caughtCount, grantReward, SPECIES_ORDER, type RewardBundle } from './journal'
import { FIELD_REQUESTS } from './requests'
import { SPECIES } from './species'
import type { PlayerState } from '../types'

export type AchievementCategory = 'TRAINER' | 'STORY' | 'JOURNAL' | 'REQUESTS' | 'FRONTIER'

export interface Achievement {
  id: string
  title: string
  desc: string
  category: AchievementCategory
  reward: RewardBundle
  check: (player: PlayerState) => boolean
}

const REMATCH_FLAGS = ['beat_leader_flint_rematch', 'beat_leader_lumen_rematch', 'beat_leader_vesta_rematch']

/**
 * Trainer Card medals. The conditions are derived from live player state, so an
 * achievement turns READY as soon as its feat is done and its reward can be
 * collected once from the card.
 */
export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_partner',
    title: 'First Partner',
    desc: 'Choose a starter beast from Prof. Alder.',
    category: 'TRAINER',
    reward: { money: 200 },
    check: (player) => Boolean(player.flags.got_starter),
  },
  {
    id: 'first_catch',
    title: 'First Catch',
    desc: 'Catch your first wild beast.',
    category: 'TRAINER',
    reward: { items: { ball: 5 } },
    check: (player) => caughtCount(player) >= 1,
  },
  {
    id: 'team_six',
    title: 'Full Roster',
    desc: 'Carry six beasts on the team at once.',
    category: 'TRAINER',
    reward: { items: { greatball: 3 } },
    check: (player) => player.party.length >= 6,
  },
  {
    id: 'six_types',
    title: 'Balanced Team',
    desc: 'Have six different types on the team at once.',
    category: 'TRAINER',
    reward: { money: 600 },
    check: (player) => {
      const types = new Set(player.party.flatMap((mon) => SPECIES[mon.species]?.types ?? []))
      return types.size >= 6
    },
  },
  {
    id: 'rival_first',
    title: 'Rival Rout',
    desc: 'Win your first battle against Kai.',
    category: 'STORY',
    reward: { money: 400 },
    check: (player) => Boolean(player.flags.beat_rival),
  },
  {
    id: 'first_badge',
    title: 'First Badge',
    desc: 'Earn the Ember Badge from Flint.',
    category: 'STORY',
    reward: { money: 500 },
    check: (player) => player.badges >= 1,
  },
  {
    id: 'second_badge',
    title: 'Volt Badge',
    desc: 'Earn the Volt Badge from Lumen.',
    category: 'STORY',
    reward: { items: { superpotion: 5 } },
    check: (player) => player.badges >= 2,
  },
  {
    id: 'third_badge',
    title: 'Crimson Badge',
    desc: 'Earn the Crimson Badge from Vesta.',
    category: 'STORY',
    reward: { items: { crimsonball: 3 } },
    check: (player) => player.badges >= 3,
  },
  {
    id: 'rival_final',
    title: 'Summit Rival',
    desc: 'Beat Kai at the crown of the Crimson Summit.',
    category: 'STORY',
    reward: { money: 1500 },
    check: (player) => Boolean(player.flags.beat_rival_final),
  },
  {
    id: 'shrine_champion',
    title: 'Shrine Champion',
    desc: 'Calm Pyravane and finish the Crimson trial.',
    category: 'STORY',
    reward: { bp: 10 },
    check: (player) => Boolean(player.flags.legendary_done),
  },
  {
    id: 'storm_crowned',
    title: 'Storm Crowned',
    desc: 'Gather the three storm shards and calm Aurelion at the Storm Spire.',
    category: 'STORY',
    reward: { bp: 20, items: { apexball: 1 } },
    check: (player) => Boolean(player.flags.storm_done),
  },
  {
    id: 'journal_5',
    title: 'Field Notes',
    desc: 'Record five different species in the journal.',
    category: 'JOURNAL',
    reward: { money: 500 },
    check: (player) => caughtCount(player) >= 5,
  },
  {
    id: 'journal_10',
    title: 'Regional Survey',
    desc: 'Record ten different species in the journal.',
    category: 'JOURNAL',
    reward: { money: 1000 },
    check: (player) => caughtCount(player) >= 10,
  },
  {
    id: 'journal_18',
    title: 'Deep Ledger',
    desc: 'Record eighteen different species in the journal.',
    category: 'JOURNAL',
    reward: { money: 2000 },
    check: (player) => caughtCount(player) >= 18,
  },
  {
    id: 'journal_full',
    title: 'Full Compendium',
    desc: 'Record every species in the region.',
    category: 'JOURNAL',
    reward: { money: 4000 },
    check: (player) => caughtCount(player) >= SPECIES_ORDER.length,
  },
  {
    id: 'variant_hunter',
    title: 'Rare Palette',
    desc: 'Catch a daily rare variant.',
    category: 'JOURNAL',
    reward: { money: 800, items: { greatball: 3 } },
    check: (player) => player.variantsCaught.length >= 1,
  },
  {
    id: 'daily_devotee',
    title: 'Daily Regular',
    desc: 'Collect the Willow Town daily gift three days in a row.',
    category: 'REQUESTS',
    reward: { bp: 10, items: { ultraball: 3 } },
    check: (player) => player.dailyStreak >= 3,
  },
  {
    id: 'requests_4',
    title: 'Field Hand',
    desc: 'Complete four requests from the town boards.',
    category: 'REQUESTS',
    reward: { money: 1000 },
    check: (player) => player.requestsDone.length >= 4,
  },
  {
    id: 'requests_all',
    title: 'Board Regular',
    desc: 'Complete every request on the town boards.',
    category: 'REQUESTS',
    reward: { bp: 20, items: { apexball: 1 } },
    check: (player) => player.requestsDone.length >= FIELD_REQUESTS.length,
  },
  {
    id: 'frontier_first',
    title: 'Tower Debut',
    desc: 'Win a Battle Frontier match.',
    category: 'FRONTIER',
    reward: { bp: 5 },
    check: (player) => player.frontierBest >= 1,
  },
  {
    id: 'frontier_10',
    title: 'Tower Veteran',
    desc: 'Reach a ten-win Battle Frontier streak.',
    category: 'FRONTIER',
    reward: { bp: 10 },
    check: (player) => player.frontierBest >= 10,
  },
  {
    id: 'frontier_endless',
    title: 'Endless Landing',
    desc: 'Reach a 21-win Battle Frontier streak and unlock Endless mode.',
    category: 'FRONTIER',
    reward: { bp: 25, items: { apexball: 1 } },
    check: (player) => player.frontierBest >= 21,
  },
  {
    id: 'brain_seals',
    title: 'Three Seals',
    desc: 'Defeat all three Frontier Brains.',
    category: 'FRONTIER',
    reward: { bp: 15, items: { apexball: 1 } },
    check: (player) => FRONTIER_BRAINS.every((brain) => player.flags[`frontier_brain_${brain.id}`]),
  },
  {
    id: 'rematch_round',
    title: 'Rematch Round',
    desc: 'Beat Flint, Lumen and Vesta in their post-game rematches.',
    category: 'FRONTIER',
    reward: { bp: 10 },
    check: (player) => REMATCH_FLAGS.every((flag) => player.flags[flag]),
  },
]

export const ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((entry) => entry.id))

export interface CardRank {
  name: string
  min: number
  color: string
}

export const CARD_RANKS: CardRank[] = [
  { name: 'ROOKIE', min: 0, color: '#8a7f76' },
  { name: 'BRONZE', min: 5, color: '#b06a3a' },
  { name: 'SILVER', min: 10, color: '#7f93a8' },
  { name: 'GOLD', min: 15, color: '#d8a838' },
  { name: 'CRIMSON', min: 20, color: '#d94848' },
]

export type AchievementStatus = 'claimed' | 'ready' | 'locked'

export function achievementCount(player: PlayerState): number {
  const owned = new Set(player.achievements ?? [])
  return ACHIEVEMENTS.filter((entry) => owned.has(entry.id)).length
}

export function cardRank(claimed: number): CardRank {
  let rank = CARD_RANKS[0]
  for (const entry of CARD_RANKS) {
    if (claimed >= entry.min) rank = entry
  }
  return rank
}

export function achievementStatus(player: PlayerState, achievement: Achievement): AchievementStatus {
  if ((player.achievements ?? []).includes(achievement.id)) return 'claimed'
  return achievement.check(player) ? 'ready' : 'locked'
}

export function claimAchievement(player: PlayerState, id: string): Achievement | null {
  const achievement = ACHIEVEMENTS.find((entry) => entry.id === id)
  if (!achievement || achievementStatus(player, achievement) !== 'ready') return null
  grantReward(player, achievement.reward)
  player.achievements.push(achievement.id)
  return achievement
}
