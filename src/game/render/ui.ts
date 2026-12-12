import { COLORS } from '../constants'

export function font(size: number): string {
  return `${size}px "Courier New", ui-monospace, monospace`
}

export function text(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  color: string = COLORS.ink,
  size = 8,
  align: CanvasTextAlign = 'left',
) {
  ctx.font = font(size)
  ctx.textBaseline = 'top'
  ctx.textAlign = align
  ctx.fillStyle = color
  ctx.fillText(str, Math.round(x), Math.round(y))
  ctx.textAlign = 'left'
}

export function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string = COLORS.box,
  edge: string = COLORS.boxEdge,
) {
  ctx.fillStyle = edge
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = fill
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fillRect(x + 2, y + 2, w - 4, 1)
  ctx.fillStyle = COLORS.boxShade
  ctx.fillRect(x + 2, y + h - 3, w - 4, 1)
}

export function wrapLines(ctx: CanvasRenderingContext2D, str: string, maxWidth: number): string[] {
  ctx.font = font(8)
  const lines: string[] = []
  for (const paragraph of str.split('\n')) {
    const words = paragraph.split(' ')
    let line = ''
    for (const word of words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line)
        line = word
      } else {
        line = test
      }
    }
    lines.push(line)
  }
  return lines
}

export function paginate(ctx: CanvasRenderingContext2D, str: string, maxWidth: number, maxLines = 3): string[][] {
  const lines = wrapLines(ctx, str, maxWidth)
  const pages: string[][] = []
  for (let i = 0; i < lines.length; i += maxLines) pages.push(lines.slice(i, i + maxLines))
  return pages.length ? pages : [['']]
}

export function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, color: string = COLORS.ink) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + 4, y + 3)
  ctx.lineTo(x, y + 6)
  ctx.closePath()
  ctx.fill()
}

export function drawMenu(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  items: string[],
  index: number,
  rowH = 12,
) {
  const h = items.length * rowH + 6
  panel(ctx, x, y, w, h)
  items.forEach((item, i) => {
    const ry = y + 4 + i * rowH
    if (i === index) {
      ctx.fillStyle = 'rgba(36,28,48,0.10)'
      ctx.fillRect(x + 3, ry - 1, w - 6, rowH)
      drawArrow(ctx, x + 5, ry + 2)
    }
    text(ctx, item, x + 12, ry, COLORS.ink, 8)
  })
}

export function hpBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number, h = 3) {
  const r = Math.max(0, Math.min(1, ratio))
  ctx.fillStyle = COLORS.ink
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = COLORS.boxShade
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2)
  const color = r > 0.5 ? COLORS.hpGreen : r > 0.2 ? COLORS.hpYellow : COLORS.hpRed
  ctx.fillStyle = color
  ctx.fillRect(x + 1, y + 1, Math.max(0, Math.round((w - 2) * r)), h - 2)
}

export function xpBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number) {
  ctx.fillStyle = COLORS.ink
  ctx.fillRect(x, y, w, 2)
  ctx.fillStyle = COLORS.xp
  ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, ratio))), 2)
}

export function typeChip(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, label.length * 5 + 6, 9)
  text(ctx, label.toUpperCase(), x + 3, y + 1, '#f8f4e8', 6)
}

export function fadeRect(ctx: CanvasRenderingContext2D, alpha: number) {
  if (alpha <= 0) return
  ctx.fillStyle = `rgba(10,8,14,${Math.max(0, Math.min(1, alpha))})`
  ctx.fillRect(0, 0, 160, 144)
}
