import { COLORS } from '../constants'

function hash(x: number, y: number): number {
  let h = x * 374761393 + y * 668265263
  h = (h ^ (h >> 13)) * 1274126177
  return ((h ^ (h >> 16)) >>> 0) / 4294967295
}

const BLOCKED = new Set(['#', '~', 's', 'B', 'R', '=', 'b', 'w', 'c', '^', 'X', 'A'])

export function isBlocked(ch: string | undefined): boolean {
  if (!ch) return true
  return BLOCKED.has(ch)
}

export function isTallGrass(ch: string | undefined): boolean {
  return ch === ','
}

export function isWater(ch: string | undefined): boolean {
  return ch === '~'
}

function speck(ctx: CanvasRenderingContext2D, x: number, y: number, w = 2, h = 2, color = 'rgba(0,0,0,0.08)') {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function grassBase(ctx: CanvasRenderingContext2D, sx: number, sy: number, tx: number, ty: number) {
  ctx.fillStyle = COLORS.grass
  ctx.fillRect(sx, sy, 16, 16)
  const r = hash(tx, ty)
  if (r > 0.55) {
    ctx.fillStyle = COLORS.grassAlt
    ctx.fillRect(sx + 2 + Math.floor(r * 8), sy + 4 + Math.floor(r * 6), 2, 4)
    ctx.fillRect(sx + 9 + Math.floor(r * 4), sy + 9, 2, 3)
  }
  if (r > 0.85) {
    ctx.fillStyle = COLORS.grassDark
    ctx.fillRect(sx + 4, sy + 11, 1, 2)
    ctx.fillRect(sx + 5, sy + 10, 1, 1)
  }
}

function floorBase(ctx: CanvasRenderingContext2D, sx: number, sy: number, tx: number, ty: number) {
  ctx.fillStyle = (tx + ty) % 2 === 0 ? COLORS.floor : COLORS.floorAlt
  ctx.fillRect(sx, sy, 16, 16)
  ctx.fillStyle = 'rgba(0,0,0,0.05)'
  ctx.fillRect(sx, sy + 15, 16, 1)
}

export function drawTile(
  ctx: CanvasRenderingContext2D,
  ch: string,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  time: number,
  indoor: boolean,
  below: string | undefined,
) {
  const floorHere = () => (indoor ? floorBase(ctx, sx, sy, tx, ty) : grassBase(ctx, sx, sy, tx, ty))

  switch (ch) {
    case '.': {
      grassBase(ctx, sx, sy, tx, ty)
      break
    }
    case ',': {
      grassBase(ctx, sx, sy, tx, ty)
      ctx.fillStyle = COLORS.tallGrass
      const r = hash(tx + 7, ty + 3)
      for (let i = 0; i < 3; i++) {
        const bx = sx + 2 + i * 5 + Math.floor(r * 2)
        ctx.fillRect(bx, sy + 7 + (i % 2), 2, 7)
        ctx.fillStyle = COLORS.tallGrassLight
        ctx.fillRect(bx, sy + 7 + (i % 2), 2, 3)
        ctx.fillStyle = COLORS.tallGrass
      }
      break
    }
    case 'p': {
      ctx.fillStyle = COLORS.path
      ctx.fillRect(sx, sy, 16, 16)
      const r = hash(tx, ty)
      if (r > 0.4) {
        ctx.fillStyle = COLORS.pathAlt
        ctx.fillRect(sx + Math.floor(r * 12), sy + Math.floor(r * 12), 2, 2)
      }
      ctx.fillStyle = COLORS.pathEdge
      ctx.fillRect(sx, sy + 15, 16, 1)
      break
    }
    case 'f': {
      grassBase(ctx, sx, sy, tx, ty)
      const r = hash(tx, ty)
      const petal = r > 0.5 ? COLORS.flower : COLORS.flowerAlt
      const cx = sx + 8
      const cy = sy + 9
      ctx.fillStyle = '#3a7a30'
      ctx.fillRect(cx - 1, cy, 2, 5)
      ctx.fillStyle = petal
      ctx.fillRect(cx - 3, cy - 2, 2, 2)
      ctx.fillRect(cx + 1, cy - 2, 2, 2)
      ctx.fillRect(cx - 1, cy - 4, 2, 2)
      ctx.fillRect(cx - 1, cy, 2, 2)
      ctx.fillStyle = '#f8e08a'
      ctx.fillRect(cx - 1, cy - 2, 2, 2)
      break
    }
    case '#': {
      grassBase(ctx, sx, sy, tx, ty)
      ctx.fillStyle = '#5a3a22'
      ctx.fillRect(sx + 6, sy + 10, 4, 6)
      ctx.fillStyle = COLORS.treeDark
      ctx.beginPath()
      ctx.ellipse(sx + 8, sy + 7, 7.5, 6.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = COLORS.tree
      ctx.beginPath()
      ctx.ellipse(sx + 7, sy + 6, 6, 5.2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = COLORS.treeLight
      ctx.beginPath()
      ctx.ellipse(sx + 5.5, sy + 4.5, 3, 2.4, 0, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case '~': {
      ctx.fillStyle = COLORS.water
      ctx.fillRect(sx, sy, 16, 16)
      const wave = Math.sin(time * 2 + tx * 0.9 + ty * 0.4)
      ctx.fillStyle = COLORS.waterLight
      const wy = sy + 4 + Math.round(wave * 2)
      ctx.fillRect(sx + 2, wy, 6, 1)
      ctx.fillRect(sx + 10, wy + 5, 5, 1)
      ctx.fillStyle = COLORS.waterDark
      ctx.fillRect(sx + 4, wy + 8, 7, 1)
      break
    }
    case 'R': {
      ctx.fillStyle = COLORS.roof
      ctx.fillRect(sx, sy, 16, 16)
      ctx.fillStyle = COLORS.roofDark
      for (let row = 0; row < 4; row++) {
        const off = (row + Math.floor(hash(tx, ty) * 2)) % 2 === 0 ? 0 : 4
        ctx.fillRect(sx, sy + row * 4, 16, 1)
        ctx.fillRect(sx + off, sy + row * 4, 1, 4)
        ctx.fillRect(sx + off + 8, sy + row * 4, 1, 4)
      }
      ctx.fillStyle = COLORS.roofLight
      ctx.fillRect(sx, sy, 16, 1)
      if (below && below !== 'R') {
        ctx.fillStyle = COLORS.roofDark
        ctx.fillRect(sx, sy + 13, 16, 3)
      }
      break
    }
    case '=': {
      ctx.fillStyle = COLORS.wall
      ctx.fillRect(sx, sy, 16, 16)
      ctx.fillStyle = COLORS.wallDark
      ctx.fillRect(sx, sy + 7, 16, 1)
      ctx.fillRect(sx + 7, sy, 1, 7)
      ctx.fillRect(sx + 3, sy + 8, 1, 8)
      ctx.fillRect(sx + 12, sy + 8, 1, 8)
      if (hash(tx, ty) > 0.6) {
        // window
        ctx.fillStyle = COLORS.wallDark
        ctx.fillRect(sx + 4, sy + 2, 8, 7)
        ctx.fillStyle = '#8fd0e8'
        ctx.fillRect(sx + 5, sy + 3, 6, 5)
        ctx.fillStyle = '#f8f4e8'
        ctx.fillRect(sx + 7, sy + 3, 1, 5)
        ctx.fillRect(sx + 5, sy + 5, 6, 1)
      }
      break
    }
    case 'D': {
      if (indoor) {
        ctx.fillStyle = COLORS.wallIn
        ctx.fillRect(sx, sy, 16, 16)
        ctx.fillStyle = COLORS.wallInDark
        for (let i = 0; i < 3; i++) ctx.fillRect(sx + i * 6, sy, 1, 16)
      } else {
        ctx.fillStyle = COLORS.wall
        ctx.fillRect(sx, sy, 16, 16)
      }
      ctx.fillStyle = COLORS.door
      ctx.fillRect(sx + 3, sy + 2, 10, 14)
      ctx.fillStyle = '#8a5a34'
      ctx.fillRect(sx + 4, sy + 3, 8, 12)
      ctx.fillStyle = '#f2c14e'
      ctx.fillRect(sx + 10, sy + 9, 1, 2)
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(sx + 4, sy + 3, 8, 1)
      break
    }
    case 's': {
      grassBase(ctx, sx, sy, tx, ty)
      ctx.fillStyle = '#6a4a2a'
      ctx.fillRect(sx + 7, sy + 7, 2, 8)
      ctx.fillStyle = '#b88a4a'
      ctx.fillRect(sx + 2, sy + 2, 12, 7)
      ctx.fillStyle = '#8a6234'
      ctx.fillRect(sx + 2, sy + 8, 12, 1)
      ctx.fillStyle = '#3a2a1a'
      ctx.fillRect(sx + 4, sy + 4, 8, 1)
      ctx.fillRect(sx + 4, sy + 6, 6, 1)
      break
    }
    case 'B': {
      // Bulletin board used by the field-request board.
      grassBase(ctx, sx, sy, tx, ty)
      ctx.fillStyle = '#6a4a2a'
      ctx.fillRect(sx + 3, sy + 7, 2, 8)
      ctx.fillRect(sx + 11, sy + 7, 2, 8)
      ctx.fillStyle = '#8a6234'
      ctx.fillRect(sx + 1, sy + 1, 14, 10)
      ctx.fillStyle = '#b88a4a'
      ctx.fillRect(sx + 2, sy + 2, 12, 8)
      ctx.fillStyle = '#d8b060'
      ctx.fillRect(sx + 2, sy + 2, 12, 2)
      ctx.fillStyle = '#f8f4e8'
      ctx.fillRect(sx + 4, sy + 5, 3, 3)
      ctx.fillRect(sx + 9, sy + 5, 3, 3)
      ctx.fillStyle = '#d94848'
      ctx.fillRect(sx + 5, sy + 6, 1, 1)
      ctx.fillRect(sx + 10, sy + 6, 1, 1)
      break
    }
    case 'b': {
      floorHere()
      ctx.fillStyle = COLORS.rockDark
      ctx.beginPath()
      ctx.ellipse(sx + 8, sy + 10, 6.5, 6, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = COLORS.rock
      ctx.beginPath()
      ctx.ellipse(sx + 7.5, sy + 9, 5.5, 5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#d0d0c0'
      ctx.fillRect(sx + 4, sy + 6, 3, 2)
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.fillRect(sx + 2, sy + 14, 12, 1)
      break
    }
    case '_': {
      floorBase(ctx, sx, sy, tx, ty)
      if (hash(tx, ty) > 0.92) speck(ctx, sx + 8, sy + 5, 2, 1)
      break
    }
    case 'w': {
      ctx.fillStyle = COLORS.wallIn
      ctx.fillRect(sx, sy, 16, 16)
      ctx.fillStyle = COLORS.wallInDark
      ctx.fillRect(sx + 5, sy, 1, 16)
      ctx.fillRect(sx + 11, sy, 1, 16)
      ctx.fillRect(sx, sy + 3, 16, 1)
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.fillRect(sx, sy + 13, 16, 3)
      break
    }
    case 'c': {
      floorBase(ctx, sx, sy, tx, ty)
      ctx.fillStyle = '#8a5a2a'
      ctx.fillRect(sx, sy + 2, 16, 12)
      ctx.fillStyle = COLORS.counter
      ctx.fillRect(sx, sy + 2, 16, 3)
      ctx.fillStyle = '#d8a060'
      ctx.fillRect(sx, sy + 2, 16, 1)
      ctx.fillStyle = 'rgba(0,0,0,0.15)'
      ctx.fillRect(sx + 2, sy + 8, 12, 1)
      break
    }
    case 'm': {
      floorBase(ctx, sx, sy, tx, ty)
      ctx.fillStyle = '#5a8a4a'
      ctx.fillRect(sx + 2, sy + 2, 12, 12)
      break
    }
    case 'x': {
      // Scorched ash on the Crimson Trail.
      ctx.fillStyle = '#6a5a50'
      ctx.fillRect(sx, sy, 16, 16)
      const r = hash(tx, ty)
      ctx.fillStyle = '#5a4a42'
      if (r > 0.35) ctx.fillRect(sx + 2 + Math.floor(r * 9), sy + 5, 3, 2)
      if (r > 0.7) ctx.fillRect(sx + 8, sy + 11, 4, 2)
      ctx.fillStyle = '#c85a3a'
      if (r > 0.82) ctx.fillRect(sx + 4 + Math.floor(r * 7), sy + 8, 1, 1)
      break
    }
    case 'X': {
      // Slow lava pool; blocked so the trail has real edges.
      ctx.fillStyle = '#9a3024'
      ctx.fillRect(sx, sy, 16, 16)
      const wave = Math.sin(time * 1.6 + tx * 0.7 + ty * 0.5)
      ctx.fillStyle = '#e0642e'
      ctx.fillRect(sx + 2, sy + 5 + Math.round(wave * 2), 7, 2)
      ctx.fillRect(sx + 8, sy + 10 - Math.round(wave * 2), 6, 2)
      ctx.fillStyle = '#f4c25a'
      ctx.fillRect(sx + 4, sy + 6 + Math.round(wave * 2), 2, 1)
      ctx.fillRect(sx + 10, sy + 11 - Math.round(wave * 2), 2, 1)
      ctx.fillStyle = 'rgba(40,12,12,0.35)'
      ctx.fillRect(sx, sy + 14, 16, 2)
      break
    }
    case '^': {
      // Summit cliff wall.
      ctx.fillStyle = '#4e4548'
      ctx.fillRect(sx, sy, 16, 16)
      ctx.fillStyle = '#6e6264'
      ctx.fillRect(sx + 1, sy + 1, 14, 6)
      ctx.fillRect(sx + 3, sy + 9, 12, 5)
      ctx.fillStyle = '#3a3235'
      ctx.fillRect(sx, sy + 7, 16, 1)
      ctx.fillRect(sx + 2, sy + 14, 14, 1)
      ctx.fillRect(sx + 6, sy + 1, 1, 6)
      if (hash(tx, ty) > 0.55) {
        ctx.fillStyle = '#8a7a78'
        ctx.fillRect(sx + 9, sy + 3, 3, 2)
      }
      break
    }
    case 'A': {
      // The Crimson Shrine's altar crystal.
      ctx.fillStyle = '#2e2230'
      ctx.fillRect(sx, sy, 16, 16)
      ctx.fillStyle = '#4a3548'
      ctx.fillRect(sx + 2, sy + 11, 12, 4)
      ctx.fillStyle = '#6a4a5a'
      ctx.fillRect(sx + 4, sy + 9, 8, 3)
      ctx.fillStyle = '#d83a3a'
      ctx.beginPath()
      ctx.moveTo(sx + 8, sy + 1)
      ctx.lineTo(sx + 12, sy + 7)
      ctx.lineTo(sx + 8, sy + 10)
      ctx.lineTo(sx + 4, sy + 7)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#f4b04a'
      ctx.fillRect(sx + 7, sy + 4, 2, 3)
      const pulse = 0.25 + 0.15 * Math.sin(time * 2 + tx)
      ctx.fillStyle = `rgba(216,58,58,${pulse})`
      ctx.fillRect(sx + 1, sy + 1, 14, 14)
      break
    }
    default: {
      floorHere()
    }
  }
}
