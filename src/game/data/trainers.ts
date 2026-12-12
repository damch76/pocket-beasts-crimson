import { starterCounter } from './species'
import type { HeldItemId, TrainerDef } from '../types'

export const TRAINERS: Record<string, TrainerDef> = {
  scout_mira: {
    id: 'scout_mira',
    name: 'Mira',
    cls: 'Scout',
    money: 180,
    intro: 'Mira: Hey! You look like you train beasts. Let me see what you have!',
    defeat: 'Mira: Wow, your team is quick. Good battle!',
    party: [
      { species: 'rattletail', level: 3 },
      { species: 'wingpip', level: 3 },
    ],
  },
  hiker_brom: {
    id: 'hiker_brom',
    name: 'Brom',
    cls: 'Hiker',
    money: 240,
    intro: 'Brom: These old legs still climb. My beasts are heavy, though!',
    defeat: 'Brom: Ha! Solid as a mountain. Well fought.',
    party: [
      { species: 'pebblit', level: 3 },
      { species: 'vinecrawler', level: 4 },
    ],
  },
  leader_flint: {
    id: 'leader_flint',
    name: 'Flint',
    cls: 'Gym Leader',
    money: 1500,
    intro: 'Flint: So you climbed the hill. Show me you can take the heat!',
    defeat: 'Flint: Ha! Your spark burns brighter than mine. Take the Ember Badge.',
    party: [
      { species: 'pebblit', level: 10 },
      { species: 'golemite', level: 13 },
    ],
  },

  // Phase 2: Route 2 and the Tidehollow Gym.
  scout_nessa: {
    id: 'scout_nessa',
    name: 'Nessa',
    cls: 'Scout',
    money: 380,
    intro: 'Nessa: The north road is full of sparks. Let me see if you can keep up!',
    defeat: 'Nessa: Fast and sharp. You will do fine in Tidehollow.',
    party: [
      { species: 'rattletail', level: 9 },
      { species: 'wingpip', level: 10 },
    ],
  },
  hiker_corvin: {
    id: 'hiker_corvin',
    name: 'Corvin',
    cls: 'Hiker',
    money: 440,
    intro: 'Corvin: This path is older than the gyms. My beasts know every stone.',
    defeat: 'Corvin: Steady feet and a steady team. Good climb!',
    party: [
      { species: 'pebblit', level: 10 },
      { species: 'vinecrawler', level: 11 },
    ],
  },
  gym_trainer_joule: {
    id: 'gym_trainer_joule',
    name: 'Joule',
    cls: 'Gym Trainer',
    money: 520,
    intro: 'Joule: Lumen taught me that a spark is only the start. Ready?',
    defeat: 'Joule: You grounded my whole team. Go on up.',
    party: [
      { species: 'zaplet', level: 14 },
      { species: 'sparkmouse', level: 15 },
    ],
  },
  gym_trainer_amps: {
    id: 'gym_trainer_amps',
    name: 'Amps',
    cls: 'Gym Trainer',
    money: 560,
    intro: 'Amps: I have been waiting for a challenger with real nerve!',
    defeat: 'Amps: Ha! You have the current now. Lumen is next.',
    party: [
      { species: 'zaplet', level: 15 },
      { species: 'wingpip', level: 15 },
    ],
  },
  leader_lumen: {
    id: 'leader_lumen',
    name: 'Lumen',
    cls: 'Gym Leader',
    money: 2500,
    intro: 'Lumen: The storm answers to me. Show me a team that can stand in it!',
    defeat: 'Lumen: Brilliant! The Volt Badge is yours. Tidehollow will remember this.',
    party: [
      { species: 'zaplet', level: 17 },
      { species: 'sparkmouse', level: 18 },
      { species: 'voltlynx', level: 20, heldItem: 'magnet' },
    ],
  },
  scout_route3: {
    id: 'scout_route3',
    name: 'Talia',
    cls: 'Scout',
    money: 900,
    intro: 'Talia: Past the second badge, the wild beasts stop playing around. Ready?',
    defeat: 'Talia: Strong. The summit might actually open for you.',
    party: [
      { species: 'galecrest', level: 19 },
      { species: 'thornweaver', level: 19 },
    ],
  },

  // Phase 3: the Crimson Trail and the summit gym.
  scout_ridge: {
    id: 'scout_ridge',
    name: 'Ridge',
    cls: 'Scout',
    money: 1500,
    intro: 'Ridge: The air up here bites. Let us see if your team can climb!',
    defeat: 'Ridge: You made the summit look easy. Go on up.',
    party: [
      { species: 'cragjaw', level: 23 },
      { species: 'galecrest', level: 23 },
    ],
  },
  hiker_obsidian: {
    id: 'hiker_obsidian',
    name: 'Obsidian',
    cls: 'Hiker',
    money: 1600,
    intro: 'Obsidian: This old trail is paved with ash and stubborn beasts.',
    defeat: 'Obsidian: Ha! You chip through stone better than my pick.',
    party: [
      { species: 'golemite', level: 24 },
      { species: 'cragjaw', level: 25 },
    ],
  },
  gym_trainer_sera: {
    id: 'gym_trainer_sera',
    name: 'Sera',
    cls: 'Gym Trainer',
    money: 1800,
    intro: 'Sera: Vesta taught me that a forge only gets hotter under pressure.',
    defeat: 'Sera: You did not melt. The leader is waiting.',
    party: [
      { species: 'cinderkit', level: 24 },
      { species: 'cragjaw', level: 24 },
    ],
  },
  leader_vesta: {
    id: 'leader_vesta',
    name: 'Vesta',
    cls: 'Gym Leader',
    money: 4000,
    intro: 'Vesta: The Crimson Gym has tested trainers for a hundred winters. Show me your fire!',
    defeat: 'Vesta: The shrine has chosen well. Take the Crimson Badge.',
    party: [
      { species: 'cinderkit', level: 25 },
      { species: 'cragjaw', level: 26 },
      { species: 'pyrelion', level: 28, heldItem: 'charcoal' },
    ],
  },

  // Post-game rematches, available after the shrine's trial.
  leader_flint_rematch: {
    id: 'leader_flint_rematch',
    name: 'Flint',
    cls: 'Gym Leader',
    money: 5200,
    intro: 'Flint: The mountain has been quiet since you left. Let us wake it up!',
    defeat: 'Flint: Still burning brighter than me. Some things never change.',
    party: [
      { species: 'golemite', level: 31 },
      { species: 'cragjaw', level: 32 },
      { species: 'pyrelion', level: 33, heldItem: 'charcoal' },
    ],
  },
  leader_lumen_rematch: {
    id: 'leader_lumen_rematch',
    name: 'Lumen',
    cls: 'Gym Leader',
    money: 5400,
    intro: 'Lumen: The storm has been saving a bolt for you. Shall we?',
    defeat: 'Lumen: Even the thunder bows to you now. Brilliant.',
    party: [
      { species: 'zaplet', level: 30 },
      { species: 'stormwing', level: 32 },
      { species: 'voltlynx', level: 33, heldItem: 'magnet' },
    ],
  },
  leader_vesta_rematch: {
    id: 'leader_vesta_rematch',
    name: 'Vesta',
    cls: 'Gym Leader',
    money: 5600,
    intro: 'Vesta: The forge remembers your name. Let us reheat the old lesson.',
    defeat: 'Vesta: The summit fire is yours to carry. Well fought.',
    party: [
      { species: 'cinderkit', level: 31 },
      { species: 'cragjaw', level: 33 },
      { species: 'pyrelion', level: 34, heldItem: 'charcoal' },
    ],
  },
}

/** Kai's final team at the shrine path; the ace follows the player's starter. */
export function finalRival(starter: string): TrainerDef {
  const counter = starterCounter(starter)
  const evolved: Record<string, string> = {
    aquapup: 'tidehowl',
    leafling: 'titanbud',
    emberling: 'cindermaw',
  }
  const item: Record<string, HeldItemId> = {
    aquapup: 'mystic_water',
    leafling: 'miracle_seed',
    emberling: 'charcoal',
  }
  return {
    id: 'rival_summit',
    name: 'Kai',
    cls: 'Rival',
    money: 5000,
    intro: 'Kai: You made it. The shrine only opens for one of us. This is the last battle I need!',
    defeat: 'Kai: ...You are the better trainer. The summit is yours.',
    party: [
      { species: evolved[counter] ?? counter, level: 30, heldItem: item[counter] },
      { species: 'stormwing', level: 28 },
      { species: 'cragjaw', level: 28 },
    ],
  }
}
