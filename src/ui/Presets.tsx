import { useState } from 'react'
import { useLueur } from '../core/store.ts'
import { usePresets } from '../storage/presets.ts'
import { useEngine } from './EngineContext.ts'
import { captureConfig, applyConfig, defaultConfig } from './config.ts'

export function PresetsSection() {
  const engine = useEngine()
  const presets = usePresets((s) => s.presets)
  const save = usePresets((s) => s.save)
  const remove = usePresets((s) => s.remove)
  const showToast = useLueur((s) => s.showToast)
  const [name, setName] = useState('')

  if (!engine) return null

  const onSave = () => {
    save(name, captureConfig(engine))
    setName('')
    showToast('preset sauvegardé')
  }

  return (
    <div className="presets">
      <div className="sec-h">Presets</div>
      <div className="preset-new">
        <input
          className="preset-name"
          type="text"
          placeholder="nom du preset"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onSave() }}
        />
        <button className="ctrl" onClick={onSave}>Sauver</button>
      </div>

      {presets.length > 0 && (
        <ul className="preset-list">
          {presets.map((p) => (
            <li key={p.id} className="preset-item">
              <button
                className="preset-load"
                onClick={() => { applyConfig(engine, p.config); showToast(`« ${p.name} » chargé`) }}
              >
                {p.name}
              </button>
              <button
                className="preset-del"
                aria-label={`Supprimer ${p.name}`}
                onClick={() => remove(p.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        className="ctrl preset-reset"
        onClick={() => { applyConfig(engine, defaultConfig()); showToast('réglages par défaut') }}
      >
        Réinitialiser
      </button>
    </div>
  )
}
