export type Dir = 'up' | 'down' | 'left' | 'right'

export type TypeId =
  | 'normal'
  | 'fire'
  | 'water'
  | 'grass'
  | 'electric'
  | 'rock'
  | 'flying'
  | 'poison'
  | 'bug'
  | 'ground'

export type StatusId = 'psn' | 'tox' | 'par' | 'slp' | 'brn' | 'frz' | null

/** Palette variants used by the daily rare-sighting system. */
export type VariantId = 'crimson' | 'aurora' | 'shadow'

export type StatKey = 'atk' | 'def' | 'spAtk' | 'spDef' | 'spd'

export type MoveCategory = 'physical' | 'special' | 'status'

export type TraitId =
  | 'blaze'
  | 'torrent'
  | 'overgrow'
  | 'static'
  | 'sturdy'
  | 'swift'
  | 'guts'
  | 'shed_skin'
  | 'intimidate'

export type HeldItemId =
  | 'charcoal'
  | 'mystic_water'
  | 'miracle_seed'
  | 'magnet'
  | 'hard_stone'
  | 'sharp_beak'
  | 'poison_barb'
  | 'silver_powder'
  | 'soft_sand'
  | 'leftovers'
  | 'sitrus_berry'

export interface Stats {
  hp: number
  atk: number
  def: number
  spAtk: number
  spDef: number
  spd: number
}

export interface MoveDef {
  id: string
  name: string
  type: TypeId
  category: MoveCategory
  power: number
  acc: number
  pp: number
  priority?: number
  status?: Exclude<StatusId, null>
  statusChance?: number
  stat?: { target: StatKey; stages: number; self: boolean }
  statChance?: number
  drain?: number
  recoil?: number
  multiHit?: { min: number; max: number }
  heal?: number
  highCrit?: boolean
  desc: string
}

export interface MoveSlot {
  id: string
  pp: number
  maxPp: number
}

export interface ArtDef {
  body: 'round' | 'tall' | 'quad' | 'bird' | 'serpent'
  feature: 'ears' | 'horn' | 'fins' | 'crest' | 'tail' | 'none'
  color: string
  accent: string
  eye: string
}

export interface SpeciesDef {
  id: string
  name: string
  types: TypeId[]
  base: Stats
  catchRate: number
  xpYield: number
  trait: TraitId
  learnset: { level: number; move: string }[]
  evolvesAt?: number
  evolvesTo?: string
  art: ArtDef
  desc: string
}

export interface Monster {
  species: string
  nickname?: string
  /** A rare palette variant caught from the daily sighting. */
  variant?: VariantId
  level: number
  xp: number
  hp: number
  maxHp: number
  atk: number
  def: number
  spAtk: number
  spDef: number
  spd: number
  moves: MoveSlot[]
  status: StatusId
  statusTurns: number
  heldItem?: HeldItemId
}

export type ItemId =
  | 'potion'
  | 'superpotion'
  | 'hyperpotion'
  | 'antidote'
  | 'fullheal'
  | 'ball'
  | 'greatball'
  | 'ultraball'
  | 'crimsonball'
  | 'apexball'

export type ItemKind = 'heal' | 'cure' | 'ball'

export interface ItemDef {
  id: ItemId
  name: string
  price: number
  kind: ItemKind
  amount?: number
  bonus?: number
  desc: string
}

export interface HeldItemDef {
  id: HeldItemId
  name: string
  price: number
  desc: string
  type?: TypeId
  boost?: number
  heal?: number
  berry?: boolean
}

export interface WarpDef {
  x: number
  y: number
  to: string
  tx: number
  ty: number
  dir?: Dir
  /** Number of badges needed before this road opens. */
  badge?: number
  /** A story flag that must be set before this road opens. */
  flag?: string
}

export interface NpcDef {
  id: string
  x: number
  y: number
  dir: Dir
  look: 'kid' | 'woman' | 'man' | 'prof' | 'nurse' | 'clerk' | 'rival' | 'leader' | 'scout' | 'hiker' | 'sailor' | 'tutor'
  name: string
  script: string
  /** Hide this person once the player has the named flag. */
  hideFlag?: string
}

/** A visible beast standing on the map, such as a shrine guardian. */
export interface MapBeastDef {
  id: string
  x: number
  y: number
  species: string
  script: string
  hideFlag?: string
}

export interface TriggerDef {
  x: number
  y: number
  script: string
}

export interface MapDef {
  id: string
  name: string
  music: string
  rows: string[]
  indoor?: boolean
  warps?: WarpDef[]
  npcs?: NpcDef[]
  beasts?: MapBeastDef[]
  triggers?: TriggerDef[]
  encounters?: {
    rate: number
    table: { species: string; min: number; max: number }[]
  }
}

export interface TrainerDef {
  id: string
  name: string
  cls: string
  money: number
  intro: string
  defeat: string
  potions?: number
  party: { species: string; level: number; heldItem?: HeldItemId }[]
}

export interface PlayerState {
  name: string
  map: string
  x: number
  y: number
  dir: Dir
  money: number
  badges: number
  party: Monster[]
  box: Monster[]
  bag: Partial<Record<ItemId, number>>
  heldItems: Partial<Record<HeldItemId, number>>
  seen: string[]
  caught: string[]
  /** Journal milestone ids whose rewards have been collected. */
  journalClaimed: string[]
  /** Field request ids that have been turned in. */
  requestsDone: string[]
  /** Trainer Card achievement ids whose rewards have been collected. */
  achievements: string[]
  flags: Record<string, boolean>
  starter?: string
  playtime: number
  /** Battle Points earned in the post-game Battle Frontier. */
  bp: number
  /** Consecutive Battle Frontier wins in the current run. */
  frontierStreak: number
  /** Best Battle Frontier streak ever reached. */
  frontierBest: number
  /** The last daily gift date (YYYY-MM-DD), or an empty string. */
  dailyClaimed: string
  /** Consecutive days the daily gift has been collected. */
  dailyStreak: number
  /** Rare variant keys caught, shaped `species:variant`. */
  variantsCaught: string[]
}

export interface GameState {
  version: number
  player: PlayerState
}

export type Btn = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start'

export interface Snapshot {
  started: boolean
  mapName: string
  party: { name: string; level: number; hp: number; maxHp: number; species: string }[]
  money: number
  badges: number
  bp: number
  muted: boolean
  playtime: number
  /** Which save-transfer dialog, if any, is open over the canvas. */
  transfer: SaveTransferMode
}

export type SaveTransferMode = 'export' | 'import' | null
