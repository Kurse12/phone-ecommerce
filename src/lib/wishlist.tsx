import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readStored, writeStored } from './storage'

const STORAGE_KEY = 'wishlist'

type WishlistContextValue = {
  ids: string[]
  has: (id: string) => boolean
  toggle: (id: string) => void
  remove: (id: string) => void
  count: number
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

/**
 * Favoritos.
 *
 * Guarda sólo identificadores de producto, nunca la variante: guardar en
 * favoritos es "este teléfono me interesa", no "quiero este color y estos 512
 * gigas". La decisión de configuración se toma en la ficha, y hacerla aquí
 * obligaría a repetirla cada vez que se guarda algo.
 */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(() => readStored<string[]>(STORAGE_KEY, []))

  useEffect(() => {
    writeStored(STORAGE_KEY, ids)
  }, [ids])

  const toggle = useCallback((id: string) => {
    setIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }, [])

  const remove = useCallback((id: string) => {
    setIds((current) => current.filter((item) => item !== id))
  }, [])

  const value = useMemo<WishlistContextValue>(
    () => ({
      ids,
      has: (id: string) => ids.includes(id),
      toggle,
      remove,
      count: ids.length,
    }),
    [ids, toggle, remove],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist debe usarse dentro de <WishlistProvider>')
  return context
}
