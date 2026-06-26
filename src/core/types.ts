// ============================================================
// Types partagés — cœur agnostique (réutilisable web ↔ React Native)
// Aucune dépendance plateforme ici.
// ============================================================

export type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth'

/** Preset d'un instrument = une face du cube. */
export interface FacePreset {
  id: string
  name: string
  hue: number
  wave: Wave
  partial: number
  matiere: number
  octave: number
  bright: number
  attack: number
  releaseScale: number
  space: number
  lifeMult: number
  period: [number, number]
}

/** Paramètres d'une note jouée. */
export interface NoteParams {
  length: number
  gain: number
  pan: number
}

/**
 * Contrat du moteur audio. Implémenté aujourd'hui par WebAudioEngine
 * (Web Audio API) ; demain par un moteur natif (react-native-audio-api)
 * derrière la même interface. Le cœur ne dépend QUE de ça.
 */
export interface AudioEngine {
  /** Temps courant du contexte audio, en secondes. */
  now(): number
  /** Reprend le contexte (geste utilisateur requis sur le web). */
  resume(): Promise<void>
  /** Joue une note d'un instrument à l'instant `when`. */
  playNote(face: FacePreset, freq: number, when: number, params: NoteParams): void
}

/** Une ride visuelle à émettre sur une face du cube. */
export interface RippleEvent {
  /** Index de la face du cube (0..5). */
  cubeFace: number
  x: number
  y: number
  length: number
  intensity: number
}

/** Instantané complet des réglages (export / preset). */
export interface LueurConfig {
  master: { gain: number }
  comp: { threshold: number; ratio: number; attack: number; release: number }
  espace: {
    reverbWet: number
    reverbSeconds: number
    reverbDecay: number
    delayTime: number
    delayFeedback: number
    delayFilterHz: number
    delayWet: number
  }
  gamme: {
    root: number
    octaves: number
    scale: string
    voiceCap: number
    density: number
    seedDecay: number
  }
  faces: FacePreset[]
}

/** Un preset nommé et persistant. */
export interface SavedPreset {
  id: string
  name: string
  config: LueurConfig
  createdAt: number
}
