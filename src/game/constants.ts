export const SCREEN_W = 160
export const SCREEN_H = 144
export const TILE = 16
export const TEXT_H = 48
/** Shown on the title screen and in release notes. */
export const GAME_VERSION = '1.1.0'
// Keep the original key so existing journeys are found and migrated in place.
export const SAVE_KEY = 'pocket-beasts-crimson-save-v1'
export const SAVE_BACKUP_KEY = 'pocket-beasts-crimson-save-backup'
export const SAVE_VERSION = 7

export const VIEW_W = SCREEN_W / TILE
export const VIEW_H = SCREEN_H / TILE

export const WALK_TIME = 0.17

export const COLORS = {
  grass: '#6fbf4a',
  grassAlt: '#63b043',
  grassDark: '#4c8f35',
  tallGrass: '#3f8a33',
  tallGrassLight: '#59a544',
  path: '#d8c07a',
  pathAlt: '#cbb268',
  pathEdge: '#b89f58',
  water: '#4a8fe0',
  waterLight: '#6fadee',
  waterDark: '#3570b8',
  tree: '#2f6b2f',
  treeLight: '#3f8a3f',
  treeDark: '#1e4a20',
  flower: '#f06a8a',
  flowerAlt: '#f7d34a',
  wall: '#cbb894',
  wallDark: '#9a8662',
  roof: '#c95050',
  roofDark: '#94373a',
  roofLight: '#e06a63',
  door: '#6b4226',
  floor: '#e0d6c2',
  floorAlt: '#d2c6ae',
  wallIn: '#8f7a5c',
  wallInDark: '#6d5a42',
  counter: '#b07a4a',
  rock: '#9a9a9a',
  rockDark: '#6f6f6f',
  black: '#141018',
  white: '#f8f4e8',
  ink: '#241c30',
  inkSoft: '#4a3f5c',
  box: '#f8f4e8',
  boxEdge: '#241c30',
  boxShade: '#d8d0bc',
  hpGreen: '#4cd964',
  hpYellow: '#f2c14e',
  hpRed: '#e05a5a',
  xp: '#4aa8e0',
  gold: '#f2c14e',
  red: '#d94848',
  blue: '#4a7fe0',
  green: '#4caf50',
} as const
