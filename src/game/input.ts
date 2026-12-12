import type { Btn } from './types'

export class Input {
  private held = new Set<Btn>()
  private prev = new Set<Btn>()
  private pending = new Set<Btn>()
  pressed = new Set<Btn>()

  press(btn: Btn) {
    if (!this.held.has(btn)) this.pending.add(btn)
    this.held.add(btn)
  }

  release(btn: Btn) {
    this.held.delete(btn)
  }

  isDown(btn: Btn): boolean {
    return this.held.has(btn)
  }

  justPressed(btn: Btn): boolean {
    return this.pressed.has(btn)
  }

  anyPressed(...btns: Btn[]): boolean {
    return btns.some((b) => this.pressed.has(b))
  }

  tick() {
    this.pressed = new Set<Btn>(this.pending)
    for (const b of this.held) {
      if (!this.prev.has(b)) this.pressed.add(b)
    }
    this.pending.clear()
    this.prev = new Set(this.held)
  }

  reset() {
    this.held.clear()
    this.prev.clear()
    this.pending.clear()
    this.pressed.clear()
  }
}

export const KEY_MAP: Record<string, Btn> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyZ: 'a',
  Space: 'a',
  KeyX: 'b',
  Escape: 'b',
  Backspace: 'b',
  Enter: 'start',
}
