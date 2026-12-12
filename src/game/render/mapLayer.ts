import { TILE } from '../constants'
import type { MapDef } from '../types'
import { drawTile } from './tiles'

/**
 * Static tile layers are baked once per map and then blitted with a single
 * drawImage each frame. The overworld used to run hundreds of fillRect and
 * path operations per frame; this keeps walking smooth on phones.
 *
 * Animated tiles (water, lava, the shrine altar) are deliberately not baked
 * and are redrawn over the layer by the overworld.
 */
const cache = new Map<string, HTMLCanvasElement>()
const MAX_LAYERS = 5

export function animatedTile(ch: string | undefined): boolean {
  return ch === '~' || ch === 'X' || ch === 'A'
}

export function mapLayer(map: MapDef): HTMLCanvasElement {
  const hit = cache.get(map.id)
  if (hit) {
    // Refresh LRU position without rebuilding.
    cache.delete(map.id)
    cache.set(map.id, hit)
    return hit
  }

  const width = (map.rows[0]?.length ?? 1) * TILE
  const height = map.rows.length * TILE
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingEnabled = false
    const indoor = Boolean(map.indoor)
    for (let ty = 0; ty < map.rows.length; ty++) {
      const row = map.rows[ty]
      for (let tx = 0; tx < row.length; tx++) {
        drawTile(ctx, row[tx], tx * TILE, ty * TILE, tx, ty, 0, indoor, map.rows[ty + 1]?.[tx])
      }
    }
  }

  cache.set(map.id, canvas)
  while (cache.size > MAX_LAYERS) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
  return canvas
}
