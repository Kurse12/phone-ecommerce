import { Link } from 'react-router-dom'
import { Minus, Plus, Trash } from '@phosphor-icons/react'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { DeviceShot } from '@/components/shop/DeviceShot'
import { Button } from '@/components/ui/Button'
import { FREE_SHIPPING_FROM, useCart } from '@/lib/cart'
import { pesos, pesosConCentavos, monthlyOf } from '@/lib/catalog'
import { findPhone } from '@/lib/shop'

export default function CartPage() {
  const { lines, count, subtotal, shipping, total, setQuantity, remove, clear } = useCart()

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Carrito' }]} />

      <h1 className="display-lg mt-8">Tu carrito</h1>
      <p className="mt-3 text-sm text-ink-soft">
        {count === 0 ? 'Todavía está vacía.' : `${count} ${count === 1 ? 'producto' : 'productos'}`}
      </p>

      {lines.length === 0 ? (
        <div className="mt-10 flex flex-col items-start gap-5 rounded-[var(--radius-shell)] border border-hairline bg-surface px-8 py-14">
          <p className="body-lg text-ink-soft">
            Todavía no agregaste ningún celular. El catálogo tiene cuarenta y ocho, de doscientos
            ochenta mil a tres millones.
          </p>
          <Button to="/catalogo" withArrow>
            Ver el catálogo
          </Button>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <ul className="divide-y divide-hairline border-y border-hairline">
              {lines.map((line) => {
                const phone = findPhone(line.phoneId)
                return (
                  <li key={line.key} className="flex gap-5 py-6">
                    {phone && (
                      <Link to={`/telefono/${phone.id}`} className="shrink-0" aria-hidden tabIndex={-1}>
                        <DeviceShot
                          phone={phone}
                          finish={phone.finishes.find((item) => item.name === line.finishName)}
                          shadow={false}
                          className="h-28 w-auto"
                        />
                      </Link>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[0.6875rem] tracking-[0.14em] text-ink-muted uppercase">
                            {line.brandName}
                          </p>
                          <p className="mt-1 font-medium">
                            <Link to={`/telefono/${line.phoneId}`}>{line.name}</Link>
                          </p>
                          <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
                            <span
                              aria-hidden
                              className="size-3 rounded-full"
                              style={{ background: line.finishBody }}
                            />
                            {line.finishName} · {line.storage} · {line.ram} de RAM
                          </p>
                        </div>

                        <p className="tnum font-medium">
                          {pesos.format(line.unitPrice * line.quantity)}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-4">
                        <div className="flex items-center gap-1 rounded-full border border-hairline p-1">
                          <button
                            type="button"
                            onClick={() => setQuantity(line.key, line.quantity - 1)}
                            aria-label={`Quitar una unidad de ${line.name}`}
                            className="flex size-8 items-center justify-center rounded-full transition-colors duration-200 hover:bg-white/6"
                          >
                            <Minus size={13} weight="bold" aria-hidden />
                          </button>
                          <span className="tnum w-6 text-center text-sm">{line.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(line.key, line.quantity + 1)}
                            aria-label={`Agregar una unidad de ${line.name}`}
                            className="flex size-8 items-center justify-center rounded-full transition-colors duration-200 hover:bg-white/6"
                          >
                            <Plus size={13} weight="bold" aria-hidden />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => remove(line.key)}
                          className="flex items-center gap-1.5 text-sm text-ink-muted transition-colors duration-200 hover:text-ink-soft"
                        >
                          <Trash size={14} aria-hidden />
                          Quitar
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="mt-6 flex items-center justify-between">
              <Link
                to="/catalogo"
                className="text-sm text-ink-muted transition-colors duration-200 hover:text-ink"
              >
                Seguir comprando
              </Link>
              <button
                type="button"
                onClick={clear}
                className="text-sm text-ink-muted transition-colors duration-200 hover:text-ink"
              >
                Vaciar el carrito
              </button>
            </div>
          </div>

          {/* Resumen fijo. Sigue al scroll porque en un carrito largo el total
              es justo lo que el usuario quiere tener siempre delante. */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-[var(--radius-shell)] border border-hairline bg-surface p-6">
              <h2 className="text-base font-medium">Resumen</h2>

              <dl className="mt-5 flex flex-col gap-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Subtotal</dt>
                  <dd className="tnum">{pesos.format(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Envío</dt>
                  <dd className="tnum">{shipping === 0 ? 'Gratis' : pesosConCentavos.format(shipping)}</dd>
                </div>
                {shipping > 0 && (
                  <p className="text-xs text-ink-muted">
                    Gratis a partir de {pesos.format(FREE_SHIPPING_FROM)}.
                  </p>
                )}
              </dl>

              <div className="mt-5 flex items-baseline justify-between border-t border-hairline pt-5">
                <span className="text-sm text-ink-soft">Total</span>
                <span className="display-md tnum">{pesos.format(total)}</span>
              </div>
              <p className="tnum mt-1 text-right text-sm text-ink-muted">
                o {pesosConCentavos.format(monthlyOf(total))} por mes en 24 cuotas
              </p>

              <div className="mt-6">
                <Button to="/checkout" block size="lg">
                  Finalizar compra
                </Button>
              </div>

              <p className="mt-4 text-center text-xs text-ink-muted">
                IVA incluido. Tienda de demostración: no se cobra nada.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
