import { Fragment, useEffect, useRef, useState } from 'react'
import { useLueur, type PanelMode } from '../core/store.ts'
import { useEngine } from './EngineContext.ts'
import { doCapture } from './config.ts'
import { PresetsSection } from './Presets.tsx'
import {
  faceControls,
  globalSections,
  fmtVal,
  type Control,
  type RangeControl,
  type SelectControl,
} from './controls.ts'

// Une rangée slider : état local d'affichage, écrit la cible via control.set.
// (Le scrim masque le dock quand le panneau est ouvert : pas de désync externe.)
function RangeRow({ c }: { c: RangeControl }) {
  const [v, setV] = useState(c.get)
  return (
    <div className="row">
      <label>
        <span>{c.label}</span>
        <span className="val">{fmtVal(v, c.step)}</span>
      </label>
      <input
        type="range"
        min={c.min}
        max={c.max}
        step={c.step}
        value={v}
        onChange={(e) => {
          const n = parseFloat(e.target.value)
          setV(n)
          c.set(n)
        }}
      />
    </div>
  )
}

function SelectRow({ c }: { c: SelectControl }) {
  const [v, setV] = useState(c.get)
  return (
    <div className="row">
      <label>
        <span>{c.label}</span>
      </label>
      <select
        className="sel"
        value={v}
        onChange={(e) => {
          setV(e.target.value)
          c.set(e.target.value)
        }}
      >
        {c.options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  )
}

function ControlRow({ c }: { c: Control }) {
  return c.kind === 'select' ? <SelectRow c={c} /> : <RangeRow c={c} />
}

function FacePanelBody({ i, advanced }: { i: number; advanced: boolean }) {
  const face = useLueur((s) => s.faces[i])
  const setAdvanced = useLueur((s) => s.setAdvanced)
  const closePanel = useLueur((s) => s.closePanel)
  const controls = faceControls(i).filter((c) => advanced || c.basic)
  return (
    <>
      <h2 id="panelTitle" style={{ color: `hsl(${face.hue},60%,75%)` }}>{face.name}</h2>
      <div id="panelRows">
        {controls.map((c) => <ControlRow key={c.label} c={c} />)}
      </div>
      <div id="panelFoot">
        <button className="ctrl" onClick={() => setAdvanced(!advanced)}>
          {advanced ? 'Réglages simples' : 'Tous les réglages'}
        </button>
        <button className="ctrl" onClick={closePanel}>Fermer</button>
      </div>
    </>
  )
}

function GlobalPanelBody() {
  const engine = useEngine()
  const closePanel = useLueur((s) => s.closePanel)
  if (!engine) return null
  const sections = globalSections(engine)
  return (
    <>
      <h2 id="panelTitle">réglages</h2>
      <div id="panelRows">
        <PresetsSection />
        {sections.map((sec) => (
          <Fragment key={sec.group}>
            <div className="sec-h">{sec.group}</div>
            {sec.controls.map((c) => <ControlRow key={c.label} c={c} />)}
          </Fragment>
        ))}
      </div>
      <div id="panelFoot">
        <button className="ctrl" onClick={() => doCapture(engine)}>Copier</button>
        <button className="ctrl" onClick={closePanel}>Fermer</button>
      </div>
    </>
  )
}

function PanelBody({ panel }: { panel: NonNullable<PanelMode> }) {
  if (panel.type === 'face') return <FacePanelBody i={panel.faceIndex} advanced={panel.advanced} />
  return <GlobalPanelBody />
}

// Clé de remontage : ré-amorce les rangées des contrôles. Elle change sur
// changement de mode/face, sur chargement de preset (configVersion) ET à
// chaque ouverture (openGen) — sinon un fermer/rouvrir garderait des valeurs
// périmées (ex. densité modifiée au dock pendant que le panneau est fermé).
const panelKey = (p: NonNullable<PanelMode>, configVersion: number, openGen: number) =>
  (p.type === 'face' ? `face-${p.faceIndex}-${p.advanced}` : 'global') +
  `-c${configVersion}-o${openGen}`

export function Panel() {
  const panel = useLueur((s) => s.panel)
  const closePanel = useLueur((s) => s.closePanel)
  const configVersion = useLueur((s) => s.configVersion)
  // On garde le dernier contenu pendant le fondu de fermeture.
  const [last, setLast] = useState(panel)
  const [openGen, setOpenGen] = useState(0)
  const wasOpen = useRef(false)
  useEffect(() => {
    const isOpen = panel != null
    if (isOpen && !wasOpen.current) setOpenGen((g) => g + 1) // transition fermé -> ouvert
    wasOpen.current = isOpen
    if (panel) setLast(panel)
  }, [panel])
  const open = panel != null

  return (
    <>
      <div id="scrim" className={open ? 'open' : ''} onClick={closePanel} />
      <div id="panel" className={open ? 'open' : ''}>
        {last && <PanelBody key={panelKey(last, configVersion, openGen)} panel={last} />}
      </div>
    </>
  )
}
