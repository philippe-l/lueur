// ============================================================
// Moteur génératif — la "vie" du système. Pur & agnostique.
// Les graines (seeds) se rejouent seules et décroissent.
// L'audio et les rides sont injectés : aucune dépendance plateforme.
// ============================================================
import type { AudioEngine, FacePreset, RippleEvent } from './types.ts'

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const rand = (a: number, b: number) => a + Math.random() * (b - a)

export interface Seed {
  cubeFace: number
  instIndex: number
  x: number
  y: number
  freq: number
  length: number
  pan: number
  life: number
  next: number
}

export interface GenerativeDeps {
  audio: AudioEngine
  /** Résout le preset courant d'un instrument (reflète les éditions live). */
  getFace: (instIndex: number) => FacePreset
  /** Paramètres de vie, lus à chaque tick (source = le store). */
  getParams: () => { density: number; seedDecay: number }
  /** Émet une ride visuelle (branché sur le renderer). */
  onRipple: (e: RippleEvent) => void
}

export class GenerativeEngine {
  readonly seeds: Seed[] = []
  private timer: ReturnType<typeof setInterval> | null = null

  constructor(private deps: GenerativeDeps) {}

  private maxSeeds() {
    return Math.round(lerp(6, 26, this.deps.getParams().density))
  }

  private periodFor(face: FacePreset) {
    const base = rand(face.period[0], face.period[1])
    return base * face.lifeMult * lerp(1.9, 0.55, this.deps.getParams().density)
  }

  addSeed(
    cubeFace: number,
    instIndex: number,
    x: number,
    y: number,
    freq: number,
    length: number,
    pan: number,
  ) {
    const face = this.deps.getFace(instIndex)
    this.seeds.push({
      cubeFace, instIndex, x, y, freq, length, pan,
      life: 1,
      next: this.deps.audio.now() + this.periodFor(face),
    })
    while (this.seeds.length > this.maxSeeds()) this.seeds.shift()
  }

  /** Un pas du moteur : rejoue les graines dues, décroît, élague. */
  tick = () => {
    const { audio, getFace, getParams, onRipple } = this.deps
    const t = audio.now()
    const decay = getParams().seedDecay
    for (const s of this.seeds) {
      if (t >= s.next) {
        const face = getFace(s.instIndex)
        audio.playNote(face, s.freq, t + 0.02, { length: s.length, gain: 0.30 * s.life, pan: s.pan })
        onRipple({ cubeFace: s.cubeFace, x: s.x, y: s.y, length: s.length, intensity: 0.75 * s.life })
        s.life *= decay
        s.next = t + this.periodFor(face)
      }
    }
    for (let i = this.seeds.length - 1; i >= 0; i--) {
      if (this.seeds[i].life < 0.12) this.seeds.splice(i, 1)
    }
  }

  clear() {
    this.seeds.length = 0
  }

  start() {
    if (!this.timer) this.timer = setInterval(this.tick, 70)
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
}
