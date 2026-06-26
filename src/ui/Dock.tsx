import { useEffect, useState } from 'react'
import { useLueur } from '../core/store.ts'
import { useEngine } from './EngineContext.ts'

export function Dock() {
  const density = useLueur((s) => s.density)
  const setDensity = useLueur((s) => s.setDensity)
  const openGlobal = useLueur((s) => s.openGlobal)
  const pokeId = useLueur((s) => s.pokeId)
  const engine = useEngine()
  const [cls, setCls] = useState('')

  useEffect(() => {
    if (pokeId === 0) return
    setCls('live')
    const id = setTimeout(() => setCls('idle'), 4000)
    return () => clearTimeout(id)
  }, [pokeId])

  return (
    <div id="dock" className={cls}>
      <div className="dial">
        <span>Densité</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={density}
          onChange={(e) => setDensity(parseFloat(e.target.value))}
        />
        <button className="dial-cog" aria-label="Réglages généraux" onClick={openGlobal}>
          <svg viewBox="0 0 24 24">
            <line x1="4" y1="8" x2="20" y2="8" />
            <circle cx="15" cy="8" r="2.4" />
            <line x1="4" y1="16" x2="20" y2="16" />
            <circle cx="9" cy="16" r="2.4" />
          </svg>
        </button>
      </div>
      <button className="ctrl" onClick={() => engine?.calm()}>Apaiser</button>
    </div>
  )
}
