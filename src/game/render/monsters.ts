import { SPECIES } from '../data/species'
import { VARIANT_COLORS } from '../daily'
import type { ArtDef, VariantId } from '../types'

const GRID = 24
const cache = new Map<string, HTMLCanvasElement>()

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n))
}

function mix(hex: string, target: [number, number, number], amount: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const k = clamp(amount, 0, 1)
  return `rgb(${Math.round(r + (target[0] - r) * k)},${Math.round(g + (target[1] - g) * k)},${Math.round(b + (target[2] - b) * k)})`
}

function shade(hex: string, amt: number) {
  return amt < 0 ? mix(hex, [20, 16, 24], -amt) : mix(hex, [255, 248, 230], amt)
}

function ellipse(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill: string, stroke?: string) {
  g.beginPath()
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
  if (stroke) {
    g.lineWidth = 1
    g.strokeStyle = stroke
    g.stroke()
  }
}

function triangle(g: CanvasRenderingContext2D, pts: [number, number][], fill: string, stroke?: string) {
  g.beginPath()
  g.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
  g.closePath()
  g.fillStyle = fill
  g.fill()
  if (stroke) {
    g.lineWidth = 0.8
    g.strokeStyle = stroke
    g.stroke()
  }
}

function eye(g: CanvasRenderingContext2D, x: number, y: number, dark: string, r = 1.7) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = '#f8f4e8'
  g.fill()
  g.beginPath()
  g.arc(x, y, r * 0.55, 0, Math.PI * 2)
  g.fillStyle = dark
  g.fill()
  g.beginPath()
  g.arc(x - r * 0.3, y - r * 0.35, r * 0.25, 0, Math.PI * 2)
  g.fillStyle = '#ffffff'
  g.fill()
}

function drawArt(g: CanvasRenderingContext2D, art: ArtDef, back: boolean) {
  const line = shade(art.color, -0.45)
  const body = art.color
  const light = shade(art.color, 0.22)
  const accent = art.accent

  if (art.body === 'round') {
    triangle(g, [[9, 8], [7, 2], [12, 6]], art.color, line)
    triangle(g, [[15, 8], [17, 2], [12, 6]], art.color, line)
    ellipse(g, 12, 14, 8.5, 7.5, body, line)
    ellipse(g, 12, 16.5, 4.6, 3, accent)
    ellipse(g, 9, 10.5, 2.2, 1.4, light)
    if (!back) {
      eye(g, 9, 12, art.eye)
      eye(g, 15, 12, art.eye)
      g.beginPath()
      g.arc(12, 15.5, 1.6, 0.15 * Math.PI, 0.85 * Math.PI)
      g.strokeStyle = line
      g.lineWidth = 0.8
      g.stroke()
    }
  } else if (art.body === 'tall') {
    triangle(g, [[9, 6], [12, 0.5], [15, 6]], accent, line)
    ellipse(g, 12, 15, 6.6, 7.4, body, line)
    ellipse(g, 12, 8, 5.4, 5, body, line)
    ellipse(g, 12, 11.5, 4, 5, accent)
    if (!back) {
      eye(g, 9.8, 7.5, art.eye, 1.5)
      eye(g, 14.2, 7.5, art.eye, 1.5)
      g.beginPath()
      g.moveTo(10.5, 10)
      g.lineTo(13.5, 10)
      g.strokeStyle = line
      g.stroke()
    }
    // arms
    ellipse(g, 5.5, 14, 2, 3.5, body, line)
    ellipse(g, 18.5, 14, 2, 3.5, body, line)
  } else if (art.body === 'quad') {
    // tail
    triangle(g, [[19, 13], [23, 9], [21, 16]], accent, line)
    // legs
    ellipse(g, 8, 19, 2.2, 3, body, line)
    ellipse(g, 16, 19, 2.2, 3, body, line)
    // body
    ellipse(g, 12, 14, 8, 5, body, line)
    ellipse(g, 12, 16, 4.5, 2.2, accent)
    // head
    ellipse(g, 6.5, 9.5, 4.6, 4.2, body, line)
    triangle(g, [[4, 6], [3, 2.5], [7, 5.5]], body, line)
    triangle(g, [[8, 5.5], [9.5, 2.5], [10.5, 6.5]], body, line)
    if (!back) {
      eye(g, 5, 9, art.eye, 1.5)
      eye(g, 8.4, 9, art.eye, 1.5)
      g.fillStyle = line
      g.fillRect(5.5, 11.5, 2.5, 0.8)
    }
  } else if (art.body === 'bird') {
    triangle(g, [[7, 8], [1, 12], [6, 16]], accent, line)
    triangle(g, [[17, 8], [23, 12], [18, 16]], accent, line)
    ellipse(g, 12, 14, 6, 7, body, line)
    ellipse(g, 12, 16, 3.6, 3.8, accent)
    ellipse(g, 12, 7.5, 4.2, 4, body, line)
    if (!back) {
      triangle(g, [[13, 9], [17.5, 10.2], [13, 11.4]], '#e8a83a', line)
      eye(g, 10, 7, art.eye, 1.3)
      eye(g, 13.6, 7, art.eye, 1.3)
    }
    // crest
    triangle(g, [[10, 3.8], [12, 0.5], [14, 3.8]], accent, line)
  } else {
    // serpent
    ellipse(g, 13, 19, 5.2, 4, body, line)
    ellipse(g, 10, 15, 4.8, 4, body, line)
    ellipse(g, 13, 11, 4.6, 4, body, line)
    ellipse(g, 10.5, 7.5, 4.4, 4, body, line)
    // fins
    triangle(g, [[15, 12], [22, 9], [16, 15]], accent, line)
    triangle(g, [[6, 8], [1, 5], [5, 11]], accent, line)
    if (!back) {
      eye(g, 9, 7, art.eye, 1.3)
      eye(g, 12.4, 7, art.eye, 1.3)
      g.beginPath()
      g.arc(10.7, 9.4, 1.4, 0.1 * Math.PI, 0.9 * Math.PI)
      g.strokeStyle = line
      g.stroke()
    }
  }

  if (art.feature === 'horn' && art.body !== 'tall') {
    triangle(g, [[10, 5], [12, 0.5], [14, 5]], accent, line)
  }
  if (art.feature === 'fins' && art.body !== 'serpent') {
    triangle(g, [[4, 14], [0.5, 17], [4, 18]], accent, line)
    triangle(g, [[20, 14], [23.5, 17], [20, 18]], accent, line)
  }
}

