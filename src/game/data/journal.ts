import { HELD_ITEMS } from './heldItems'
import { ITEMS } from './items'
import { MAPS } from './maps'
import { SPECIES, STARTERS } from './species'
import type { HeldItemId, ItemId, PlayerState } from '../types'

/** Dex order follows the species table so the journal and the save stay in sync. */
export const SPECIES_ORDER = Object.keys(SPECIES)

export interface RewardBundle {
  money?: number
  bp?: number
  items?: Partial<Record<ItemId, number>>
  heldItems?: Partial<Record<HeldItemId, number>>
}

export interface JournalMilestone {
  id: string
  caught: number
  title: string
  desc: string
  reward: RewardBundle
}

/** Journal completion goals. Thresholds count unique, valid species. */
export const JOURNAL_MILESTONES: JournalMilestone[] = [
  {
    id: 'field_notes',
    caught: 5,
    title: 'Field Notes',
    desc: 'Record five different species.',
    reward: { items: { greatball: 3 }, bp: 5 },
  },
  {
    id: 'regional_survey',
    caught: 10,
    title: 'Regional Survey',
    desc: 'Record ten different species.',
    reward: { items: { ultraball: 5 }, bp: 10 },
  },
  {
    id: 'deep_ledger',
    caught: 18,
    title: 'Deep Ledger',
    desc: 'Record eighteen different species.',
    reward: { items: { apexball: 1 }, bp: 15 },
  },
  {
    id: 'crimson_compendium',
    caught: SPECIES_ORDER.length,
    title: 'Full Compendium',
    desc: `Record all ${SPECIES_ORDER.length} species.`,
    reward: { items: { crimsonball: 3 }, bp: 30 },
  },
]

export function caughtCount(player: PlayerState): number {
  const ids = new Set(player.caught.filter((id) => Boolean(SPECIES[id])))
  return ids.size
}

export function speciesNumber(id: string): number {
  const index = SPECIES_ORDER.indexOf(id)
  return index < 0 ? 0 : index + 1
}

/** Wild and scripted habitats, in map-table order. */
export function habitatsFor(id: string): string[] {
  const names = MAPS.filter(
    (map) =>
      map.encounters?.table.some((entry) => entry.species === id) ||
      map.beasts?.some((beast) => beast.species === id),
  ).map((map) => map.name)
  if ((STARTERS as readonly string[]).includes(id)) names.unshift('Willow Lab')
  return [...new Set(names)]
}

/** The full evolution family for a species, base form first. */
export function evolutionLine(id: string): string[] {
  if (!SPECIES[id]) return []
  let base = id
  const backwards = new Set([id])
  while (true) {
    const parent = Object.values(SPECIES).find((species) => species.evolvesTo === base)
    if (!parent || backwards.has(parent.id)) break
    backwards.add(parent.id)
    base = parent.id
  }
  const line = [base]
  let current = SPECIES[base]
  while (current?.evolvesTo && SPECIES[current.evolvesTo] && !line.includes(current.evolvesTo)) {
    line.push(current.evolvesTo)
    current = SPECIES[current.evolvesTo]
  }
  return line
}

export function rewardText(reward: RewardBundle): string {
  const parts: string[] = []
  if (reward.money) parts.push(`$${reward.money}`)
  if (reward.bp) parts.push(`${reward.bp} BP`)
  for (const [id, count] of Object.entries(reward.items ?? {})) {
    if (count > 0) parts.push(`${count} ${ITEMS[id as ItemId]?.name ?? id}`)
  }
  for (const [id, count] of Object.entries(reward.heldItems ?? {})) {
    if (count > 0) parts.push(`${count} ${HELD_ITEMS[id as HeldItemId]?.name ?? id}`)
  }
  return parts.join(' · ')
}

export function grantReward(player: PlayerState, reward: RewardBundle) {
  if (reward.money) player.money += reward.money
  if (reward.bp) player.bp += reward.bp
  for (const [id, count] of Object.entries(reward.items ?? {})) {
    if (!count || count <= 0) continue
    const item = id as ItemId
    player.bag[item] = (player.bag[item] ?? 0) + count
  }
  for (const [id, count] of Object.entries(reward.heldItems ?? {})) {
    if (!count || count <= 0) continue
    const item = id as HeldItemId
    player.heldItems[item] = (player.heldItems[item] ?? 0) + count
  }
}

export type JournalStatus = 'claimed' | 'ready' | 'locked'

export function milestoneStatus(player: PlayerState, milestone: JournalMilestone): JournalStatus {
  if (player.journalClaimed.includes(milestone.id)) return 'claimed'
  return caughtCount(player) >= milestone.caught ? 'ready' : 'locked'
}

export function claimJournalMilestone(player: PlayerState, id: string): JournalMilestone | null {
  const milestone = JOURNAL_MILESTONES.find((entry) => entry.id === id)
  if (!milestone || milestoneStatus(player, milestone) !== 'ready') return null
  grantReward(player, milestone.reward)
  player.journalClaimed.push(milestone.id)
  return milestone
}
