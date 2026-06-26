// ============================================================
// Instruments (presets validés sur le proto 2D) — pur, agnostique.
// 6 instruments, du grave à l'aigu, une couleur par face.
// ============================================================
import type { FacePreset } from './types.ts'

export function defaultFaces(): FacePreset[] {
  return [
    { id: 'bourdon', name: 'bourdon', hue: 280, wave: 'sine', partial: 1.50, matiere: 0.28, octave: -1,
      bright: 0.65, attack: 0.55, releaseScale: 1.00, space: 0.85, lifeMult: 1.50, period: [9, 16] },
    { id: 'nappe', name: 'nappe', hue: 205, wave: 'sine', partial: 2.00, matiere: 0.20, octave: 0,
      bright: 1.00, attack: 0.45, releaseScale: 1.25, space: 0.72, lifeMult: 1.30, period: [6, 10] },
    { id: 'anche', name: 'anche', hue: 330, wave: 'sawtooth', partial: 2.00, matiere: 0.40, octave: 0,
      bright: 1.40, attack: 0.08, releaseScale: 1.00, space: 0.70, lifeMult: 1.10, period: [4, 8] },
    { id: 'cloche', name: 'cloche', hue: 149, wave: 'triangle', partial: 2.76, matiere: 0.34, octave: 1,
      bright: 2.33, attack: 0.012, releaseScale: 0.80, space: 0.58, lifeMult: 1.68, period: [6.6, 12.4] },
    { id: 'verre', name: 'verre', hue: 165, wave: 'square', partial: 3.01, matiere: 0.08, octave: -1,
      bright: 2.10, attack: 0.02, releaseScale: 0.62, space: 0.82, lifeMult: 1.81, period: [2.6, 9.3] },
    { id: 'éclat', name: 'éclat', hue: 40, wave: 'sawtooth', partial: 4.00, matiere: 0.16, octave: 2,
      bright: 2.20, attack: 0.006, releaseScale: 0.60, space: 0.50, lifeMult: 0.70, period: [2.2, 4.5] },
  ]
}

/**
 * Mappe les 6 materialIndex de la BoxGeometry vers les index d'instrument.
 * materialIndex : 0:+X 1:-X 2:+Y 3:-Y 4:+Z 5:-Z
 * Faces opposées = couleurs contrastées.
 * +X éclat · -X bourdon · +Y nappe · -Y anche · +Z cloche · -Z verre
 */
export const CUBE_MAP = [5, 0, 1, 2, 3, 4]
