import { createRoot } from 'react-dom/client'
import { App } from './ui/App.tsx'
import './ui/styles.css'

// Pas de StrictMode : le double-montage des effets en dev recrée le
// contexte WebGL/Three et l'AudioContext (singletons impératifs).
createRoot(document.getElementById('root')!).render(<App />)
