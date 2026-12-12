import { MOVES } from './data/moves'
import { SPECIES } from './data/species'
import type { Monster, MoveSlot } from './types'

export interface LearnMoveResult {
  ok: boolean
  /** True when the beast already knows four moves and needs a slot picked. */
  full?: boolean
  message: string
  replaced?: string
}

function label(mon: Monster): string {
  return mon.nickname ?? SPECIES[mon.species].name
}

/** Learnset moves this beast could remember at its current level. */
export function learnableMoves(mon: Monster): { id: string; name: string; level: number }[] {
  const species = SPECIES[mon.species]
  const known = new Set(mon.moves.map((slot) => slot.id))
  const seen = new Set<string>()
  const entries: { id: string; name: string; level: number }[] = []
  for (const entry of species.learnset) {
    if (entry.level > mon.level || known.has(entry.move) || seen.has(entry.move)) continue
    const def = MOVES[entry.move]
    if (!def) continue
    seen.add(entry.move)
    entries.push({ id: entry.move, name: def.name, level: entry.level })
  }
  return entries.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
}

/**
 * Teach a move, optionally replacing one slot. When the beast has room the
 * move is simply added; when it is full and no slot is given, nothing changes
 * and `full` is set so the caller can open a replace prompt.
 */
export function learnMove(mon: Monster, moveId: string, replaceIndex?: number): LearnMoveResult {
  const def = MOVES[moveId]
  if (!def) return { ok: false, message: 'That move is unknown.' }
  if (mon.moves.some((slot) => slot.id === moveId)) {
    return { ok: false, message: `${label(mon)} already knows ${def.name}.` }
  }

  const slot: MoveSlot = { id: moveId, pp: def.pp, maxPp: def.pp }
  if (mon.moves.length < 4) {
    mon.moves.push(slot)
    return { ok: true, message: `${label(mon)} learned ${def.name}!` }
  }
  if (replaceIndex === undefined || replaceIndex < 0 || replaceIndex >= mon.moves.length) {
    return { ok: false, full: true, message: `${label(mon)} already knows four moves.` }
  }
  const old = mon.moves[replaceIndex]
  mon.moves[replaceIndex] = slot
  return {
    ok: true,
    replaced: old.id,
    message: `${label(mon)} forgot ${MOVES[old.id].name} and learned ${def.name}!`,
  }
}

/** Forget a move. A beast always keeps at least one move. */
export function forgetMove(mon: Monster, index: number): LearnMoveResult {
  if (index < 0 || index >= mon.moves.length) return { ok: false, message: 'No move in that slot.' }
  if (mon.moves.length <= 1) return { ok: false, message: `${label(mon)} must keep at least one move.` }
  const old = mon.moves[index]
  mon.moves.splice(index, 1)
  return { ok: true, replaced: old.id, message: `${label(mon)} forgot ${MOVES[old.id].name}.` }
}