function variantArt(art: ArtDef, variant: VariantId): ArtDef {
  const palette = VARIANT_COLORS[variant]
  return {
    ...art,
    color: mix(art.color, palette.body, 0.62),
    accent: mix(art.accent, palette.accent, 0.55),
  }
}

function buildCanvas(
  speciesId: string,
  back: boolean,
  silhouette: boolean,
  variant?: VariantId,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = GRID
  canvas.height = GRID
  const g = canvas.getContext('2d')!
  g.imageSmoothingEnabled = false
  const species = SPECIES[speciesId]
  if (species) drawArt(g, variant ? variantArt(species.art, variant) : species.art, back)
  if (silhouette) {
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = '#2a2333'
    g.fillRect(0, 0, GRID, GRID)
    g.globalCompositeOperation = 'source-over'
  }
  return canvas
}

export function monsterCanvas(
  speciesId: string,
  back: boolean,
  silhouette = false,
  variant?: VariantId,
): HTMLCanvasElement {
  const key = `${speciesId}:${back ? 'b' : 'f'}${silhouette ? ':s' : ''}${variant ? `:${variant}` : ''}`
  let c = cache.get(key)
  if (!c) {
    c = buildCanvas(speciesId, back, silhouette, variant)
    cache.set(key, c)
  }
  return c
}

export function drawMonster(
  ctx: CanvasRenderingContext2D,
  speciesId: string,
  x: number,
  y: number,
  scale: number,
  back = false,
  silhouette = false,
  variant?: VariantId,
) {
  const c = monsterCanvas(speciesId, back, silhouette, variant)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(c, 0, 0, GRID, GRID, Math.round(x), Math.round(y), GRID * scale, GRID * scale)
}

export function drawIcon(ctx: CanvasRenderingContext2D, speciesId: string, x: number, y: number) {
  drawMonster(ctx, speciesId, x, y, 0.7, false)
}

export function drawMonsterVariant(
  ctx: CanvasRenderingContext2D,
  speciesId: string,
  variant: VariantId | undefined,
  x: number,
  y: number,
  scale: number,
  back = false,
) {
  drawMonster(ctx, speciesId, x, y, scale, back, false, variant)
}
