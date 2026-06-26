import { useEffect, useState } from 'react'
import { useLueur } from '../core/store.ts'

export function Hint() {
  const started = useLueur((s) => s.started)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!started) return
    setShow(true)
    const id = setTimeout(() => setShow(false), 5000)
    return () => clearTimeout(id)
  }, [started])
  return <div className={`hint${show ? ' show' : ''}`}>Cliquez une face pour jouer.</div>
}

export function DragHint() {
  return (
    <div id="dragHint">
      <span className="key">Espace</span>
      <span>+ glisser · tourner</span>
    </div>
  )
}

export function Toast() {
  const toast = useLueur((s) => s.toast)
  const toastId = useLueur((s) => s.toastId)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (toastId === 0) return
    setShow(true)
    const id = setTimeout(() => setShow(false), 1700)
    return () => clearTimeout(id)
  }, [toastId])
  return (
    <div id="toast" className={show ? 'show' : ''}>
      {toast}
    </div>
  )
}
