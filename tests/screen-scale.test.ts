import { describe, expect, it } from 'vitest'
import { SCREEN_H, SCREEN_W } from '../src/game/constants'
import { screenScale } from '../src/ui/screenScale'

/** A desktop/laptop frame: the largest scale that fits both axes. */
const desktop = (width: number, height: number, dpr: number) =>
  screenScale({ width, height, dpr, narrow: false })

/** A phone: the canvas fills the frame width and the page scrolls. */
const narrow = (width: number, height: number, dpr: number) =>
  screenScale({ width, height, dpr, narrow: true })

/** The CSS size must map one backing pixel onto exactly one device pixel. */
function expectDevicePixelAlignment(scale: ReturnType<typeof screenScale>, dpr: number) {
  expect(scale.cssWidth * dpr).toBeCloseTo(scale.backingWidth, 6)
  expect(scale.cssHeight * dpr).toBeCloseTo(scale.backingHeight, 6)
  expect(scale.backingWidth).toBe(SCREEN_W * scale.n)
  expect(scale.backingHeight).toBe(SCREEN_H * scale.n)
}

describe('screen scale', () => {
  it('uses whole device pixels per game pixel at DPR 1', () => {
    const scale = desktop(480, 432, 1)
    expect(scale.fit).toBe(3)
    expect(scale.n).toBe(3)
    expect(scale.backingWidth).toBe(480)
    expect(scale.backingHeight).toBe(432)
    expect(scale.cssWidth).toBe(480)
    expect(scale.cssHeight).toBe(432)
    expectDevicePixelAlignment(scale, 1)
  })

  it('gives a retina screen twice the backing pixels for the same CSS size', () => {
    const scale = desktop(480, 432, 2)
    expect(scale.fit).toBe(3)
    expect(scale.n).toBe(6)
    expect(scale.backingWidth).toBe(960)
    expect(scale.backingHeight).toBe(864)
    expect(scale.cssWidth).toBe(480)
    expect(scale.cssHeight).toBe(432)
    expectDevicePixelAlignment(scale, 2)
  })

  it('rounds a fractional DPR down to a whole number of device pixels', () => {
    // floor(3 * 2.625) = floor(7.875) = 7
    const scale = desktop(480, 432, 2.625)
    expect(scale.n).toBe(7)
    expect(scale.backingWidth).toBe(1120)
    expect(scale.backingHeight).toBe(1008)
    // 1120 / 2.625 = 426.67 CSS px, still inside the 480 px frame.
    expect(scale.cssWidth).toBeCloseTo(426.6667, 3)
    expect(scale.cssWidth).toBeLessThanOrEqual(480)
    expect(scale.cssHeight).toBeLessThanOrEqual(432)
    expectDevicePixelAlignment(scale, 2.625)
  })

  it('uses three device pixels per game pixel at DPR 3', () => {
    const scale = desktop(480, 432, 3)
    expect(scale.n).toBe(9)
    expect(scale.backingWidth).toBe(1440)
    expect(scale.backingHeight).toBe(1296)
    expect(scale.cssWidth).toBe(480)
    expect(scale.cssHeight).toBe(432)
    expectDevicePixelAlignment(scale, 3)
  })

  it('never goes below one device pixel per game pixel on a tiny frame', () => {
    for (const scale of [desktop(40, 30, 1), desktop(100, 80, 3), narrow(80, 600, 2), desktop(0, 0, 1)]) {
      expect(scale.n).toBe(1)
      expect(scale.backingWidth).toBe(160)
      expect(scale.backingHeight).toBe(144)
    }
    // The CSS size then spills out of the frame rather than blurring the art.
    expect(desktop(100, 80, 3).cssWidth).toBeCloseTo(160 / 3, 6)
  })

  it('fills the width on a narrow screen', () => {
    const scale = narrow(360, 640, 2)
    expect(scale.fit).toBe(2.25)
    expect(scale.n).toBe(4)
    expect(scale.backingWidth).toBe(640)
    expect(scale.backingHeight).toBe(576)
    expect(scale.cssWidth).toBe(320)
    expect(scale.cssHeight).toBe(288)
    expect(scale.cssWidth).toBeLessThanOrEqual(360)
    expectDevicePixelAlignment(scale, 2)
  })

  it('fits the tighter axis on a desktop frame', () => {
    // 400/160 = 2.5 wide but 300/144 = 2.08 high, so the height decides.
    const scale = desktop(400, 300, 1)
    expect(scale.fit).toBeCloseTo(300 / 144, 6)
    expect(scale.n).toBe(2)
    expect(scale.cssWidth).toBe(320)
    expect(scale.cssHeight).toBe(288)
    expect(scale.cssWidth).toBeLessThanOrEqual(400)
    expect(scale.cssHeight).toBeLessThanOrEqual(300)
  })

  it('keeps 160*n inside the available device width on narrow screens', () => {
    const widths = [160, 320, 360, 375, 390, 412, 430, 480, 540]
    const dprs = [1, 1.5, 2, 2.625, 3]
    for (const width of widths) {
      for (const dpr of dprs) {
        const scale = narrow(width, 640, dpr)
        expect(Number.isInteger(scale.n)).toBe(true)
        expect(scale.n).toBeGreaterThanOrEqual(1)
        // 160 * n <= width * dpr is exactly what one-backing-pixel-per-device-pixel
        // requires; anything larger would need downscaling (blur).
        expect(scale.backingWidth).toBeLessThanOrEqual(width * dpr)
        expect(scale.cssWidth).toBeLessThanOrEqual(width + 1e-9)
        expectDevicePixelAlignment(scale, dpr)
      }
    }
  })

  it('rounds n down from fit * dpr instead of overshooting', () => {
    for (const dpr of [1, 2, 2.625, 3]) {
      for (const width of [200, 360, 480, 720]) {
        const scale = narrow(width, 800, dpr)
        const exact = scale.fit * dpr
        expect(scale.n).toBeLessThanOrEqual(exact)
        expect(scale.n).toBeGreaterThan(exact - 1)
      }
    }
  })

  it('falls back to sane values when the DPR or the frame is unusable', () => {
    for (const dpr of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const scale = desktop(480, 432, dpr)
      // Only a positive finite DPR is trusted; the others behave like DPR 1.
      const expected = Number.isFinite(dpr) && dpr > 0 ? dpr : 1
      expect(scale.n).toBe(Math.max(1, Math.floor(scale.fit * expected)))
      expect(scale.n).toBeGreaterThanOrEqual(1)
    }
    const empty = narrow(Number.NaN, Number.NaN, Number.NaN)
    expect(empty.fit).toBe(0)
    expect(empty.n).toBe(1)
    expect(empty.backingWidth).toBe(160)
    expect(empty.cssWidth).toBe(160)
    expect(empty.cssHeight).toBe(144)
  })
})
