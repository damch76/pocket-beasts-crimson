import type { TraitId } from '../types'

export interface TraitDef {
  name: string
  desc: string
}

/** Battle abilities. Keep the ids in sync with the TraitId union. */
export const TRAITS: Record<TraitId, TraitDef> = {
  blaze: { name: 'Blaze', desc: 'Fire moves surge at low HP.' },
  torrent: { name: 'Torrent', desc: 'Water moves surge at low HP.' },
  overgrow: { name: 'Overgrow', desc: 'Grass moves surge at low HP.' },
  static: { name: 'Static', desc: 'Contact may paralyze the foe.' },
  sturdy: { name: 'Sturdy', desc: 'Survives a KO hit at full HP.' },
  swift: { name: 'Swift', desc: 'Quick reflexes; moves first more.' },
  guts: { name: 'Guts', desc: 'Stronger physical hits when statused.' },
  shed_skin: { name: 'Shed Skin', desc: 'May shed a status each turn.' },
  intimidate: { name: 'Intimidate', desc: 'Lowers foe Attack on entry.' },
}

export const TRAIT_IDS = Object.keys(TRAITS) as TraitId[]
