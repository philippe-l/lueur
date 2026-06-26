import { useLueur } from '../core/store.ts'
import { useEngine } from './EngineContext.ts'

export function Intro() {
  const started = useLueur((s) => s.started)
  const engine = useEngine()
  return (
    <div id="intro" className={started ? 'gone' : ''}>
      <h1>LUEUR</h1>
      <p>
        Un cube qui flotte. Cliquez une face : une goutte sonne et fait une ride.
        Chaque face est un instrument — les sons se cumulent et continuent seuls.
        Espace + glisser pour le tourner.
      </p>
      <button id="begin" onClick={() => engine?.begin()}>Commencer</button>
    </div>
  )
}
