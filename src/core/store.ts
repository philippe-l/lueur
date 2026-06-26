// ============================================================
// Store zustand — état musical + UI partagé.
// React le lit via les hooks (réactif) ; le moteur audio/génératif
// le lit via getState() (non réactif, hors cycle de rendu).
// Agnostique : zustand fonctionne aussi en React Native.
// ============================================================
import { create } from 'zustand'
import type { FacePreset } from './types.ts'
import { defaultFaces } from './presets.ts'
import { SCALES_MAP, DEFAULT_SCALE, DEFAULT_ROOT, DEFAULT_OCTAVES } from './scales.ts'

export type PanelMode =
  | { type: 'face'; faceIndex: number; advanced: boolean }
  | { type: 'global' }
  | null

export interface LueurState {
  // démarrage (geste utilisateur -> audio)
  started: boolean
  begin: () => void

  // gamme & vie
  root: number
  octaves: number
  scaleName: string
  scale: number[]
  density: number
  seedDecay: number
  setScaleName: (name: string) => void
  setRoot: (v: number) => void
  setOctaves: (v: number) => void
  setDensity: (v: number) => void
  setSeedDecay: (v: number) => void

  // instruments
  faces: FacePreset[]
  updateFace: (i: number, patch: Partial<FacePreset>) => void
  setFaces: (faces: FacePreset[]) => void

  // panneau de réglages
  panel: PanelMode
  openFace: (i: number) => void
  openGlobal: () => void
  setAdvanced: (advanced: boolean) => void
  closePanel: () => void

  // toast éphémère
  toast: string | null
  toastId: number
  showToast: (msg: string) => void

  // "poke" : réveille le dock (live -> idle après un délai)
  pokeId: number
  poke: () => void

  // incrémenté à chaque chargement de preset (re-amorce les sliders du panneau)
  configVersion: number
  bumpConfig: () => void
}

export const useLueur = create<LueurState>((set) => ({
  started: false,
  begin: () => set({ started: true }),

  root: DEFAULT_ROOT,
  octaves: DEFAULT_OCTAVES,
  scaleName: DEFAULT_SCALE,
  scale: SCALES_MAP[DEFAULT_SCALE],
  density: 0.4,
  seedDecay: 0.84,
  setScaleName: (name) => set({ scaleName: name, scale: SCALES_MAP[name] ?? SCALES_MAP[DEFAULT_SCALE] }),
  setRoot: (v) => set({ root: v }),
  setOctaves: (v) => set({ octaves: Math.round(v) }),
  setDensity: (v) => set({ density: v }),
  setSeedDecay: (v) => set({ seedDecay: v }),

  faces: defaultFaces(),
  updateFace: (i, patch) =>
    set((s) => {
      const faces = s.faces.slice()
      faces[i] = { ...faces[i], ...patch }
      return { faces }
    }),
  setFaces: (faces) => set({ faces: faces.map((f) => ({ ...f })) }),

  panel: null,
  openFace: (i) => set({ panel: { type: 'face', faceIndex: i, advanced: false } }),
  openGlobal: () => set({ panel: { type: 'global' } }),
  setAdvanced: (advanced) =>
    set((s) => (s.panel && s.panel.type === 'face' ? { panel: { ...s.panel, advanced } } : {})),
  closePanel: () => set({ panel: null }),

  toast: null,
  toastId: 0,
  showToast: (msg) => set((s) => ({ toast: msg, toastId: s.toastId + 1 })),

  pokeId: 0,
  poke: () => set((s) => ({ pokeId: s.pokeId + 1 })),

  configVersion: 0,
  bumpConfig: () => set((s) => ({ configVersion: s.configVersion + 1 })),
}))
