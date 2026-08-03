/*
  Persistencia local.

  Envuelta y no llamada directamente porque `localStorage` lanza en más
  situaciones de las que se recuerda: modo privado en Safari, cuota llena,
  cookies de terceros bloqueadas dentro de un iframe. Una tienda no puede caerse
  entera porque el carrito no se pueda guardar, así que cada acceso falla en
  silencio y devuelve el valor por defecto.
*/

const PREFIX = 'meridiano:'

export function readStored<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeStored(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* Cuota llena o almacenamiento bloqueado. La sesión sigue en memoria. */
  }
}

export function clearStored(key: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(PREFIX + key)
  } catch {
    /* Ver arriba. */
  }
}
