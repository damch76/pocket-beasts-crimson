import type { MoveDef, TypeId } from '../types'

export const MOVES: Record<string, MoveDef> = {
  // Normal
  tackle: { id: 'tackle', name: 'Tackle', type: 'normal', category: 'physical', power: 40, acc: 100, pp: 35, desc: 'A plain full-body charge.' },
  scratch: { id: 'scratch', name: 'Scratch', type: 'normal', category: 'physical', power: 40, acc: 100, pp: 35, desc: 'Rakes the foe with sharp claws.' },
  quick_attack: { id: 'quick_attack', name: 'Quick Attack', type: 'normal', category: 'physical', power: 40, acc: 100, pp: 30, priority: 1, desc: 'Always strikes first.' },
  bite: { id: 'bite', name: 'Bite', type: 'normal', category: 'physical', power: 55, acc: 95, pp: 25, desc: 'A hard, snapping bite.' },
  growl: { id: 'growl', name: 'Growl', type: 'normal', category: 'status', power: 0, acc: 100, pp: 40, stat: { target: 'atk', stages: -1, self: false }, desc: "Lowers the foe's Attack." },
  tail_whip: { id: 'tail_whip', name: 'Tail Whip', type: 'normal', category: 'status', power: 0, acc: 100, pp: 30, stat: { target: 'def', stages: -1, self: false }, desc: "Lowers the foe's Defense." },
  harden: { id: 'harden', name: 'Harden', type: 'normal', category: 'status', power: 0, acc: 100, pp: 30, stat: { target: 'def', stages: 1, self: true }, desc: "Raises the user's Defense." },
  headbutt: { id: 'headbutt', name: 'Headbutt', type: 'normal', category: 'physical', power: 70, acc: 100, pp: 15, desc: 'A skull-first ram.' },
  body_slam: { id: 'body_slam', name: 'Body Slam', type: 'normal', category: 'physical', power: 85, acc: 100, pp: 10, status: 'par', statusChance: 30, desc: 'A heavy slam that may paralyze.' },
  slash: { id: 'slash', name: 'Slash', type: 'normal', category: 'physical', power: 70, acc: 100, pp: 20, highCrit: true, desc: 'A fast slash with a high crit rate.' },
  focus_energy: { id: 'focus_energy', name: 'Focus Energy', type: 'normal', category: 'status', power: 0, acc: 100, pp: 15, stat: { target: 'atk', stages: 1, self: true }, desc: 'Sharpens focus, raising Attack.' },
  recover: { id: 'recover', name: 'Recover', type: 'normal', category: 'status', power: 0, acc: 100, pp: 10, heal: 0.5, desc: 'Restores half of max HP.' },
  swift: { id: 'swift', name: 'Swift', type: 'normal', category: 'special', power: 60, acc: 100, pp: 20, desc: 'Star-shaped rays that always find the foe.' },
  fury_swipes: { id: 'fury_swipes', name: 'Fury Swipes', type: 'normal', category: 'physical', power: 18, acc: 80, pp: 15, multiHit: { min: 2, max: 5 }, desc: 'Claws the foe two to five times.' },
  double_kick: { id: 'double_kick', name: 'Double Kick', type: 'normal', category: 'physical', power: 30, acc: 100, pp: 20, multiHit: { min: 2, max: 2 }, desc: 'A quick two-hit kick.' },
  take_down: { id: 'take_down', name: 'Take Down', type: 'normal', category: 'physical', power: 90, acc: 85, pp: 15, recoil: 0.25, desc: 'A reckless tackle that hurts the user.' },
  sing: { id: 'sing', name: 'Sing', type: 'normal', category: 'status', power: 0, acc: 55, pp: 15, status: 'slp', desc: 'A soothing song that may cause sleep.' },

  // Fire
  ember: { id: 'ember', name: 'Ember', type: 'fire', category: 'special', power: 45, acc: 100, pp: 25, status: 'brn', statusChance: 10, desc: 'A small burst of flame.' },
  flame_burst: { id: 'flame_burst', name: 'Flame Burst', type: 'fire', category: 'special', power: 65, acc: 95, pp: 15, desc: 'A bursting ball of fire.' },
  fire_fang: { id: 'fire_fang', name: 'Fire Fang', type: 'fire', category: 'physical', power: 65, acc: 95, pp: 15, status: 'brn', statusChance: 10, desc: 'A blazing bite that may burn.' },
  will_o_wisp: { id: 'will_o_wisp', name: 'Will-O-Wisp', type: 'fire', category: 'status', power: 0, acc: 85, pp: 15, status: 'brn', desc: 'A ghostly flame that burns.' },
  flamethrower: { id: 'flamethrower', name: 'Flamethrower', type: 'fire', category: 'special', power: 90, acc: 100, pp: 15, status: 'brn', statusChance: 10, desc: 'A torrent of searing flame.' },
  heat_wave: { id: 'heat_wave', name: 'Heat Wave', type: 'fire', category: 'special', power: 95, acc: 90, pp: 10, status: 'brn', statusChance: 10, desc: 'A blast of scorching air.' },
  fire_spin: { id: 'fire_spin', name: 'Fire Spin', type: 'fire', category: 'special', power: 35, acc: 85, pp: 15, desc: 'Traps the foe in a swirl of fire.' },

  // Water
  bubble: { id: 'bubble', name: 'Bubble', type: 'water', category: 'special', power: 40, acc: 100, pp: 30, desc: 'Sprays foamy bubbles.' },
  water_gun: { id: 'water_gun', name: 'Water Gun', type: 'water', category: 'special', power: 55, acc: 100, pp: 20, desc: 'A pressurized jet of water.' },
  aqua_jet: { id: 'aqua_jet', name: 'Aqua Jet', type: 'water', category: 'physical', power: 40, acc: 100, pp: 20, priority: 1, desc: 'A fast, watery tackle.' },
  brine: { id: 'brine', name: 'Brine', type: 'water', category: 'special', power: 65, acc: 100, pp: 10, desc: 'A stinging splash of salt water.' },
  surf: { id: 'surf', name: 'Surf', type: 'water', category: 'special', power: 90, acc: 100, pp: 15, desc: 'A huge wave crashes down.' },
  hydro_pump: { id: 'hydro_pump', name: 'Hydro Pump', type: 'water', category: 'special', power: 110, acc: 80, pp: 5, desc: 'A powerful blast of water.' },
  aqua_ring: { id: 'aqua_ring', name: 'Aqua Ring', type: 'water', category: 'status', power: 0, acc: 100, pp: 10, heal: 0.5, desc: 'A ring of water restores half HP.' },

  // Grass
  vine_whip: { id: 'vine_whip', name: 'Vine Whip', type: 'grass', category: 'physical', power: 45, acc: 100, pp: 25, desc: 'Lashes with slender vines.' },
  leaf_blade: { id: 'leaf_blade', name: 'Leaf Blade', type: 'grass', category: 'physical', power: 65, acc: 95, pp: 15, highCrit: true, desc: 'Slices with a sharp leaf.' },
  absorb: { id: 'absorb', name: 'Absorb', type: 'grass', category: 'special', power: 20, acc: 100, pp: 25, drain: 0.5, desc: 'Drains HP from the foe.' },
  mega_drain: { id: 'mega_drain', name: 'Mega Drain', type: 'grass', category: 'special', power: 40, acc: 100, pp: 15, drain: 0.5, desc: 'Drains more HP from the foe.' },
  giga_drain: { id: 'giga_drain', name: 'Giga Drain', type: 'grass', category: 'special', power: 60, acc: 100, pp: 10, drain: 0.5, desc: 'Drains a lot of HP from the foe.' },
  sleep_powder: { id: 'sleep_powder', name: 'Sleep Powder', type: 'grass', category: 'status', power: 0, acc: 75, pp: 15, status: 'slp', desc: 'Powder that puts the foe to sleep.' },
  synthesis: { id: 'synthesis', name: 'Synthesis', type: 'grass', category: 'status', power: 0, acc: 100, pp: 10, heal: 0.5, desc: 'Restores half of max HP.' },
  seed_bomb: { id: 'seed_bomb', name: 'Seed Bomb', type: 'grass', category: 'physical', power: 80, acc: 100, pp: 15, desc: 'A hard seed is hurled at the foe.' },
  petal_dance: { id: 'petal_dance', name: 'Petal Dance', type: 'grass', category: 'special', power: 90, acc: 100, pp: 10, desc: 'A storm of sharp petals.' },

  // Electric
  spark: { id: 'spark', name: 'Spark', type: 'electric', category: 'physical', power: 45, acc: 100, pp: 25, status: 'par', statusChance: 30, desc: 'A jolt that may paralyze.' },
  thunder_shock: { id: 'thunder_shock', name: 'Thunder Shock', type: 'electric', category: 'special', power: 60, acc: 95, pp: 15, status: 'par', statusChance: 30, desc: 'A crackling shock.' },
  thunder_wave: { id: 'thunder_wave', name: 'Thunder Wave', type: 'electric', category: 'status', power: 0, acc: 90, pp: 20, status: 'par', desc: 'A weak jolt that paralyzes.' },
  charge_beam: { id: 'charge_beam', name: 'Charge Beam', type: 'electric', category: 'special', power: 50, acc: 90, pp: 10, stat: { target: 'spAtk', stages: 1, self: true }, statChance: 70, desc: 'May raise the user Sp. Atk.' },
  thunderbolt: { id: 'thunderbolt', name: 'Thunderbolt', type: 'electric', category: 'special', power: 90, acc: 100, pp: 15, status: 'par', statusChance: 10, desc: 'A strong electric blast.' },
  volt_tackle: { id: 'volt_tackle', name: 'Volt Tackle', type: 'electric', category: 'physical', power: 90, acc: 100, pp: 15, recoil: 0.25, desc: 'A reckless, electric charge.' },
  shock_wave: { id: 'shock_wave', name: 'Shock Wave', type: 'electric', category: 'special', power: 60, acc: 100, pp: 20, desc: 'A wave that never misses.' },

  // Rock
  rock_throw: { id: 'rock_throw', name: 'Rock Throw', type: 'rock', category: 'physical', power: 50, acc: 90, pp: 15, desc: 'Hurls a jagged stone.' },
  rock_slide: { id: 'rock_slide', name: 'Rock Slide', type: 'rock', category: 'physical', power: 75, acc: 90, pp: 10, desc: 'Boulders slide into the foe.' },
  rock_polish: { id: 'rock_polish', name: 'Rock Polish', type: 'rock', category: 'status', power: 0, acc: 100, pp: 20, stat: { target: 'spd', stages: 2, self: true }, desc: 'Sharply raises the user Speed.' },
  ancient_power: { id: 'ancient_power', name: 'Ancient Power', type: 'rock', category: 'special', power: 60, acc: 100, pp: 10, stat: { target: 'spAtk', stages: 1, self: true }, statChance: 10, desc: 'May raise the user Sp. Atk.' },
  stone_edge: { id: 'stone_edge', name: 'Stone Edge', type: 'rock', category: 'physical', power: 80, acc: 80, pp: 10, highCrit: true, desc: 'A sharp stone with a high crit rate.' },
  head_smash: { id: 'head_smash', name: 'Head Smash', type: 'rock', category: 'physical', power: 100, acc: 80, pp: 5, recoil: 0.5, desc: 'A huge, reckless headbutt.' },

  // Flying
  gust: { id: 'gust', name: 'Gust', type: 'flying', category: 'special', power: 40, acc: 100, pp: 35, desc: 'Whips up a buffeting wind.' },
  wing_attack: { id: 'wing_attack', name: 'Wing Attack', type: 'flying', category: 'physical', power: 60, acc: 100, pp: 20, desc: 'Strikes with spread wings.' },
  aerial_ace: { id: 'aerial_ace', name: 'Aerial Ace', type: 'flying', category: 'physical', power: 60, acc: 100, pp: 20, desc: 'A swift, unavoidable slash.' },
  roost: { id: 'roost', name: 'Roost', type: 'flying', category: 'status', power: 0, acc: 100, pp: 10, heal: 0.5, desc: 'Restores half of max HP.' },
  air_slash: { id: 'air_slash', name: 'Air Slash', type: 'flying', category: 'special', power: 75, acc: 95, pp: 15, desc: 'A blade of compressed air.' },
  brave_bird: { id: 'brave_bird', name: 'Brave Bird', type: 'flying', category: 'physical', power: 100, acc: 100, pp: 15, recoil: 0.25, desc: 'A reckless dive that hurts the user.' },
  tailwind: { id: 'tailwind', name: 'Tailwind', type: 'flying', category: 'status', power: 0, acc: 100, pp: 15, stat: { target: 'spd', stages: 1, self: true }, desc: "Raises the user's Speed." },

  // Poison
  poison_sting: { id: 'poison_sting', name: 'Poison Sting', type: 'poison', category: 'physical', power: 35, acc: 100, pp: 30, status: 'psn', statusChance: 30, desc: 'A barb that may poison.' },
  acid: { id: 'acid', name: 'Acid', type: 'poison', category: 'special', power: 40, acc: 100, pp: 30, stat: { target: 'spDef', stages: -1, self: false }, statChance: 20, desc: 'May lower the foe Sp. Def.' },
  sludge: { id: 'sludge', name: 'Sludge', type: 'poison', category: 'special', power: 65, acc: 100, pp: 20, status: 'psn', statusChance: 30, desc: 'Filthy sludge that may poison.' },
  toxic: { id: 'toxic', name: 'Toxic', type: 'poison', category: 'status', power: 0, acc: 90, pp: 10, status: 'tox', desc: 'Badly poisons the foe.' },
  poison_jab: { id: 'poison_jab', name: 'Poison Jab', type: 'poison', category: 'physical', power: 70, acc: 100, pp: 20, status: 'psn', statusChance: 30, desc: 'A toxic jab that may poison.' },
  gunk_shot: { id: 'gunk_shot', name: 'Gunk Shot', type: 'poison', category: 'physical', power: 90, acc: 100, pp: 10, status: 'psn', statusChance: 30, desc: 'A filthy shot that may poison.' },
  venom_drench: { id: 'venom_drench', name: 'Venom Drench', type: 'poison', category: 'status', power: 0, acc: 100, pp: 20, stat: { target: 'spDef', stages: -1, self: false }, desc: 'Lowers the foe Sp. Def.' },

  // Bug
  bug_bite: { id: 'bug_bite', name: 'Bug Bite', type: 'bug', category: 'physical', power: 45, acc: 100, pp: 25, desc: 'Chews with tiny mandibles.' },
  pin_missile: { id: 'pin_missile', name: 'Pin Missile', type: 'bug', category: 'physical', power: 25, acc: 95, pp: 20, multiHit: { min: 2, max: 5 }, desc: 'Fires sharp pins two to five times.' },
  string_shot: { id: 'string_shot', name: 'String Shot', type: 'bug', category: 'status', power: 0, acc: 95, pp: 40, stat: { target: 'spd', stages: -1, self: false }, desc: "Lowers the foe's Speed." },
  fury_cutter: { id: 'fury_cutter', name: 'Fury Cutter', type: 'bug', category: 'physical', power: 40, acc: 100, pp: 20, desc: 'A quick, slicing bug bite.' },
  silver_wind: { id: 'silver_wind', name: 'Silver Wind', type: 'bug', category: 'special', power: 60, acc: 100, pp: 10, stat: { target: 'spAtk', stages: 1, self: true }, statChance: 10, desc: 'May raise the user Sp. Atk.' },
  x_scissor: { id: 'x_scissor', name: 'X-Scissor', type: 'bug', category: 'physical', power: 80, acc: 100, pp: 15, desc: 'A crossing slash of sharp claws.' },

  // Ground
  mud_slap: { id: 'mud_slap', name: 'Mud-Slap', type: 'ground', category: 'special', power: 45, acc: 100, pp: 20, desc: 'Flings stinging mud.' },
  bulldoze: { id: 'bulldoze', name: 'Bulldoze', type: 'ground', category: 'physical', power: 60, acc: 100, pp: 20, stat: { target: 'spd', stages: -1, self: false }, statChance: 100, desc: "Rumbles the ground, lowering Speed." },
  earthquake: { id: 'earthquake', name: 'Earthquake', type: 'ground', category: 'physical', power: 90, acc: 100, pp: 10, desc: 'A massive ground-shaking attack.' },
  sand_tomb: { id: 'sand_tomb', name: 'Sand Tomb', type: 'ground', category: 'physical', power: 35, acc: 85, pp: 15, stat: { target: 'spd', stages: -1, self: false }, statChance: 100, desc: 'Traps the foe in sand.' },
  earth_power: { id: 'earth_power', name: 'Earth Power', type: 'ground', category: 'special', power: 90, acc: 100, pp: 10, stat: { target: 'spDef', stages: -1, self: false }, statChance: 10, desc: 'May lower the foe Sp. Def.' },
  mud_shot: { id: 'mud_shot', name: 'Mud Shot', type: 'ground', category: 'special', power: 55, acc: 95, pp: 15, stat: { target: 'spd', stages: -1, self: false }, statChance: 100, desc: 'Mud that lowers the foe Speed.' },
  mud_bomb: { id: 'mud_bomb', name: 'Mud Bomb', type: 'ground', category: 'special', power: 70, acc: 90, pp: 10, stat: { target: 'spd', stages: -1, self: false }, statChance: 30, desc: 'A lobbed clump of mud that may slow the foe.' },

  // Phase 2 coverage and evolution moves
  thunder_fang: { id: 'thunder_fang', name: 'Thunder Fang', type: 'electric', category: 'physical', power: 65, acc: 95, pp: 15, status: 'par', statusChance: 10, desc: 'A charged bite that may paralyze.' },
  discharge: { id: 'discharge', name: 'Discharge', type: 'electric', category: 'special', power: 80, acc: 100, pp: 15, status: 'par', statusChance: 30, desc: 'A burst of electricity that may paralyze.' },
  thunder: { id: 'thunder', name: 'Thunder', type: 'electric', category: 'special', power: 110, acc: 70, pp: 10, status: 'par', statusChance: 30, desc: 'A mighty bolt that may paralyze.' },
  storm_crown: {
    id: 'storm_crown',
    name: 'Storm Crown',
    type: 'electric',
    category: 'special',
    power: 100,
    acc: 90,
    pp: 5,
    stat: { target: 'spAtk', stages: 1, self: true },
    statChance: 30,
    desc: 'A crown of lightning. May raise the user\'s Sp. Atk.',
  },
  wild_charge: { id: 'wild_charge', name: 'Wild Charge', type: 'electric', category: 'physical', power: 90, acc: 95, pp: 10, recoil: 0.25, desc: 'A reckless electric charge that hurts the user.' },
  bug_buzz: { id: 'bug_buzz', name: 'Bug Buzz', type: 'bug', category: 'special', power: 80, acc: 100, pp: 10, stat: { target: 'spDef', stages: -1, self: false }, statChance: 10, desc: 'A buzzing wave that may lower Sp. Def.' },
  poison_fang: { id: 'poison_fang', name: 'Poison Fang', type: 'poison', category: 'physical', power: 65, acc: 95, pp: 15, status: 'tox', statusChance: 20, desc: 'A venomous bite that may badly poison.' },
  razor_leaf: { id: 'razor_leaf', name: 'Razor Leaf', type: 'grass', category: 'physical', power: 55, acc: 95, pp: 25, highCrit: true, desc: 'Sharp leaves with a high crit rate.' },
  bullet_seed: { id: 'bullet_seed', name: 'Bullet Seed', type: 'grass', category: 'physical', power: 25, acc: 100, pp: 20, multiHit: { min: 2, max: 5 }, desc: 'Fires seeds two to five times.' },
  crunch: { id: 'crunch', name: 'Crunch', type: 'normal', category: 'physical', power: 75, acc: 95, pp: 15, stat: { target: 'def', stages: -1, self: false }, statChance: 20, desc: 'A crushing bite that may lower Defense.' },
  aqua_tail: { id: 'aqua_tail', name: 'Aqua Tail', type: 'water', category: 'physical', power: 85, acc: 90, pp: 10, desc: 'A heavy swing of a water-wrapped tail.' },

  // Phase 3: the summit guardian's signature move.
  crimson_gale: {
    id: 'crimson_gale',
    name: 'Crimson Gale',
    type: 'fire',
    category: 'special',
    power: 95,
    acc: 95,
    pp: 5,
    status: 'brn',
    statusChance: 20,
    desc: 'A searing red wind that may leave a burn.',
  },
}

