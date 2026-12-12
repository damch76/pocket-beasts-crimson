import type { Dir } from '../types'

export interface Look {
  skin: string
  hair: string
  shirt: string
  pants: string
  cap?: string
  shoes: string
}

export const LOOKS: Record<string, Look> = {
  player: { skin: '#f0c090', hair: '#5a3a20', shirt: '#4a7fe0', pants: '#2a2a3a', cap: '#d94848', shoes: '#2a2020' },
  kid: { skin: '#f0c090', hair: '#5a3a20', shirt: '#4a8fe0', pants: '#34405a', shoes: '#2a2020' },
  woman: { skin: '#f0c090', hair: '#3a2a20', shirt: '#e07aa0', pants: '#5a4a6a', shoes: '#3a2a2a' },
  man: { skin: '#e8b888', hair: '#2a2a2a', shirt: '#6a8a4a', pants: '#3a3a4a', shoes: '#2a2020' },
  prof: { skin: '#f0c090', hair: '#c8c8c8', shirt: '#f0f0f0', pants: '#6a6a7a', shoes: '#3a3a3a' },
  nurse: { skin: '#f0c090', hair: '#e08aa0', shirt: '#f8f8f8', pants: '#f0f0f0', cap: '#f8f8f8', shoes: '#dedede' },
  clerk: { skin: '#e8b888', hair: '#6a4a20', shirt: '#e0d0a0', pants: '#4a4a5a', shoes: '#2a2020' },
  rival: { skin: '#f0c090', hair: '#2a2040', shirt: '#6a5ac8', pants: '#2a2a3a', cap: '#3a3ac8', shoes: '#2a2020' },
  leader: { skin: '#e8b888', hair: '#e07030', shirt: '#c85030', pants: '#4a2a20', shoes: '#2a2020' },
  scout: { skin: '#f0c090', hair: '#8a5a30', shirt: '#4aa070', pants: '#3a4a3a', cap: '#3aa070', shoes: '#2a2020' },
  hiker: { skin: '#e0b080', hair: '#5a3a20', shirt: '#a07040', pants: '#4a3a2a', shoes: '#2a2020' },
  sailor: { skin: '#e8b888', hair: '#3a2a20', shirt: '#f0f0f8', pants: '#3a4a7a', cap: '#f0f0f8', shoes: '#2a2020' },
  tutor: { skin: '#f0c090', hair: '#8a8a8a', shirt: '#6a4ab0', pants: '#3a304a', shoes: '#2a2020' },
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

/** Draws a 16x16 person sprite at (x, y), top-left. */
export function drawPerson(ctx: CanvasRenderingContext2D, x: number, y: number, dir: Dir, frame: number, look: Look, sit = false) {
  const walk = frame === 1
  ctx.save()
  // shadow
  ctx.fillStyle = 'rgba(20,16,24,0.18)'
  ctx.beginPath()
  ctx.ellipse(x + 8, y + 15, 5, 1.4, 0, 0, Math.PI * 2)
  ctx.fill()

  const legY = sit ? 13 : 12
  const shoeY = sit ? 15 : 14
  if (sit) {
    rect(ctx, x + 5, y + 12, 6, 3, look.pants)
    rect(ctx, x + 5, y + 15, 6, 1, look.shoes)
  } else {
    // legs with a simple two-frame gait
    rect(ctx, x + 5, y + legY, 2, walk ? 2 : 3, look.pants)
    rect(ctx, x + 9, y + legY, 2, walk ? 3 : 2, look.pants)
    rect(ctx, x + 5, y + shoeY, 2, 1, look.shoes)
    rect(ctx, x + 9, y + shoeY, 2, 1, look.shoes)
  }

  // torso
  rect(ctx, x + 4, y + 7, 8, 6, look.shirt)
  rect(ctx, x + 4, y + 7, 1, 6, 'rgba(20,16,24,0.18)')

  // arms and hands
  rect(ctx, x + 3, y + 8, 1, 4, look.shirt)
  rect(ctx, x + 12, y + 8, 1, 4, look.shirt)
  rect(ctx, x + 3, y + 11, 1, 1, look.skin)
  rect(ctx, x + 12, y + 11, 1, 1, look.skin)

  // head
  rect(ctx, x + 5, y + 2, 6, 6, look.skin)
  // ears
  rect(ctx, x + 4, y + 4, 1, 2, look.skin)
  rect(ctx, x + 11, y + 4, 1, 2, look.skin)

  // hair
  rect(ctx, x + 5, y + 1, 6, 2, look.hair)
  rect(ctx, x + 4, y + 2, 1, 3, look.hair)
  rect(ctx, x + 11, y + 2, 1, 3, look.hair)

  // cap
  if (look.cap) {
    rect(ctx, x + 4, y + 0, 8, 2, look.cap)
    if (dir === 'down') rect(ctx, x + 4, y + 2, 8, 1, look.cap)
    else if (dir === 'left') rect(ctx, x + 2, y + 2, 3, 1, look.cap)
    else if (dir === 'right') rect(ctx, x + 11, y + 2, 3, 1, look.cap)
  }

  // face
  const eye = '#241c30'
  if (dir === 'down') {
    rect(ctx, x + 6, y + 5, 1, 1, eye)
    rect(ctx, x + 9, y + 5, 1, 1, eye)
    rect(ctx, x + 7, y + 7, 2, 1, 'rgba(120,60,60,0.55)')
  } else if (dir === 'left') {
    rect(ctx, x + 5, y + 5, 1, 1, eye)
  } else if (dir === 'right') {
    rect(ctx, x + 10, y + 5, 1, 1, eye)
  }

  ctx.restore()
}

/** A tiny 8x8 ball icon. */
export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number) {
  rect(ctx, x + 1, y + 1, 6, 6, '#d94848')
  rect(ctx, x + 1, y + 3, 6, 3, '#f8f4e8')
  rect(ctx, x + 1, y + 1, 6, 1, '#a83030')
  rect(ctx, x + 3, y + 3, 2, 2, '#241c30')
  rect(ctx, x + 3, y + 3, 1, 1, '#f8f4e8')
  ctx.fillStyle = '#f8f4e8'
  ctx.fillRect(x + 0, y + 2, 1, 1)
  ctx.fillRect(x + 7, y + 2, 1, 1)
}
