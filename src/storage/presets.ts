// ============================================================
// Presets persistants — adaptateur de stockage WEB (localStorage).
// Demain en RN : AsyncStorage derrière la même idée. Les accès sont
// gardés pour dégrader sans casser si le stockage est absent.
// ============================================================
import { create } from 'zustand'
import type { LueurConfig, SavedPreset } from '../core/types.ts'

const KEY = 'lueur.presets.v1'

// Garde de forme : écarte les entrées corrompues plutôt que de planter
// applyConfig avec des champs undefined.
function isValidPreset(p: unknown): p is SavedPreset {
  if (typeof p !== 'object' || p === null) return false
  const o = p as Record<string, unknown>
  if (typeof o.id !== 'string' || typeof o.name !== 'string') return false
  const c = o.config as Record<string, unknown> | undefined
  return (
    !!c &&
    typeof c.gamme === 'object' && c.gamme !== null &&
    Array.isArray(c.faces) &&
    typeof c.master === 'object' && typeof c.espace === 'object'
  )
}

function read(): SavedPreset[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const data: unknown = JSON.parse(raw)
    return Array.isArray(data) ? data.filter(isValidPreset) : []
  } catch {
    return []
  }
}

function write(list: SavedPreset[]): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* quota dépassé / mode privé : on ignore silencieusement */
  }
}

function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

interface PresetsState {
  presets: SavedPreset[]
  save: (name: string, config: LueurConfig) => void
  remove: (id: string) => void
}

export const usePresets = create<PresetsState>((set) => ({
  presets: read(),
  save: (name, config) =>
    set((s) => {
      const preset: SavedPreset = {
        id: makeId(),
        name: name.trim() || 'sans nom',
        config,
        createdAt: Date.now(),
      }
      const presets = [preset, ...s.presets]
      write(presets)
      return { presets }
    }),
  remove: (id) =>
    set((s) => {
      const presets = s.presets.filter((p) => p.id !== id)
      write(presets)
      return { presets }
    }),
}))
