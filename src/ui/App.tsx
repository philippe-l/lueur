import { useEffect, useRef, useState } from 'react'
import { EngineController } from './EngineController.ts'
import { EngineContext } from './EngineContext.ts'
import { Intro } from './Intro.tsx'
import { Legend } from './Legend.tsx'
import { Dock } from './Dock.tsx'
import { Panel } from './Panel.tsx'
import { Hint, DragHint, Toast } from './Overlays.tsx'

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [engine, setEngine] = useState<EngineController | null>(null)

  useEffect(() => {
    const c = new EngineController(canvasRef.current!)
    setEngine(c)
    return () => c.dispose()
  }, [])

  return (
    <EngineContext value={engine}>
      <canvas id="scene" ref={canvasRef} />
      <Legend />
      <Hint />
      <DragHint />
      <Dock />
      <Panel />
      <Toast />
      <Intro />
    </EngineContext>
  )
}
