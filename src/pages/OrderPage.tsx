import { useParams } from 'react-router-dom'
import { CheckCircle } from '@phosphor-icons/react'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { DeviceShot } from '@/components/shop/DeviceShot'
import { pesos, pesosConCentavos } from '@/lib/catalog'
import { findPhone } from '@/lib/shop'
import { ORDER_STEPS, SHIPPING_METHODS, findOrder, orderDate } from '@/lib/orders'

/**
 * Confirmación y estado de un pedido.
 *
 * Es la misma página para las dos cosas. Lo que alguien quiere ver justo
 * después de pagar y lo que quiere ver tres días más tarde es idéntico —qué
 * compró, cuánto pagó, dónde va y por dónde va—, y separarlo en dos
 * plantillas sólo obligaría a mantener el mismo contenido dos veces.
 */
export default function OrderPage() {
  const { code } = useParams()
  const order = code ? findOrder(code) : undefined

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 md:px-8">
        <h1 className="display-lg">No encontramos ese pedido</h1>
        <p className="body-lg mt-5 text-ink-soft">
          El código <span className="text-ink">{code}</span> no está en este navegador. Los pedidos de
          esta tienda de demostración se guardan en local, así que no aparecen en otro dispositivo ni
          en modo privado.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button to="/seguimiento" withArrow>
            Buscar otro pedido
          </Button>
          <Button to="/catalogo" variant="ghost">
            Ver el catálogo
          </Button>
        </div>
      </div>
    )
  }

  const method = SHIPPING_METHODS.find((item) => item.id === order.shippingMethod)
  const currentStep = ORDER_STEPS.findIndex((step) => step.id === order.status)

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
      <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: `Pedido ${order.code}` }]} />

      <header className="mt-8 flex items-start gap-4">
        <CheckCircle size={30} weight="fill" className="mt-1 shrink-0 text-accent" aria-hidden />
        <div>
          <h1 className="display-lg">Pedido confirmado</h1>
          <p className="mt-3 text-ink-soft">
            Código <span className="tnum text-ink">{order.code}</span> ·{' '}
            {orderDate.format(new Date(order.createdAt))}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Te mandamos el comprobante a {order.customer.email}.
          </p>
        </div>
      </header>

      {/* -------------------------------------------------------- progreso */}
      <ol className="mt-12 grid gap-6 border-y border-hairline py-8 sm:grid-cols-4">
        {ORDER_STEPS.map((step, index) => {
          const done = index <= currentStep
          return (
            <li key={step.id}>
              {/* El estado lo llevan la barra rellena y el texto, no sólo el
                  color: en escala de grises la secuencia se sigue igual. */}
              <span
                aria-hidden
                className={`block h-0.5 rounded-full ${done ? 'bg-accent' : 'bg-hairline-strong'}`}
              />
              <p className={`mt-3 text-sm font-medium ${done ? 'text-ink' : 'text-ink-muted'}`}>
                {step.label}
              </p>
              <p className="mt-1 text-sm text-ink-muted">{step.detail}</p>
              {index === currentStep && <span className="sr-only">Estado actual</span>}
            </li>
          )
        })}
      </ol>

      <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <h2 className="text-base font-medium">Productos</h2>
          <ul className="mt-5 divide-y divide-hairline border-y border-hairline">
            {order.lines.map((line) => {
              const phone = findPhone(line.phoneId)
              return (
                <li key={line.key} className="flex items-center gap-5 py-5">
                  {phone && (
                    <DeviceShot
                      phone={phone}
                      finish={phone.finishes.find((item) => item.name === line.finishName)}
                      shadow={false}
                      className="h-20 w-auto shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{line.name}</p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {line.finishName} · {line.storage} · {line.ram} de RAM
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">Unidades: {line.quantity}</p>
                  </div>
                  <p className="tnum shrink-0 font-medium">
                    {pesos.format(line.unitPrice * line.quantity)}
                  </p>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-[var(--radius-shell)] border border-hairline bg-surface p-6">
            <h2 className="text-base font-medium">Resumen</h2>

            <dl className="mt-5 flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="tnum">{pesos.format(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">{method?.name ?? 'Envío'}</dt>
                <dd className="tnum">
                  {order.shipping === 0 ? 'Gratis' : pesosConCentavos.format(order.shipping)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-baseline justify-between border-t border-hairline pt-5">
              <span className="text-sm text-ink-soft">Total</span>
              <span className="display-md tnum">{pesos.format(order.total)}</span>
            </div>
          </div>

          <div className="mt-5 rounded-[var(--radius-shell)] border border-hairline bg-surface p-6">
            <h2 className="text-base font-medium">Entrega</h2>
            <address className="mt-4 text-sm leading-relaxed text-ink-soft not-italic">
              {order.customer.name}
              <br />
              {order.customer.address}
              <br />
              {order.customer.zip} {order.customer.city}, {order.customer.province}
              <br />
              {order.customer.phone}
            </address>
            {method && <p className="mt-4 text-sm text-ink-muted">{method.name} · {method.eta}</p>}
          </div>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Button to="/catalogo" withArrow>
          Seguir comprando
        </Button>
        <Button to="/seguimiento" variant="ghost">
          Seguir el pedido
        </Button>
      </div>
    </div>
  )
}
