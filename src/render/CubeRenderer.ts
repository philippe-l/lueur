// ============================================================
// Rendu — cube Three.js + 6 canvas 2D posés en textures.
// Port fidèle de lueur-cube.html. Impératif, hors React (60 fps).
// Demain en RN : react-three-fiber + react-native-skia derrière
// une interface équivalente.
// ============================================================
import * as THREE from 'three'
import type { FacePreset, RippleEvent } from '../core/types.ts'
import type { Seed } from '../core/engine.ts'

export const FSIZE = 512
const IDLE_SPEED = 0.0016 // vitesse de croisière (le cube "vit tout seul")

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const rand = (a: number, b: number) => a + Math.random() * (b - a)

interface Ripple {
  hue: number
  x: number
  y: number
  age: number
  dur: number
  maxR: number
  intensity: number
}
interface Dust {
  x: number
  y: number
  z: number
  s: number
}
interface CubeFace {
  instIndex: number
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  tex: THREE.CanvasTexture
  ripples: Ripple[]
  dust: Dust[]
}

export interface PickResult {
  /** materialIndex de la face touchée (0..5). */
  mi: number
  u: number
  v: number
  point: THREE.Vector3
}

export interface RendererDeps {
  canvas: HTMLCanvasElement
  /** CUBE_MAP : materialIndex -> index d'instrument. */
  cubeMap: number[]
  /** Preset courant d'un instrument (reflète les éditions live). */
  getFace: (instIndex: number) => FacePreset
  /** Graines vivantes (pour dessiner les gouttes). */
  getSeeds: () => Seed[]
  reduceMotion: boolean
}

export class CubeRenderer {
  private readonly deps: RendererDeps
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly cubeGroup: THREE.Group
  private readonly cubeMesh: THREE.Mesh
  private readonly cubeFaces: CubeFace[] = []
  private readonly ray = new THREE.Raycaster()

  private raf = 0
  private t0 = performance.now() / 1000
  private last = this.t0
  private rotVel = { x: 0, y: IDLE_SPEED }
  private dragging = false
  private hoverFace = -1

  constructor(deps: RendererDeps) {
    this.deps = deps
    const { canvas, cubeMap } = deps

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)
    this.camera.position.set(0, 0, 5)

    this.cubeGroup = new THREE.Group()
    this.scene.add(this.cubeGroup)

    const geo = new THREE.BoxGeometry(2, 2, 2)
    const mats: THREE.MeshBasicMaterial[] = []
    for (let i = 0; i < 6; i++) {
      const face = this.makeFace(cubeMap[i])
      this.cubeFaces.push(face)
      mats.push(new THREE.MeshBasicMaterial({ map: face.tex }))
    }
    this.cubeMesh = new THREE.Mesh(geo, mats)
    this.cubeGroup.add(this.cubeMesh)

