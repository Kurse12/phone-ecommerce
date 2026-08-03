import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react'
import { readStored, writeStored } from './storage'

export type CartLine = {
  /** modelo + acabado + variante. El mismo teléfono en dos colores son dos líneas. */
  key: string
  phoneId: string
  name: string
  brandName: string
  finishName: string
  /** Color del acabado, para pintar la muestra en el cajón sin volver al catálogo. */
  finishBody: string
  storage: string
  ram: string
  unitPrice: number
  quantity: number
}

type Action =
  | { type: 'add'; line: Omit<CartLine, 'quantity'>; quantity: number }
  | { type: 'setQuantity'; key: string; quantity: number }
  | { type: 'remove'; key: string }
  | { type: 'clear' }

const STORAGE_KEY = 'cart'

/** Tope por línea. Somos distribuidor, no mayorista: diez es el límite de tienda. */
const MAX_PER_LINE = 10

function reducer(lines: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case 'add': {
      const existing = lines.find((line) => line.key === action.line.key)
      if (existing) {
        return lines.map((line) =>
          line.key === action.line.key
            ? { ...line, quantity: Math.min(MAX_PER_LINE, line.quantity + action.quantity) }
            : line,
        )
      }
      return [...lines, { ...action.line, quantity: Math.min(MAX_PER_LINE, action.quantity) }]
    }
    case 'setQuantity':
      /*
        Bajar de uno elimina la línea en vez de dejar una fila a cero. Un
        carrito que admite "0 × iPhone 17 Pro" es un carrito que va a mandar esa
        fila al checkout.
      */
      if (action.quantity < 1) return lines.filter((line) => line.key !== action.key)
      return lines.map((line) =>
        line.key === action.key
          ? { ...line, quantity: Math.min(MAX_PER_LINE, action.quantity) }
          : line,
      )
    case 'remove':
      return lines.filter((line) => line.key !== action.key)
    case 'clear':
      return []
  }
}

type CartContextValue = {
  lines: CartLine[]
  count: number
  subtotal: number
  /** Envío gratis a partir del umbral; por debajo, tarifa plana. */
  shipping: number
  total: number
  open: boolean
  setOpen: (open: boolean) => void
  add: (line: Omit<CartLine, 'quantity'>, quantity?: number) => void
  setQuantity: (key: string, quantity: number) => void
  remove: (key: string) => void
  clear: () => void
}

export const FREE_SHIPPING_FROM = 450_000
/** Tiene que ser el precio del envío estándar de `orders.ts`, no una copia suelta. */
export const SHIPPING_FLAT = 8_900

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, [], () => readStored<CartLine[]>(STORAGE_KEY, []))
  const [open, setOpen] = useState(false)

  useEffect(() => {
    writeStored(STORAGE_KEY, lines)
  }, [lines])

  /*
    Añadir abre el cajón. Sin eso, la única señal de que la acción principal de
    conversión ha funcionado es un número que cambia en una esquina, que es la
    forma más habitual de que un "añadir al carrito" que funciona parezca roto.
  */
  const add = useCallback((line: Omit<CartLine, 'quantity'>, quantity = 1) => {
    dispatch({ type: 'add', line, quantity })
    setOpen(true)
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    dispatch({ type: 'setQuantity', key, quantity })
  }, [])

  const remove = useCallback((key: string) => dispatch({ type: 'remove', key }), [])
  const clear = useCallback(() => dispatch({ type: 'clear' }), [])

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((sum, line) => sum + line.quantity, 0)
    const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FLAT
    return {
      lines,
      count,
      subtotal,
      shipping,
      total: subtotal + shipping,
      open,
      setOpen,
      add,
      setQuantity,
      remove,
      clear,
    }
  }, [lines, open, add, setQuantity, remove, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart debe usarse dentro de <CartProvider>')
  return context
}
