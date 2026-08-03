import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Minus, Plus, X } from '@phosphor-icons/react'
import { DeviceShot } from './shop/DeviceShot'
import { FREE_SHIPPING_FROM, useCart } from '@/lib/cart'
import { pesos, pesosConCentavos, monthlyOf } from '@/lib/catalog'
import { findPhone } from '@/lib/shop'
import { easeOut, springDrawer } from '@/lib/motion'
import { useScrollLock } from '@/lib/scroll'

/**
 * El cajón del carrito. Entra por la derecha en cualquier ancho en lugar de
 * convertirse en hoja inferior en pantalla chica: contiene una lista con scroll más un
 * resumen fijo, y una hoja inferior lo bastante alta para las dos cosas es un
 * panel a pantalla completa disfrazado.
 */
export function CartDrawer() {
  const reduceMotion = useReducedMotion()
  const { lines, count, subtotal, shipping, total, open, setOpen, setQuantity, remove } = useCart()
  const closeButton = useRef<HTMLButtonElement>(null)

  useScrollLock(open)

  useEffect(() => {
    if (!open) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    // El foco entra en la hoja, así que el siguiente Tab se queda dentro en
    // lugar de recorrer la página que hay detrás del velo.
    closeButton.current?.focus()

    return () => document.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  const missingForFree = Math.max(0, FREE_SHIPPING_FROM - subtotal)

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-70 bg-canvas/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: easeOut }}
            onClick={() => setOpen(false)}
            aria-hidden
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Carrito"
            className="fixed inset-y-0 right-0 z-80 flex w-full max-w-md flex-col border-l border-hairline bg-surface"
            initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            transition={reduceMotion ? { duration: 0.15 } : springDrawer}
          >
            <header className="flex items-center justify-between border-b border-hairline px-6 py-5">
              <h2 className="text-base font-medium">
                Carrito{count > 0 && <span className="tnum ml-2 text-ink-muted">{count}</span>}
              </h2>
              <button
                ref={closeButton}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar el carrito"
                className="flex size-10 items-center justify-center rounded-full transition-colors duration-200 ease-[var(--ease-out)] hover:bg-white/6"
              >
                <X size={18} aria-hidden />
              </button>
            </header>

            {lines.length === 0 ? (
              /*
                El estado vacío dice para qué sirve el carrito y devuelve la única
                acción que lo llena, en vez de imprimir "no hay productos" y
                dejar que el usuario se busque la salida.
              */
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <p className="text-ink-soft">Todavía no agregaste ningún celular.</p>
                <Link
                  to="/catalogo"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-hairline px-5 py-2.5 text-sm font-medium transition-colors duration-200 ease-[var(--ease-out)] hover:border-hairline-strong"
                >
                  Ver el catálogo
                </Link>
              </div>
            ) : (
              <>
                {/* Barra de envío gratis. Es la única persuasión de la hoja y
                    desaparece en cuanto deja de ser cierta. */}
                {missingForFree > 0 && (
                  <div className="border-b border-hairline px-6 py-4">
                    <p className="text-sm text-ink-soft">
                      Te faltan <span className="tnum text-ink">{pesos.format(missingForFree)}</span> para el
                      envío gratis.
                    </p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full rounded-full bg-accent transition-[width] duration-500 ease-[var(--ease-out)]"
                        style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/*
                  `data-lenis-prevent`: la lista tiene scroll propio y el
                  suavizado global se queda con la rueda de todo el documento.
                  Sin esto, rodar sobre el carrito no baja el carrito.
                */}
                <ul
                  className="flex-1 divide-y divide-hairline overflow-y-auto px-6"
                  data-lenis-prevent
                >
                  {lines.map((line) => {
                    const phone = findPhone(line.phoneId)
                    return (
                      <li key={line.key} className="flex gap-4 py-5">
                        {phone && (
                          <Link
                            to={`/telefono/${phone.id}`}
                            onClick={() => setOpen(false)}
                            className="shrink-0"
                            tabIndex={-1}
                            aria-hidden
                          >
                            <DeviceShot
                              phone={phone}
                              finish={phone.finishes.find((item) => item.name === line.finishName)}
                              shadow={false}
                              className="h-20 w-auto"
                            />
                          </Link>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                <Link to={`/telefono/${line.phoneId}`} onClick={() => setOpen(false)}>
                                  {line.name}
                                </Link>
                              </p>
                              <p className="mt-1 text-sm text-ink-muted">
                                {line.storage} · {line.finishName}
                              </p>
                            </div>
                            <p className="tnum shrink-0 font-medium">
                              {pesos.format(line.unitPrice * line.quantity)}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center gap-1 rounded-full border border-hairline p-1">
                              <button
                                type="button"
                                onClick={() => setQuantity(line.key, line.quantity - 1)}
                                aria-label={`Quitar una unidad de ${line.name}`}
                                className="flex size-8 items-center justify-center rounded-full transition-colors duration-200 ease-[var(--ease-out)] hover:bg-white/6"
                              >
                                <Minus size={13} weight="bold" aria-hidden />
                              </button>
                              <span className="tnum w-6 text-center text-sm">{line.quantity}</span>
                              <button
                                type="button"
                                onClick={() => setQuantity(line.key, line.quantity + 1)}
                                aria-label={`Agregar una unidad de ${line.name}`}
                                className="flex size-8 items-center justify-center rounded-full transition-colors duration-200 ease-[var(--ease-out)] hover:bg-white/6"
                              >
                                <Plus size={13} weight="bold" aria-hidden />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => remove(line.key)}
                              className="text-sm text-ink-muted transition-colors duration-200 ease-[var(--ease-out)] hover:text-ink-soft"
                            >
                              Quitar
                            </button>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>

                <footer className="border-t border-hairline px-6 py-6">
                  <dl className="flex flex-col gap-1.5 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-ink-soft">Subtotal</dt>
                      <dd className="tnum">{pesos.format(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-ink-soft">Envío</dt>
                      <dd className="tnum">
                        {shipping === 0 ? 'Gratis' : pesosConCentavos.format(shipping)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-baseline justify-between border-t border-hairline pt-4">
                    <span className="text-sm text-ink-soft">Total</span>
                    <span className="display-md tnum">{pesos.format(total)}</span>
                  </div>
                  <p className="tnum mt-1 text-right text-sm text-ink-muted">
                    o {pesosConCentavos.format(monthlyOf(total))} por mes en 24 cuotas
                  </p>

                  <Link
                    to="/checkout"
                    onClick={() => setOpen(false)}
                    className="mt-6 flex w-full items-center justify-center rounded-full bg-accent px-6 py-3 font-medium text-accent-ink transition-[background-color,transform] duration-200 ease-[var(--ease-out)] hover:bg-[#f06a3b] active:scale-[0.98]"
                  >
                    Finalizar compra
                  </Link>

                  <Link
                    to="/carrito"
                    onClick={() => setOpen(false)}
                    className="mt-3 block text-center text-sm text-ink-muted transition-colors duration-200 hover:text-ink-soft"
                  >
                    Ver el carrito completo
                  </Link>
                </footer>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
