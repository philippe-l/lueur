// ============================================================
// Moteur audio — Web Audio API.
// Port FIDÈLE du graphe validé (proto 2D). Aucune modif musicale.
// Implémente AudioEngine ; demain, react-native-audio-api fournira
// une implémentation native derrière la même interface.
// ============================================================
import type { AudioEngine, FacePreset, NoteParams } from '../core/types.ts'

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

interface Voice {
  env: GainNode
  oscs: OscillatorNode[]
}

/** Surface de réglage exposée au panneau "réglages généraux". */
export interface AudioParams {
  masterGain: number
  compThreshold: number
  compRatio: number
  compAttack: number
  compRelease: number
  reverbWet: number
  reverbSeconds: number
  reverbDecay: number
  delayTime: number
  delayFeedback: number
  delayFilterHz: number
  delayWet: number
  voiceCap: number
}

export class WebAudioEngine implements AudioEngine {
  private actx: AudioContext | null = null
  private master!: GainNode
  private comp!: DynamicsCompressorNode
  private spaceIn!: GainNode
  private conv!: ConvolverNode
  private convWet!: GainNode
  private delay!: DelayNode
  private fb!: GainNode
  private dlp!: BiquadFilterNode
  private delWet!: GainNode
  private readonly voices: Voice[] = []

  // DEBUG TEMPORAIRE — métriques pour le banc d'essai (à retirer)
  private noteCount = 0
  private lateCount = 0
  private voiceCap = 18
  private masterGain = 0.85
  private irSeconds = 3.5
  private irDecay = 2.4

  now(): number {
    return this.actx ? this.actx.currentTime : 0
  }

  // DEBUG TEMPORAIRE — état de sortie + métriques, lu par le banc d'essai.
  diag() {
    if (!this.actx) return null
    const d = this.actx.destination
    return {
      state: this.actx.state,
      sampleRate: this.actx.sampleRate,
      channels: d.channelCount,
      maxChannels: d.maxChannelCount,
      voices: this.voices.length,
      notes: this.noteCount,
      late: this.lateCount,
    }
  }

  async resume(): Promise<void> {
    if (!this.actx) this.init()
    if (this.actx!.state === 'suspended') await this.actx!.resume()
    // DEBUG TEMPORAIRE — à retirer
    const dst = this.actx!.destination
    console.log('[lueur audio] resume →', {
      state: this.actx!.state,
      sampleRate: this.actx!.sampleRate,
      destChannels: dst.channelCount,
      destMaxChannels: dst.maxChannelCount,
      baseLatency: (this.actx as AudioContext).baseLatency,
      currentTime: this.actx!.currentTime,
      masterGain: this.master?.gain.value,
    })
  }

  private init(): void {
    const actx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    this.actx = actx

    this.master = actx.createGain()
    this.master.gain.value = 0.0001
    this.comp = actx.createDynamicsCompressor()
    this.comp.threshold.value = -16
    this.comp.ratio.value = 4
    this.comp.attack.value = 0.012
    this.comp.release.value = 0.3
    this.master.connect(this.comp)
    this.comp.connect(actx.destination)

    this.spaceIn = actx.createGain()
    this.conv = actx.createConvolver()
    this.conv.buffer = this.makeIR(this.irSeconds, this.irDecay)
    this.convWet = actx.createGain()
    this.convWet.gain.value = 1.78
    this.spaceIn.connect(this.conv)
    this.conv.connect(this.convWet)
    this.convWet.connect(this.master)

    this.delay = actx.createDelay(2.0)
    this.delay.delayTime.value = 0.38
    this.fb = actx.createGain()
    this.fb.gain.value = 0.6
    this.dlp = actx.createBiquadFilter()
    this.dlp.type = 'lowpass'
    this.dlp.frequency.value = 3900
    this.delWet = actx.createGain()
    this.delWet.gain.value = 0.52
    this.spaceIn.connect(this.delay)
    this.delay.connect(this.dlp)
    this.dlp.connect(this.fb)
    this.fb.connect(this.delay)
    this.dlp.connect(this.delWet)
    this.delWet.connect(this.master)

    this.master.gain.exponentialRampToValueAtTime(this.masterGain, actx.currentTime + 2.2)
  }

