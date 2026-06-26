import { createContext, useContext } from 'react'
import type { EngineController } from './EngineController.ts'

export const EngineContext = createContext<EngineController | null>(null)
export const useEngine = () => useContext(EngineContext)
