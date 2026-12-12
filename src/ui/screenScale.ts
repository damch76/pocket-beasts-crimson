import { SCREEN_H, SCREEN_W } from '../game/constants'

export interface ScreenScaleInput {
  /** CSS pixels available for the screen. */
  width: number
  height: number
  /** window.devicePixelRatio. */
  dpr: number
  /** Phone layout: the frame hugs the canvas, so only its width matters. */
  narrow: boolean
}

export interface ScreenScale {
  /** Device pixels per game pixel; never below 1. */
  n: number
  /** CSS pixels per game pixel before snapping to whole device pixels. */
  fit: number
  /** Backing store size, in device pixels. */
  backingWidth: number
  backingHeight: number
  /** Size on screen, in CSS pixels. One backing pixel is one device pixel. */
  cssWidth: number
  cssHeight: number
}

/**
 * Pick how many device pixels make up one logical game pixel.
 *
 * Scenes, sprites and fonts still draw in the 160x144 logical space; `Game.render`
 * applies the matching transform. Without this the 8px fonts were upscaled from a
 * 160x144 backing store and turned to blocks on a phone's DPR 2-3 screen.
 */
export function screenScale(input: ScreenScaleInput): ScreenScale {
  const dpr = Number.isFinite(input.dpr) && input.dpr > 0 ? input.dpr : 1
  const width = Number.isFinite(input.width) && input.width > 0 ? input.width : 0
  const height = Number.isFinite(input.height) && input.height > 0 ? input.height : 0

  // The CSS fit this replaced: fill the width on phones, otherwise the largest
  // whole-number-free scale that fits both axes.
  const fit = input.narrow ? width / SCREEN_W : Math.min(width / SCREEN_W, height / SCREEN_H)

  // Whole device pixels keep the pixel art sharp. A frame too small for even one
  // device pixel per game pixel still renders at 1x rather than blurring.
  const n = Math.max(1, Math.floor(fit * dpr))

  return {
    n,
    fit,
    backingWidth: SCREEN_W * n,
    backingHeight: SCREEN_H * n,
    // Deriving the CSS size from n (not fit) is what makes the browser map one
    // backing pixel onto exactly one device pixel.
    cssWidth: (SCREEN_W * n) / dpr,
    cssHeight: (SCREEN_H * n) / dpr,
  }
}
