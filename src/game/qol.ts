import { SPECIES } from './data/species'
import { nameOf } from './monster'
import type { Monster } from './types'

export const NICKNAME_MAX = 12

export type BoxSort = 'box' | 'name' | 'level' | 'type'

export const BOX_SORTS: BoxSort[] = ['box', 'name', 'level', 'type']
export const BOX_SORT_LABELS: Record<BoxSort, string> = {
  box: 'BOX',
  name: 'NAME',
  level: 'LEVEL',
  type: 'TYPE',
}

function cleanNickname(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NICKNAME_MAX)
}

/**
 * Store a nickname, clearing it when the text is empty or merely repeats the
 * species name. This keeps the box and party readable without a "nickname
 * equals species" special case in every renderer.
 */
export function setNickname(mon: Monster, raw: string): void {
  const cleaned = cleanNickname(raw)
  const speciesName = SPECIES[mon.species].name
  mon.nickname = cleaned && cleaned.toLowerCase() !== speciesName.toLowerCase() ? cleaned : undefined
}

/** Pure stable sort used by the box view; `box` keeps the stored order. */
export function sortBox(box: Monster[], mode: BoxSort): Monster[] {
  if (mode === 'box') return box.slice()
  const byName = (a: Monster, b: Monster) => nameOf(a).localeCompare(nameOf(b))
  const copy = box.slice()
  copy.sort((a, b) => {
    if (mode === 'level') return b.level - a.level || byName(a, b)
    if (mode === 'type') {
      const aType = SPECIES[a.species].types[0]
      const bType = SPECIES[b.species].types[0]
      return aType.localeCompare(bType) || byName(a, b)
    }
    return byName(a, b)
  })
  return copy
}

/** Swap two known move slots; the battle UI reads the array order directly. */
export function swapMoves(mon: Monster, a: number, b: number): boolean {
  if (a === b) return false
  if (!Number.isInteger(a) || !Number.isInteger(b)) return false
  if (a < 0 || b < 0 || a >= mon.moves.length || b >= mon.moves.length) return false
  const first = mon.moves[a]
  mon.moves[a] = mon.moves[b]
  mon.moves[b] = first
  return true
}
