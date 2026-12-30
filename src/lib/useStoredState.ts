import { useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'

const PREFIX = 'kylo_ui_'

/**
 * useState respaldado por localStorage para conservar filtros y búsquedas
 * entre secciones. Si el almacenamiento falla, funciona como estado normal.
 */
export function useStoredState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const storageKey = PREFIX + key
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initial
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (raw === null) return initial
      return JSON.parse(raw) as T
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value))
    } catch {
      // Sin espacio o almacenamiento bloqueado: se mantiene en memoria.
    }
  }, [storageKey, value])

  return [value, setValue]
}