    // arêtes douces pour la lisibilité du volume
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0xe7e9f5, transparent: true, opacity: 0.18 }),
    )
    this.cubeGroup.add(edges)

    // orientation initiale : surtout de face (grande cible), léger biais de volume
    this.cubeGroup.rotation.set(-0.24, 0.42, 0)

    this.resize()
  }

  private makeFace(instIndex: number): CubeFace {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = FSIZE
    const ctx = canvas.getContext('2d')!
    const dust: Dust[] = []
    for (let i = 0; i < 34; i++) {
      dust.push({ x: Math.random(), y: Math.random(), z: rand(0.3, 1), s: rand(1.2, 3.2) })
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.anisotropy = 4
    tex.colorSpace = THREE.SRGBColorSpace
    return { instIndex, canvas, ctx, tex, ripples: [], dust }
  }

  // cadre le cube ENTIER quelle que soit la fenêtre (sphère englobante).
  private fitCamera(): void {
    const vFov = (this.camera.fov * Math.PI) / 180
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect)
    const r = 1.85
    const distV = r / Math.sin(vFov / 2)
    const distH = r / Math.sin(hFov / 2)
    this.camera.position.z = Math.max(distV, distH)
  }

  resize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.fitCamera()
  }

  // ---- interaction (pilotée par le composant Scene) ----
  pick(cx: number, cy: number): PickResult | null {
    const ndc = new THREE.Vector2(
      (cx / window.innerWidth) * 2 - 1,
      -(cy / window.innerHeight) * 2 + 1,
    )
    this.ray.setFromCamera(ndc, this.camera)
    const hits = this.ray.intersectObject(this.cubeMesh, false)
    if (!hits.length) return null
    const h = hits[0]
    if (h.face == null || h.uv == null) return null
    return { mi: h.face.materialIndex, u: h.uv.x, v: h.uv.y, point: h.point }
  }

  setHoverFace(mi: number): void {
    this.hoverFace = mi
  }

  setDragging(b: boolean): void {
    this.dragging = b
  }

  /** Glisser : tourne le cube et transmet l'élan à la rotation continue. */
  rotateBy(dx: number, dy: number): void {
    const k = 0.006
    this.cubeGroup.rotation.y += dx * k
    this.cubeGroup.rotation.x += dy * k
    this.rotVel.y = dx * k
    this.rotVel.x = dy * k
  }

  spawnRipple(e: RippleEvent): void {
    const f = this.cubeFaces[e.cubeFace]
    if (!f) return
    const maxR = clamp(FSIZE * 0.12 + (e.length / 8) * FSIZE * 0.78, 16, FSIZE * 0.95)
    const dur = clamp(1.0 + e.length * 1.0, 1.0, 9)
    const hue = this.deps.getFace(f.instIndex).hue
    f.ripples.push({ hue, x: e.x, y: e.y, age: 0, dur, maxR, intensity: e.intensity })
  }

  private drawFace(f: CubeFace, myIndex: number, t: number, dt: number): void {
    const ctx = f.ctx
    const hue = this.deps.getFace(f.instIndex).hue
    const S = FSIZE

    // fond teinté
    ctx.globalCompositeOperation = 'source-over'
    const g = ctx.createLinearGradient(0, 0, 0, S)
    g.addColorStop(0, '#0a0d1f')
    g.addColorStop(1, '#05060e')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)
    const cg = ctx.createLinearGradient(0, 0, 0, S)
    cg.addColorStop(0, `hsla(${hue},60%,50%,0.10)`)
    cg.addColorStop(1, `hsla(${hue},60%,40%,0.0)`)
    ctx.fillStyle = cg
    ctx.fillRect(0, 0, S, S)

    ctx.globalCompositeOperation = 'lighter'
    // poussières
    const drift = this.deps.reduceMotion ? 0.15 : 1
    for (const d of f.dust) {
      d.y -= dt * 0.006 * d.z * drift
      if (d.y < 0) d.y += 1
      const px = (d.x + Math.sin(t * 0.05 * d.z) * 0.01) * S
      const py = d.y * S
      ctx.fillStyle = `rgba(150,165,220,${0.05 + d.z * 0.07})`
      ctx.fillRect(px, py, d.s, d.s)
    }
    // gouttes vivantes de cette face
    for (const s of this.deps.getSeeds()) {
      if (s.cubeFace !== myIndex) continue
      const pulse = 0.6 + 0.4 * Math.sin(t * 1.6 + s.x * 0.05)
      const rr = 4 + 6 * s.life * pulse
      const grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr * 4)
      grd.addColorStop(0, `hsla(${hue},85%,72%,${0.24 * s.life})`)
      grd.addColorStop(1, `hsla(${hue},85%,60%,0)`)
      ctx.fillStyle = grd
      ctx.beginPath()
      ctx.arc(s.x, s.y, rr * 4, 0, Math.PI * 2)
      ctx.fill()
    }
    // rides
    for (let i = f.ripples.length - 1; i >= 0; i--) {
      const b = f.ripples[i]
      b.age += dt
      const p = b.age / b.dur
      if (p >= 1) {
        f.ripples.splice(i, 1)
        continue
      }
      const ease = 1 - Math.pow(1 - p, 2.4)
      const alpha = (1 - p) * b.intensity
      for (let r = 0; r < 3; r++) {
        const rr = b.maxR * ease - r * b.maxR * 0.15
        if (rr <= 0) continue
        ctx.beginPath()
        ctx.arc(b.x, b.y, rr, 0, Math.PI * 2)
        ctx.lineWidth = Math.max(1.2, (1 - p) * 6 * (1 - r * 0.25))
        ctx.strokeStyle = `hsla(${b.hue},82%,${66 - r * 6}%,${alpha * (1 - r * 0.28)})`
        ctx.stroke()
      }
      if (p < 0.5) {
        const ca = alpha * (1 - p * 2) * 0.85
        const cr = b.maxR * 0.5
        const cgr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, cr)
        cgr.addColorStop(0, `hsla(${b.hue},92%,82%,${ca})`)
        cgr.addColorStop(1, `hsla(${b.hue},92%,60%,0)`)
        ctx.fillStyle = cgr
        ctx.beginPath()
        ctx.arc(b.x, b.y, cr, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    // surbrillance de la face survolée — repère franc "où cliquer"
    if (myIndex === this.hoverFace) {
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = `hsla(${hue},80%,58%,0.07)`
      ctx.fillRect(0, 0, S, S)
      ctx.lineWidth = 10
      ctx.strokeStyle = `hsla(${hue},88%,74%,0.6)`
      const m = 16
      ctx.strokeRect(m, m, S - 2 * m, S - 2 * m)
    }
    ctx.globalCompositeOperation = 'source-over'
    f.tex.needsUpdate = true
  }

  private frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame)
    now /= 1000
    const t = now - this.t0
    const dt = Math.min(0.05, now - this.last)
    this.last = now

    if (!this.dragging) {
      this.cubeGroup.rotation.x += this.rotVel.x
      this.cubeGroup.rotation.y += this.rotVel.y
      this.rotVel.x *= 0.97
      this.rotVel.y *= 0.97
      const sp = Math.hypot(this.rotVel.x, this.rotVel.y) // un flick ralentit en douceur...
      if (sp < IDLE_SPEED) {
        // ...puis garde une rotation continue dans la direction du dernier geste
        if (sp < 1e-6) {
          this.rotVel.x = 0
          this.rotVel.y = IDLE_SPEED
        } else {
          const k = IDLE_SPEED / sp
          this.rotVel.x *= k
          this.rotVel.y *= k
        }
      }
    }

    for (let i = 0; i < this.cubeFaces.length; i++) {
      this.drawFace(this.cubeFaces[i], i, t, dt)
    }
    this.renderer.render(this.scene, this.camera)
  }

  start(): void {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }

  dispose(): void {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.renderer.dispose()
    for (const f of this.cubeFaces) f.tex.dispose()
  }
}
