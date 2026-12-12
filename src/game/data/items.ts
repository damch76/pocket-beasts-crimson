import type { ItemDef, ItemId } from '../types'

export const ITEMS: Record<ItemId, ItemDef> = {
  potion: { id: 'potion', name: 'Potion', price: 200, kind: 'heal', amount: 20, desc: 'Restores 20 HP to one beast.' },
  superpotion: { id: 'superpotion', name: 'Super Potion', price: 500, kind: 'heal', amount: 50, desc: 'Restores 50 HP to one beast.' },
  hyperpotion: { id: 'hyperpotion', name: 'Hyper Potion', price: 1200, kind: 'heal', amount: 120, desc: 'Restores 120 HP to one beast.' },
  antidote: { id: 'antidote', name: 'Antidote', price: 150, kind: 'cure', desc: 'Cures poison and bad poison.' },
  fullheal: { id: 'fullheal', name: 'Full Heal', price: 400, kind: 'cure', desc: 'Cures any status condition.' },
  ball: { id: 'ball', name: 'Pocket Ball', price: 200, kind: 'ball', bonus: 1, desc: 'A capsule for catching wild beasts.' },
  greatball: { id: 'greatball', name: 'Great Ball', price: 500, kind: 'ball', bonus: 1.6, desc: 'A better ball with a higher rate.' },
  ultraball: { id: 'ultraball', name: 'Ultra Ball', price: 1000, kind: 'ball', bonus: 2.2, desc: 'A high-performance catching ball.' },
  crimsonball: {
    id: 'crimsonball',
    name: 'Crimson Ball',
    price: 1500,
    kind: 'ball',
    bonus: 6,
    desc: 'A shrine-forged ball for the Crimson trial.',
  },
  apexball: {
    id: 'apexball',
    name: 'Apex Ball',
    price: 3000,
    kind: 'ball',
    bonus: 8,
    desc: 'A Frontier trophy ball with an extraordinary catch rate.',
  },
}

export const SHOP_STOCK_WILLOW: ItemId[] = ['potion', 'antidote', 'ball']

export const SHOP_STOCK_EMBER: ItemId[] = [
  'potion',
  'superpotion',
  'antidote',
  'fullheal',
  'ball',
  'greatball',
]

export const SHOP_STOCK_TIDE: ItemId[] = [
  'potion',
  'superpotion',
  'hyperpotion',
  'antidote',
  'fullheal',
  'ball',
  'greatball',
  'ultraball',
]

export const SHOP_STOCK_SUMMIT: ItemId[] = [...SHOP_STOCK_TIDE, 'crimsonball']

/** Every item that can appear in a shop, used by content validation. */
export const SHOP_STOCK: ItemId[] = [...SHOP_STOCK_SUMMIT, 'apexball']

export const START_BAG: Partial<Record<ItemId, number>> = {
  potion: 5,
  ball: 5,
}
