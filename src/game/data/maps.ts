import raw from './maps.json'
import { SPECIES } from './species'
import type { MapDef } from '../types'

export const MAPS = raw as unknown as MapDef[]

export const MAP_BY_ID: Record<string, MapDef> = Object.fromEntries(MAPS.map((m) => [m.id, m]))

export function tileAt(map: MapDef, x: number, y: number): string | undefined {
  return map.rows[y]?.[x]
}

export function validateMaps(): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  for (const map of MAPS) {
    if (seen.has(map.id)) problems.push(`map id "${map.id}" is duplicated`)
    seen.add(map.id)
    const w = map.rows[0]?.length ?? 0
    if (w === 0) problems.push(`${map.id}: has no rows`)
    map.rows.forEach((row, i) => {
      if (row.length !== w) problems.push(`${map.id}: row ${i} has width ${row.length}, expected ${w}`)
    })
    for (const warp of map.warps ?? []) {
      if (tileAt(map, warp.x, warp.y) === undefined) problems.push(`${map.id}: warp out of bounds ${warp.x},${warp.y}`)
      if (warp.badge !== undefined && (!Number.isInteger(warp.badge) || warp.badge < 1 || warp.badge > 8)) {
        problems.push(`${map.id}: warp at ${warp.x},${warp.y} has bad badge gate ${warp.badge}`)
      }
      if (warp.flag !== undefined && (typeof warp.flag !== 'string' || !warp.flag)) {
        problems.push(`${map.id}: warp at ${warp.x},${warp.y} has a bad flag gate`)
      }
      const target = MAP_BY_ID[warp.to]
      if (!target) problems.push(`${map.id}: warp target map "${warp.to}" missing`)
      else if (tileAt(target, warp.tx, warp.ty) === undefined) problems.push(`${map.id}: warp target ${warp.to} ${warp.tx},${warp.ty} out of bounds`)
    }
    for (const npc of map.npcs ?? []) {
      if (tileAt(map, npc.x, npc.y) === undefined) problems.push(`${map.id}: npc "${npc.id}" out of bounds ${npc.x},${npc.y}`)
      if (!npc.script) problems.push(`${map.id}: npc "${npc.id}" has no script`)
    }
    for (const beast of map.beasts ?? []) {
      if (tileAt(map, beast.x, beast.y) === undefined) problems.push(`${map.id}: beast "${beast.id}" out of bounds ${beast.x},${beast.y}`)
      if (!SPECIES[beast.species]) problems.push(`${map.id}: beast "${beast.id}" species "${beast.species}" is missing`)
      if (!beast.script) problems.push(`${map.id}: beast "${beast.id}" has no script`)
    }
    for (const trigger of map.triggers ?? []) {
      if (tileAt(map, trigger.x, trigger.y) === undefined) problems.push(`${map.id}: trigger out of bounds ${trigger.x},${trigger.y}`)
      if (!trigger.script) problems.push(`${map.id}: trigger at ${trigger.x},${trigger.y} has no script`)
    }
    const encounters = map.encounters
    if (encounters) {
      if (encounters.rate < 0 || encounters.rate > 1) problems.push(`${map.id}: encounter rate ${encounters.rate} is outside 0..1`)
      if (encounters.table.length === 0) problems.push(`${map.id}: has an encounter block with no entries`)
      for (const entry of encounters.table) {
        if (!SPECIES[entry.species]) problems.push(`${map.id}: encounter species "${entry.species}" is missing`)
        if (!Number.isInteger(entry.min) || !Number.isInteger(entry.max) || entry.min < 1 || entry.max < entry.min) {
          problems.push(`${map.id}: bad encounter levels ${entry.min}..${entry.max} for ${entry.species}`)
        }
      }
    }
  }
  return problems
}

/** Every map should be reachable from the starting town through warps. */
export function unreachableMaps(): string[] {
  const start = 'willow'
  if (!MAP_BY_ID[start]) return MAPS.map((m) => m.id)
  const seen = new Set([start])
  const queue = [start]
  while (queue.length > 0) {
    const id = queue.shift() as string
    for (const warp of MAP_BY_ID[id]?.warps ?? []) {
      if (!seen.has(warp.to) && MAP_BY_ID[warp.to]) {
        seen.add(warp.to)
        queue.push(warp.to)
      }
    }
  }
  return MAPS.filter((m) => !seen.has(m.id)).map((m) => m.id)
}
