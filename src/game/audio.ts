type Track = { bpm: number; lead: string[]; bass: string[]; drums?: string[] }

const SEMI: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }

function noteFreq(token: string): number | null {
  if (!token || token === '-' || token === '.') return null
  const m = /^([A-G]#?)(\d)$/.exec(token)
  if (!m) return null
  const midi = SEMI[m[1]] + (Number(m[2]) + 1) * 12
  return 440 * Math.pow(2, (midi - 69) / 12)
}

const T = (bpm: number, lead: string, bass: string, drums?: string): Track => ({
  bpm,
  lead: lead.trim().split(/\s+/),
  bass: bass.trim().split(/\s+/),
  drums: drums?.trim().split(/\s+/),
})

export const TRACKS: Record<string, Track> = {
  title: T(
    108,
    'E5 - G5 - C6 - B5 - G5 - E5 - D5 - C5 - D5 - E5 - G5 - A5 - G5 - - -',
    'C3 - - - G3 - - - A3 - - - F3 - - - C3 - - - G3 - - - F3 - G3 -',
  ),
  town: T(
    112,
    'C5 E5 G5 E5 A5 G5 E5 D5 C5 E5 G5 A5 G5 E5 D5 C5',
    'C3 - G3 - F3 - G3 - C3 - G3 - F3 - G3 -',
  ),
  route: T(
    124,
    'D5 F5 A5 F5 G5 B5 D6 B5 A5 F5 D5 F5 G5 A5 F5 D5',
    'D3 - A3 - G3 - D3 - D3 - A3 - C4 - A3 -',
    'k - s - k - s - k - s - k k s -',
  ),
  battle: T(
    148,
    'A4 C5 E5 A5 G5 E5 C5 E5 F5 A5 C6 A5 G5 E5 C5 -',
    'A2 - A2 - F2 - F2 - G2 - G2 - E2 - E2 -',
    'k s k s k s k s k s k s k s k k',
  ),
  gym: T(
    140,
    'D5 F5 A5 D6 C6 A5 F5 A5 Bb5 D6 F6 D6 C6 A5 F5 -',
    'D2 - D2 - Bb2 - Bb2 - C3 - C3 - A2 - A2 -',
    'k s k s k s k s k s k s k s k k',
  ),
  victory: T(
    132,
    'C5 C5 C5 C5 G4 A4 C5 - D5 D5 D5 D5 A4 B4 C5 -',
    'C3 - - - G3 - - - F3 - - - G3 - - -',
  ),
  harbor: T(
    96,
    'G4 B4 D5 B4 C5 E5 G5 E5 D5 F#5 A5 F#5 G5 B5 D6 -',
    'G2 - D3 - C3 - E3 - D3 - A2 - G2 - D3 -',
    'k - - s - - k - k - - s - - k -',
  ),
  voltage: T(
    152,
    'E5 E5 G5 B5 A5 G5 E5 D5 E5 G5 B5 D6 C6 B5 G5 E5',
    'E2 - E2 - C3 - C3 - D3 - D3 - B2 - B2 -',
    'k s k s k s k s k s k s k s k k',
  ),
  summit: T(
    120,
    'D5 F5 A5 D6 C6 A5 F5 D5 E5 G5 B5 E6 D6 B5 G5 A5',
    'D3 - A3 - Bb2 - F3 - G2 - D3 - A2 - C3 -',
    'k - s - k - s - k - s - k k s -',
  ),
  crimson: T(
    156,
    'C5 D5 E5 G5 A5 G5 E5 D5 C5 E5 G5 C6 B5 G5 E5 D5',
    'C2 - C2 - G2 - G2 - A2 - A2 - F2 - G2 -',
    'k s k s k s k s k s k s k s k k',
  ),
  shrine: T(
    84,
    'A4 - C5 - E5 - D5 - C5 - B4 - A4 - - -',
    'A2 - - - E3 - - - F3 - - - E3 - - -',
  ),
  frontier_boss: T(
    164,
    'D5 F5 A5 D6 C6 A5 F5 A5 Bb5 D6 F6 D6 C6 A5 F5 D5',
    'D2 - D2 - Bb2 - Bb2 - C3 - C3 - A2 - A2 -',
    'k s k s k s k s k s k s k s k k',
  ),
  ending: T(
    96,
    'C5 E5 G5 C6 B5 G5 E5 G5 A5 G5 E5 D5 C5 E5 G5 -',
    'C3 - G3 - A3 - E3 - F3 - C3 - G2 - C3 -',
    'k - - s - - k - k - - s - - k -',
  ),
}

export class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private timer: number | null = null
  private jingleTimer: number | null = null
  private step = 0
  private nextTime = 0
  private trackName: string | null = null
  private musicVolume = 1
  private sfxVolume = 1
  muted = false

  constructor() {
    try {
      this.muted = localStorage.getItem('pbc-muted') === '1'
    } catch {
      /* ignore */
    }
  }

  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.55
      this.master.connect(this.ctx.destination)
      if (this.trackName) this.play(this.trackName)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    try {
      localStorage.setItem('pbc-muted', muted ? '1' : '0')
    } catch {
      /* ignore */
    }
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.02)
  }

  /** Set independent music and effect levels in the 0..1 gain range. */
  setVolumes(music: number, sfx: number) {
    this.musicVolume = Math.max(0, Math.min(1, music))
    this.sfxVolume = Math.max(0, Math.min(1, sfx))
  }

  play(name: string) {
    if (this.trackName === name && this.timer !== null) return
    this.trackName = name
    if (!this.ctx || !this.master) return
    this.stopScheduler()
    const track = TRACKS[name]
    if (!track) return
    this.step = 0
    this.nextTime = this.ctx.currentTime + 0.06
    this.timer = window.setInterval(() => this.schedule(), 25)
  }

  /** Play a short fanfare, then hand the speakers back to the given track. */
  playJingle(name: string, seconds: number, then?: string) {
    this.clearJingle()
    this.play(name)
    if (!then) return
    this.jingleTimer = window.setTimeout(() => {
      this.jingleTimer = null
      this.play(then)
    }, seconds * 1000)
  }

  stop() {
    this.trackName = null
    this.clearJingle()
    this.stopScheduler()
  }

  private stopScheduler() {
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
  }

  private clearJingle() {
    if (this.jingleTimer !== null) {
      window.clearTimeout(this.jingleTimer)
      this.jingleTimer = null
    }
  }

  private schedule() {
    const ctx = this.ctx
    const track = this.trackName ? TRACKS[this.trackName] : null
    if (!ctx || !track) return
    const stepDur = 60 / track.bpm / 2
    while (this.nextTime < ctx.currentTime + 0.15) {
      const i = this.step % track.lead.length
      const lead = track.lead[i]
      const bass = track.bass[i % track.bass.length]
      if (this.musicVolume > 0 && lead && lead !== '-') {
        this.blip(noteFreq(lead), this.nextTime, stepDur * 0.9, 'square', 0.045 * this.musicVolume)
      }
      if (this.musicVolume > 0 && bass && bass !== '-') {
        this.blip(noteFreq(bass), this.nextTime, stepDur * 1.7, 'triangle', 0.06 * this.musicVolume)
      }
      if (this.musicVolume > 0 && track.drums && track.drums[i % track.drums.length] === 'k') {
        this.noise(this.nextTime, 0.03, 0.03 * this.musicVolume)
      }
      this.nextTime += stepDur
      this.step += 1
    }
  }

  private blip(freq: number | null, when: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx || !this.master || !freq) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(vol, when + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(when)
    osc.stop(when + dur + 0.02)
  }

  private noise(when: number, dur: number, vol: number) {
    if (!this.ctx || !this.master) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(140, when)
    osc.frequency.exponentialRampToValueAtTime(40, when + dur)
    gain.gain.setValueAtTime(vol, when)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(when)
    osc.stop(when + dur + 0.02)
  }

  sfx(name: string) {
    if (!this.ctx || !this.master || this.sfxVolume <= 0) return
    const t = this.ctx.currentTime
    const seq: Record<string, { f: number[]; d: number; type: OscillatorType; vol: number }> = {
      select: { f: [880], d: 0.05, type: 'square', vol: 0.06 },
      confirm: { f: [660, 990], d: 0.06, type: 'square', vol: 0.07 },
      cancel: { f: [440, 330], d: 0.06, type: 'square', vol: 0.06 },
      bump: { f: [120], d: 0.09, type: 'square', vol: 0.08 },
      hit: { f: [220, 110], d: 0.07, type: 'square', vol: 0.1 },
      superhit: { f: [330, 180, 90], d: 0.07, type: 'square', vol: 0.11 },
      faint: { f: [440, 330, 220, 110], d: 0.1, type: 'triangle', vol: 0.1 },
      heal: { f: [523, 659, 784, 1046], d: 0.1, type: 'triangle', vol: 0.08 },
      level: { f: [523, 659, 784, 1046, 1318], d: 0.08, type: 'square', vol: 0.07 },
      catch: { f: [440, 660, 880], d: 0.1, type: 'square', vol: 0.08 },
      badge: { f: [523, 659, 784, 1046, 784, 1046], d: 0.12, type: 'square', vol: 0.08 },
      encounter: { f: [330, 494, 660, 494], d: 0.08, type: 'square', vol: 0.09 },
    }
    const s = seq[name]
    if (!s) return
    s.f.forEach((f, i) => this.blip(f, t + i * s.d, s.d * 0.95, s.type, s.vol * this.sfxVolume))
  }
}
