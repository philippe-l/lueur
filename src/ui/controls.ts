// ============================================================
// Schéma de contrôles (données) du panneau de réglages.
// Remplace faceItems/globalSections impératifs : chaque réglage est
// un objet { get, set } pointant vers le store ou le moteur audio.
// ============================================================
import { useLueur } from '../core/store.ts'
import { SCALES_MAP } from '../core/scales.ts'
import type { Wave, FacePreset } from '../core/types.ts'
import type { EngineController } from './EngineController.ts'

export interface RangeControl {
  kind: 'range'
  label: string
  basic?: boolean
  min: number
  max: number
  step: number
  get: () => number
  set: (v: number) => void
}
export interface SelectControl {
  kind: 'select'
  label: string
  basic?: boolean
  options: readonly string[]
  get: () => string
  set: (v: string) => void
}
export type Control = RangeControl | SelectControl

export interface Section {
  group: string
  controls: Control[]
}

export const WAVES: Wave[] = ['sine', 'triangle', 'square', 'sawtooth']

export function fmtVal(v: number, step: number): string {
  const d = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3
  return (+v).toFixed(d)
}

/** Réglages d'un instrument (face). `basic` = visible en mode simple. */
export function faceControls(i: number): Control[] {
  const face = () => useLueur.getState().faces[i]
  const upd = (patch: Partial<FacePreset>) => useLueur.getState().updateFace(i, patch)
  return [
    { kind: 'range', label: 'Matière', basic: true, min: 0.02, max: 0.6, step: 0.01, get: () => face().matiere, set: (v) => upd({ matiere: v }) },
    { kind: 'range', label: 'Brillance', basic: true, min: 0.6, max: 3.0, step: 0.01, get: () => face().bright, set: (v) => upd({ bright: v }) },
    { kind: 'range', label: 'Espace', basic: true, min: 0, max: 1, step: 0.01, get: () => face().space, set: (v) => upd({ space: v }) },
    { kind: 'range', label: 'Vie', basic: true, min: 0.4, max: 2.2, step: 0.01, get: () => face().lifeMult, set: (v) => upd({ lifeMult: v }) },
    { kind: 'select', label: 'Onde', options: WAVES, get: () => face().wave, set: (v) => upd({ wave: v as Wave }) },
    { kind: 'range', label: 'Partiel', min: 0.5, max: 6, step: 0.01, get: () => face().partial, set: (v) => upd({ partial: v }) },
    { kind: 'range', label: 'Octave', min: -1, max: 3, step: 1, get: () => face().octave, set: (v) => upd({ octave: Math.round(v) }) },
    { kind: 'range', label: 'Attaque', min: 0.004, max: 1.2, step: 0.002, get: () => face().attack, set: (v) => upd({ attack: v }) },
    { kind: 'range', label: 'Pouls min (s)', min: 1, max: 14, step: 0.1, get: () => face().period[0], set: (v) => upd({ period: [v, face().period[1]] }) },
    { kind: 'range', label: 'Pouls max (s)', min: 1, max: 16, step: 0.1, get: () => face().period[1], set: (v) => upd({ period: [face().period[0], v] }) },
    { kind: 'range', label: 'Teinte', min: 0, max: 360, step: 1, get: () => face().hue, set: (v) => upd({ hue: Math.round(v) }) },
  ]
}

/** Réglages généraux : master + espace via le moteur audio, gamme/vie via le store. */
export function globalSections(engine: EngineController): Section[] {
  const a = engine.audio
  const st = () => useLueur.getState()
  return [
    { group: 'Master', controls: [
      { kind: 'range', label: 'Volume', min: 0, max: 1, step: 0.01, get: () => a.getParams().masterGain, set: (v) => a.setParam('masterGain', v) },
      { kind: 'range', label: 'Comp seuil (dB)', min: -60, max: 0, step: 1, get: () => a.getParams().compThreshold, set: (v) => a.setParam('compThreshold', v) },
      { kind: 'range', label: 'Comp ratio', min: 1, max: 20, step: 0.5, get: () => a.getParams().compRatio, set: (v) => a.setParam('compRatio', v) },
      { kind: 'range', label: 'Comp attaque', min: 0, max: 0.2, step: 0.001, get: () => a.getParams().compAttack, set: (v) => a.setParam('compAttack', v) },
      { kind: 'range', label: 'Comp release', min: 0.02, max: 1, step: 0.01, get: () => a.getParams().compRelease, set: (v) => a.setParam('compRelease', v) },
    ] },
    { group: 'Espace (reverb + delay)', controls: [
      { kind: 'range', label: 'Reverb (wet)', min: 0, max: 2, step: 0.01, get: () => a.getParams().reverbWet, set: (v) => a.setParam('reverbWet', v) },
      { kind: 'range', label: 'Reverb durée (s)', min: 0.5, max: 6, step: 0.1, get: () => a.getParams().reverbSeconds, set: (v) => a.setParam('reverbSeconds', v) },
      { kind: 'range', label: 'Reverb decay', min: 0.5, max: 6, step: 0.1, get: () => a.getParams().reverbDecay, set: (v) => a.setParam('reverbDecay', v) },
      { kind: 'range', label: 'Delay temps (s)', min: 0, max: 1.5, step: 0.01, get: () => a.getParams().delayTime, set: (v) => a.setParam('delayTime', v) },
      { kind: 'range', label: 'Delay feedback', min: 0, max: 0.85, step: 0.01, get: () => a.getParams().delayFeedback, set: (v) => a.setParam('delayFeedback', v) },
      { kind: 'range', label: 'Delay filtre (Hz)', min: 200, max: 8000, step: 50, get: () => a.getParams().delayFilterHz, set: (v) => a.setParam('delayFilterHz', v) },
      { kind: 'range', label: 'Delay (wet)', min: 0, max: 1, step: 0.01, get: () => a.getParams().delayWet, set: (v) => a.setParam('delayWet', v) },
    ] },
    { group: 'Gamme & vie', controls: [
      { kind: 'range', label: 'Note racine (Hz)', min: 33, max: 165, step: 1, get: () => st().root, set: (v) => st().setRoot(v) },
      { kind: 'range', label: 'Octaves', min: 2, max: 6, step: 1, get: () => st().octaves, set: (v) => st().setOctaves(v) },
      { kind: 'select', label: 'Gamme', options: Object.keys(SCALES_MAP), get: () => st().scaleName, set: (v) => st().setScaleName(v) },
      { kind: 'range', label: 'Polyphonie max', min: 4, max: 32, step: 1, get: () => a.getParams().voiceCap, set: (v) => a.setParam('voiceCap', v) },
      { kind: 'range', label: 'Densité', min: 0, max: 1, step: 0.01, get: () => st().density, set: (v) => st().setDensity(v) },
      { kind: 'range', label: 'Décroissance seeds', min: 0.6, max: 0.98, step: 0.01, get: () => st().seedDecay, set: (v) => st().setSeedDecay(v) },
    ] },
  ]
}
