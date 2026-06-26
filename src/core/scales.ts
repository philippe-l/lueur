// ============================================================
// Gammes & fréquences — pur, agnostique.
// ============================================================

export const SCALES_MAP: Record<string, number[]> = {
  'penta mineure': [0, 3, 5, 7, 10],
  'penta majeure': [0, 2, 4, 7, 9],
  'majeure': [0, 2, 4, 5, 7, 9, 11],
  'mineure nat.': [0, 2, 3, 5, 7, 8, 10],
  'dorien': [0, 2, 3, 5, 7, 9, 10],
  'lydien': [0, 2, 4, 6, 7, 9, 11],
}

export const DEFAULT_SCALE = 'penta mineure'
export const DEFAULT_ROOT = 115
export const DEFAULT_OCTAVES = 3

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * Convertit une position verticale normalisée [0..1] en fréquence,
 * quantifiée sur la gamme courante. `octaveOffset` = octave de l'instrument.
 */
export function noteFreq(
  yNorm: number,
  octaveOffset: number,
  scale: number[],
  root: number,
  octaves: number,
): number {
  const steps = scale.length * octaves
  const i = clamp(Math.floor(yNorm * steps), 0, steps - 1)
  const oct = Math.floor(i / scale.length) + octaveOffset
  const deg = scale[i % scale.length]
  return root * Math.pow(2, (oct * 12 + deg) / 12)
}
