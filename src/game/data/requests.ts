import { SPECIES } from './species'
import { caughtCount, grantReward, type RewardBundle } from './journal'
import type { PlayerState, TypeId } from '../types'

export interface FieldRequest {
  id: string
  title: string
  desc: string
  hint: string
  reward: RewardBundle
  check: (player: PlayerState) => boolean
}

function partyHasType(player: PlayerState, type: TypeId): boolean {
  return player.party.some((mon) => SPECIES[mon.species]?.types.includes(type))
}

/** Board requests, ordered roughly by when a trainer can finish them. */
export const FIELD_REQUESTS: FieldRequest[] = [
  {
    id: 'first_catch',
    title: 'First Catch',
    desc: 'A new researcher needs field data from three species.',
    hint: 'Catch 3 different species.',
    reward: { money: 200, items: { potion: 3 } },
    check: (player) => caughtCount(player) >= 3,
  },
  {
    id: 'spark_trial',
    title: 'Spark Trial',
    desc: 'The Tidehollow electricians want to study a live current.',
    hint: 'Show an Electric beast on the team.',
    reward: { money: 300, heldItems: { magnet: 1 } },
    check: (player) => partyHasType(player, 'electric'),
  },
  {
    id: 'stone_trial',
    title: 'Stone Trial',
    desc: 'A summit mason is testing which beasts can carry a load.',
    hint: 'Show a Rock beast on the team.',
    reward: { money: 300, heldItems: { hard_stone: 1 } },
    check: (player) => partyHasType(player, 'rock'),
  },
  {
    id: 'full_team',
    title: 'Full Team',
    desc: 'The route scouts need a trainer with a balanced, trained team.',
    hint: 'Have 4 beasts at Lv15 or higher.',
    reward: { money: 500, items: { greatball: 5 } },
    check: (player) => player.party.filter((mon) => mon.level >= 15).length >= 4,
  },
  {
    id: 'summit_proof',
    title: 'Summit Proof',
    desc: 'The elder wants proof that the Crimson road has a new champion.',
    hint: 'Earn all 3 badges.',
    reward: { money: 700, items: { crimsonball: 5 } },
    check: (player) => player.badges >= 3,
  },
  {
    id: 'scholar',
    title: 'Field Scholar',
    desc: 'Prof. Alder is assembling a complete regional field guide.',
    hint: 'Catch 15 different species.',
    reward: { money: 1000, items: { ultraball: 5 } },
    check: (player) => caughtCount(player) >= 15,
  },
  {
    id: 'frontier_proof',
    title: 'Frontier Proof',
    desc: 'The tower receptionist is looking for a streak worth posting.',
    hint: 'Reach a 3-win Battle Frontier streak.',
    reward: { bp: 10 },
    check: (player) => player.frontierBest >= 3,
  },
  {
    id: 'champion',
    title: "Champion's Errand",
    desc: 'The shrine keeper asks you to carry its gratitude to the frontier.',
    hint: 'Calm Pyravane at the shrine.',
    reward: { bp: 15, items: { apexball: 1 } },
    check: (player) => Boolean(player.flags.legendary_done),
  },
  {
    id: 'storm_proof',
    title: 'Storm Crown',
    desc: 'Warden Elowen needs proof that the Storm Spire has a new keeper.',
    hint: 'Gather three storm shards and calm Aurelion.',
    reward: { bp: 20, items: { apexball: 1 } },
    check: (player) => Boolean(player.flags.storm_done),
  },
  {
    id: 'variant_sighting',
    title: 'A Different Coat',
    desc: 'The daily scout is collecting reports of unusual palettes.',
    hint: 'Catch any daily rare variant.',
    reward: { money: 600, items: { ultraball: 2 } },
    check: (player) => player.variantsCaught.length >= 1,
  },
]

export type RequestStatus = 'done' | 'ready' | 'locked'

export function requestStatus(player: PlayerState, request: FieldRequest): RequestStatus {
  if (player.requestsDone.includes(request.id)) return 'done'
  return request.check(player) ? 'ready' : 'locked'
}

export function claimFieldRequest(player: PlayerState, id: string): FieldRequest | null {
  const request = FIELD_REQUESTS.find((entry) => entry.id === id)
  if (!request || requestStatus(player, request) !== 'ready') return null
  grantReward(player, request.reward)
  player.requestsDone.push(request.id)
  return request
}
