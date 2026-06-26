// ============================================================
// Capture / application d'un instantané de réglages (LueurConfig).
// captureConfig : état courant -> objet. applyConfig : objet -> état.
// Pont entre le store (faces, gamme, vie) et le moteur audio.
// ============================================================
import { useLueur } from '../core/store.ts'
import { DEFAULT_ROOT, DEFAULT_OCTAVES, DEFAULT_SCALE } from '../core/scales.ts'
import { defaultFaces } from '../core/presets.ts'
import type { LueurConfig } from '../core/types.ts'
import type { EngineController } from './EngineController.ts'

export function captureConfig(engine: EngineController): LueurConfig {
  const s = useLueur.getState()
  const a = engine.audio.getParams()
  return {
    master: { gain: +a.masterGain.toFixed(3) },
    comp: { threshold: a.compThreshold, ratio: a.compRatio, attack: a.compAttack, release: a.compRelease },
    espace: {
      reverbWet: a.reverbWet, reverbSeconds: a.reverbSeconds, reverbDecay: a.reverbDecay,
      delayTime: a.delayTime, delayFeedback: a.delayFeedback, delayFilterHz: a.delayFilterHz, delayWet: a.delayWet,
    },
    gamme: { root: s.root, octaves: s.octaves, scale: s.scaleName, voiceCap: a.voiceCap, density: +s.density.toFixed(2), seedDecay: s.seedDecay },
    // deep-copy du tuple period pour ne pas partager le tableau avec le store
    faces: s.faces.map((f) => ({ ...f, period: [f.period[0], f.period[1]] as [number, number] })),
  }
}

export function applyConfig(engine: EngineController, cfg: LueurConfig): void {
  const st = useLueur.getState()
  const g = cfg.gamme
  st.setRoot(g.root)
  st.setOctaves(g.octaves)
  st.setScaleName(g.scale)
  st.setDensity(g.density)
  st.setSeedDecay(g.seedDecay)
  st.setFaces(cfg.faces)

  const a = engine.audio
  a.setParam('masterGain', cfg.master.gain)
  a.setParam('compThreshold', cfg.comp.threshold)
  a.setParam('compRatio', cfg.comp.ratio)
  a.setParam('compAttack', cfg.comp.attack)
  a.setParam('compRelease', cfg.comp.release)
  a.setParam('reverbWet', cfg.espace.reverbWet)
  a.setParam('reverbSeconds', cfg.espace.reverbSeconds)
  a.setParam('reverbDecay', cfg.espace.reverbDecay)
  a.setParam('delayTime', cfg.espace.delayTime)
  a.setParam('delayFeedback', cfg.espace.delayFeedback)
  a.setParam('delayFilterHz', cfg.espace.delayFilterHz)
  a.setParam('delayWet', cfg.espace.delayWet)
  a.setParam('voiceCap', g.voiceCap)

  st.bumpConfig()
}

export function defaultConfig(): LueurConfig {
  return {
    master: { gain: 0.85 },
    comp: { threshold: -16, ratio: 4, attack: 0.012, release: 0.3 },
    espace: { reverbWet: 1.78, reverbSeconds: 3.5, reverbDecay: 2.4, delayTime: 0.38, delayFeedback: 0.6, delayFilterHz: 3900, delayWet: 0.52 },
    gamme: { root: DEFAULT_ROOT, octaves: DEFAULT_OCTAVES, scale: DEFAULT_SCALE, voiceCap: 18, density: 0.4, seedDecay: 0.84 },
    faces: defaultFaces(),
  }
}

export function doCapture(engine: EngineController): void {
  const json = JSON.stringify(captureConfig(engine), null, 2)
  console.log('%cLUEUR — réglages capturés', 'color:#cfe2ff;font-weight:600')
  console.log(json)
  const show = useLueur.getState().showToast
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(json).then(() => show('réglages copiés'), () => show('voir la console'))
  } else {
    show('voir la console')
  }
}
