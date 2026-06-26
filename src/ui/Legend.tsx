import { useLueur } from '../core/store.ts'

export function Legend() {
  const faces = useLueur((s) => s.faces)
  const openFace = useLueur((s) => s.openFace)
  return (
    <div id="legend">
      {faces.map((f, i) => (
        <button
          key={f.id}
          className="leg"
          style={{ color: `hsla(${f.hue},55%,72%,.85)` }}
          onClick={() => openFace(i)}
        >
          <span className="dot" style={{ background: `hsl(${f.hue},70%,62%)` }} />
          <span>{f.name}</span>
        </button>
      ))}
    </div>
  )
}
