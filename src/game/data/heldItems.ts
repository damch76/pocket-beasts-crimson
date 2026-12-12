import type { HeldItemDef, HeldItemId } from '../types'

/**
 * Held items are small, permanent upgrades a beast can carry into battle.
 * Type items boost moves of one type; leftovers and berries restore HP.
 */
export const HELD_ITEMS: Record<HeldItemId, HeldItemDef> = {
  charcoal: {
    id: 'charcoal',
    name: 'Charcoal',
    price: 600,
    desc: 'Powers up Fire moves by 20%.',
    type: 'fire',
    boost: 1.2,
  },
  mystic_water: {
    id: 'mystic_water',
    name: 'Mystic Water',
    price: 600,
    desc: 'Powers up Water moves by 20%.',
    type: 'water',
    boost: 1.2,
  },
  miracle_seed: {
    id: 'miracle_seed',
    name: 'Miracle Seed',
    price: 600,
    desc: 'Powers up Grass moves by 20%.',
    type: 'grass',
    boost: 1.2,
  },
  magnet: {
    id: 'magnet',
    name: 'Magnet',
    price: 600,
    desc: 'Powers up Electric moves by 20%.',
    type: 'electric',
    boost: 1.2,
  },
  hard_stone: {
    id: 'hard_stone',
    name: 'Hard Stone',
    price: 600,
    desc: 'Powers up Rock moves by 20%.',
    type: 'rock',
    boost: 1.2,
  },
  sharp_beak: {
    id: 'sharp_beak',
    name: 'Sharp Beak',
    price: 600,
    desc: 'Powers up Flying moves by 20%.',
    type: 'flying',
    boost: 1.2,
  },
  poison_barb: {
    id: 'poison_barb',
    name: 'Poison Barb',
    price: 600,
    desc: 'Powers up Poison moves by 20%.',
    type: 'poison',
    boost: 1.2,
  },
  silver_powder: {
    id: 'silver_powder',
    name: 'Silver Powder',
    price: 600,
    desc: 'Powers up Bug moves by 20%.',
    type: 'bug',
    boost: 1.2,
  },
  soft_sand: {
    id: 'soft_sand',
    name: 'Soft Sand',
    price: 600,
    desc: 'Powers up Ground moves by 20%.',
    type: 'ground',
    boost: 1.2,
  },
  leftovers: {
    id: 'leftovers',
    name: 'Leftovers',
    price: 900,
    desc: 'Restores 1/16 HP each turn.',
    heal: 1 / 16,
  },
  sitrus_berry: {
    id: 'sitrus_berry',
    name: 'Sitrus Berry',
    price: 400,
    desc: 'Restores 1/4 HP when weak, once.',
    heal: 1 / 4,
    berry: true,
  },
}

export const HELD_ITEM_IDS = Object.keys(HELD_ITEMS) as HeldItemId[]

export const HELD_SHOP_STOCK_BASIC: HeldItemId[] = [
  'charcoal',
  'mystic_water',
  'miracle_seed',
  'magnet',
  'sitrus_berry',
]

export const HELD_SHOP_STOCK_EMBER: HeldItemId[] = [
  'charcoal',
  'mystic_water',
  'miracle_seed',
  'magnet',
  'hard_stone',
  'sharp_beak',
  'sitrus_berry',
]

export const HELD_SHOP_STOCK: HeldItemId[] = [
  'charcoal',
  'mystic_water',
  'miracle_seed',
  'magnet',
  'hard_stone',
  'sharp_beak',
  'poison_barb',
  'silver_powder',
  'soft_sand',
  'leftovers',
  'sitrus_berry',
]
