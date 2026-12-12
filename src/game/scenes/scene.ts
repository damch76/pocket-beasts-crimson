export interface Scene {
  /** Opaque scenes clear what is below them; overlays set this to false. */
  opaque: boolean
  update(dt: number): void
  render(ctx: CanvasRenderingContext2D): void
  onPush?(): void
  onPop?(): void
}
