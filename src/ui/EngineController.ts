// ============================================================
// EngineController — le pont entre React et les moteurs impératifs.
// Possède audio + génératif + renderer, gère les événements pointeur/
// clavier, et lit/écrit le store via getState() (hors cycle de rendu).
// ============================================================
import { useLueur } from '../core/store.ts'
import { CUBE_MAP } from '../core/presets.ts'
import { noteFreq } from '../core/scales.ts'
import { GenerativeEngine } from '../core/engine.ts'
import type { FacePreset } from '../core/types.ts'
import { WebAudioEngine } from '../audio/WebAudioEngine.ts'
import { CubeRenderer, FSIZE, type PickResult } from '../render/CubeRenderer.ts'

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export class EngineController {
  readonly audio: WebAudioEngine
  readonly gen: GenerativeEngine
  readonly renderer: CubeRenderer

  private spaceDown = false
  private dragging = false
  private lastX = 0
  private lastY = 0

  constructor(private canvas: HTMLCanvasElement) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const getFace = (i: number): FacePreset => useLueur.getState().faces[i]

    this.audio = new WebAudioEngine()
    this.gen = new GenerativeEngine({
      audio: this.audio,
      getFace,
      getParams: () => {
        const s = useLueur.getState()
        return { density: s.density, seedDecay: s.seedDecay }
      },
      onRipple: (e) => this.renderer.spawnRipple(e),
    })
    this.renderer = new CubeRenderer({
      canvas,
      cubeMap: CUBE_MAP,
      getFace,
      getSeeds: () => this.gen.seeds,
      reduceMotion,
    })

    this.renderer.start()
    this.gen.start()
    this.attach()
  }

  // ---- cycle de vie ----
  async begin(): Promise<void> {
    await this.audio.resume()
    const s = useLueur.getState()
    s.begin()
    s.poke()
  }

  calm(): void {
    this.gen.clear()
    useLueur.getState().poke()
  }

  dispose(): void {
    this.detach()
    this.gen.stop()
    this.renderer.dispose()
  }

  // ---- jouer une face ----
  private playPick(p: PickResult): void {
    const cf = p.mi
    const instIndex = CUBE_MAP[cf]
    const st = useLueur.getState()
    const inst = st.faces[instIndex]
    const yNorm = clamp(p.v, 0, 1)
    const localX = clamp(p.u, 0, 1)
    const length = 0.25 * Math.pow(8 / 0.25, localX) // gauche=court, droite=long
    const freq = noteFreq(yNorm, inst.octave, st.scale, st.root, st.octaves)
    const pan = clamp((p.point.x / 2) * 0.7, -1, 1)
    const x = localX * FSIZE
    const y = (1 - yNorm) * FSIZE
    this.audio.playNote(inst, freq, this.audio.now() + 0.01, { length, gain: 0.45, pan })
    this.renderer.spawnRipple({ cubeFace: cf, x, y, length, intensity: 1 })
    this.gen.addSeed(cf, instIndex, x, y, freq, length, pan)
    st.poke()
  }

  // ---- événements ----
  private attach(): void {
    const c = this.canvas
    c.addEventListener('pointerdown', this.onPointerDown)
    c.addEventListener('pointermove', this.onPointerMove)
    c.addEventListener('pointerup', this.onPointerUp)
    c.addEventListener('pointercancel', this.onPointerCancel)
    c.addEventListener('pointerleave', this.onPointerLeave)
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('resize', this.onResize)
  }

  private detach(): void {
    const c = this.canvas
    c.removeEventListener('pointerdown', this.onPointerDown)
    c.removeEventListener('pointermove', this.onPointerMove)
    c.removeEventListener('pointerup', this.onPointerUp)
    c.removeEventListener('pointercancel', this.onPointerCancel)
    c.removeEventListener('pointerleave', this.onPointerLeave)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('resize', this.onResize)
  }

  private onPointerDown = (e: PointerEvent): void => {
    const st = useLueur.getState()
    if (!st.started) return
    if (st.panel) {
      st.closePanel()
      return
    }
    if (this.spaceDown) {
      this.dragging = true
      this.renderer.setDragging(true)
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.canvas.style.cursor = 'grabbing'
      this.canvas.setPointerCapture?.(e.pointerId)
    } else {
      const p = this.renderer.pick(e.clientX, e.clientY)
      if (p) this.playPick(p)
    }
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (this.dragging) {
      const dx = e.clientX - this.lastX
      const dy = e.clientY - this.lastY
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.renderer.rotateBy(dx, dy)
      return
    }
    const st = useLueur.getState()
    if (st.started && !st.panel) {
      const p = this.renderer.pick(e.clientX, e.clientY)
      this.renderer.setHoverFace(p ? p.mi : -1)
    }
  }

  private onPointerUp = (): void => {
    if (this.dragging) {
      this.dragging = false
      this.renderer.setDragging(false)
      this.canvas.style.cursor = this.spaceDown ? 'grab' : 'crosshair'
    }
  }

  private onPointerCancel = (): void => {
    this.dragging = false
    this.renderer.setDragging(false)
    this.canvas.style.cursor = this.spaceDown ? 'grab' : 'crosshair'
  }

  private onPointerLeave = (): void => {
    this.renderer.setHoverFace(-1)
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const st = useLueur.getState()
    if (e.code === 'Space' && st.started && !st.panel) {
      this.spaceDown = true
      if (!this.dragging) this.canvas.style.cursor = 'grab'
      e.preventDefault()
      return
    }
    // 'd' : bascule les réglages généraux
    if ((e.key === 'd' || e.key === 'D') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (st.panel && st.panel.type === 'global') st.closePanel()
      else if (st.started) st.openGlobal()
      else st.showToast('démarre le son d’abord')
    }
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space') {
      this.spaceDown = false
      this.dragging = false
      this.renderer.setDragging(false)
      this.canvas.style.cursor = 'crosshair'
    }
  }

  private onResize = (): void => {
    this.renderer.resize()
  }
}