export const TYPE_CHART: Record<TypeId, Partial<Record<TypeId, number>>> = {
  normal: { rock: 0.5 },
  fire: { grass: 2, bug: 2, fire: 0.5, water: 0.5, rock: 0.5 },
  water: { fire: 2, rock: 2, ground: 2, water: 0.5, grass: 0.5 },
  grass: { water: 2, rock: 2, ground: 2, fire: 0.5, grass: 0.5, poison: 0.5, bug: 0.5, flying: 0.5 },
  electric: { water: 2, flying: 2, grass: 0.5, electric: 0.5, ground: 0 },
  rock: { fire: 2, flying: 2, bug: 2, ground: 0.5 },
  flying: { grass: 2, bug: 2, rock: 0.5, electric: 0.5 },
  poison: { grass: 2, rock: 0.5, poison: 0.5, ground: 0.5 },
  bug: { grass: 2, poison: 0.5, fire: 0.5, flying: 0.5 },
  ground: { fire: 2, electric: 2, rock: 2, grass: 0.5, flying: 0, bug: 0.5 },
}

export const TYPE_COLORS: Record<TypeId, string> = {
  normal: '#a8a090',
  fire: '#e8703a',
  water: '#4a8fe0',
  grass: '#5ab04a',
  electric: '#e8c83a',
  rock: '#b0a070',
  flying: '#8a9ae0',
  poison: '#a05ac8',
  bug: '#8ab03a',
  ground: '#c8a860',
}

export const TYPE_NAMES: Record<TypeId, string> = {
  normal: 'Normal',
  fire: 'Fire',
  water: 'Water',
  grass: 'Grass',
  electric: 'Electric',
  rock: 'Rock',
  flying: 'Flying',
  poison: 'Poison',
  bug: 'Bug',
  ground: 'Ground',
}

export function effectiveness(moveType: TypeId, defenderTypes: TypeId[]): number {
  let mult = 1
  for (const t of defenderTypes) {
    const row = TYPE_CHART[moveType] ?? {}
    mult *= row[t] ?? 1
  }
  return mult
}