  private makeIR(seconds = 3.5, decay = 2.4): AudioBuffer {
    const actx = this.actx!
    const rate = actx.sampleRate
    const len = Math.floor(rate * seconds)
    const ir = actx.createBuffer(2, len, rate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      for (let i = 0; i < len; i++) {
        const t = i / len
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay)
      }
    }
    return ir
  }

  private rebuildIR(): void {
    if (this.conv) this.conv.buffer = this.makeIR(this.irSeconds, this.irDecay)
  }

  private killVoice(v: Voice, t: number): void {
    try {
      v.env.gain.cancelScheduledValues(t)
      v.env.gain.setTargetAtTime(0.0001, t, 0.06)
      v.oscs.forEach((o) => {
        try { o.stop(t + 0.25) } catch { /* déjà arrêté */ }
      })
    } catch { /* noop */ }
  }

  playNote(face: FacePreset, freq: number, when: number, { length, gain, pan }: NoteParams): void {
    const actx = this.actx
    if (!actx) return

    // Garde anti-clic : ne JAMAIS planifier dans le passé. Si le thread
    // principal a pris du retard (rendu 60 fps, GC), `when` peut déjà être
    // dépassé → la rampe d'attaque s'effondre en saut = clic. On recale tout
    // sur `t0` (≥ currentTime). Purement technique, aucune modif musicale.
    const t0 = Math.max(when, actx.currentTime)

    // DEBUG TEMPORAIRE — métriques (à retirer)
    this.noteCount++
    if (when < actx.currentTime) this.lateCount++

    while (this.voices.length >= this.voiceCap) {
      const old = this.voices.shift()!
      this.killVoice(old, t0)
    }

    const o1 = actx.createOscillator()
    o1.type = face.wave
    o1.frequency.value = freq
    const o2 = actx.createOscillator()
    o2.type = face.wave === 'sine' ? 'sine' : 'triangle'
    o2.frequency.value = freq * face.partial * 1.001
    const o2g = actx.createGain()
    o2g.gain.value = face.matiere

    const filt = actx.createBiquadFilter()
    filt.type = 'lowpass'
    filt.frequency.setValueAtTime(freq * 6 * face.bright, t0)
    filt.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.4), t0 + length)

    const env = actx.createGain()
    env.gain.value = 0.0001
    const pn = actx.createStereoPanner()
    pn.pan.value = clamp(pan, -1, 1)

    o1.connect(filt)
    o2.connect(o2g)
    o2g.connect(filt)
    filt.connect(env)
    env.connect(pn)
    pn.connect(this.master)
    const sg = actx.createGain()
    sg.gain.value = face.space
    env.connect(sg)
    sg.connect(this.spaceIn)

    const a = clamp(face.attack * (0.6 + length / 10), 0.006, 1.2)
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.exponentialRampToValueAtTime(gain, t0 + a)
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + length)

    const stopAt = t0 + length + 0.05
    o1.start(t0)
    o2.start(t0)
    o1.stop(stopAt)
    o2.stop(stopAt)

    const v: Voice = { env, oscs: [o1, o2] }
    this.voices.push(v)
    o1.onended = () => {
      const i = this.voices.indexOf(v)
      if (i >= 0) this.voices.splice(i, 1)
      try {
        o1.disconnect(); o2.disconnect(); o2g.disconnect()
        filt.disconnect(); env.disconnect(); sg.disconnect(); pn.disconnect()
      } catch { /* déjà déconnecté */ }
    }
  }

  // ---- Réglages généraux (lus/écrits par le panneau) ----
  getParams(): AudioParams {
    if (!this.actx) {
      // Avant init : valeurs par défaut (le graphe les appliquera à l'init).
      return {
        masterGain: this.masterGain,
        compThreshold: -16, compRatio: 4, compAttack: 0.012, compRelease: 0.3,
        reverbWet: 1.78, reverbSeconds: this.irSeconds, reverbDecay: this.irDecay,
        delayTime: 0.38, delayFeedback: 0.6, delayFilterHz: 3900, delayWet: 0.52,
        voiceCap: this.voiceCap,
      }
    }
    return {
      masterGain: this.masterGain,
      compThreshold: this.comp.threshold.value,
      compRatio: this.comp.ratio.value,
      compAttack: this.comp.attack.value,
      compRelease: this.comp.release.value,
      reverbWet: this.convWet.gain.value,
      reverbSeconds: this.irSeconds,
      reverbDecay: this.irDecay,
      delayTime: this.delay.delayTime.value,
      delayFeedback: this.fb.gain.value,
      delayFilterHz: this.dlp.frequency.value,
      delayWet: this.delWet.gain.value,
      voiceCap: this.voiceCap,
    }
  }

  setParam<K extends keyof AudioParams>(key: K, value: number): void {
    const actx = this.actx
    if (!actx) return
    switch (key) {
      case 'masterGain': this.masterGain = value; this.master.gain.setTargetAtTime(value, actx.currentTime, 0.08); break
      case 'compThreshold': this.comp.threshold.value = value; break
      case 'compRatio': this.comp.ratio.value = value; break
      case 'compAttack': this.comp.attack.value = value; break
      case 'compRelease': this.comp.release.value = value; break
      case 'reverbWet': this.convWet.gain.value = value; break
      case 'reverbSeconds': this.irSeconds = value; this.rebuildIR(); break
      case 'reverbDecay': this.irDecay = value; this.rebuildIR(); break
      case 'delayTime': this.delay.delayTime.value = value; break
      case 'delayFeedback': this.fb.gain.value = value; break
      case 'delayFilterHz': this.dlp.frequency.value = value; break
      case 'delayWet': this.delWet.gain.value = value; break
      case 'voiceCap': this.voiceCap = Math.round(value); break
    }
  }
}
