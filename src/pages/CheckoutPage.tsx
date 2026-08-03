import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { FREE_SHIPPING_FROM, useCart } from '@/lib/cart'
import { pesos, pesosConCentavos } from '@/lib/catalog'
import {
  PAYMENT_METHODS,
  SHIPPING_METHODS,
  placeOrder,
  type Customer,
  type PaymentMethodId,
  type ShippingMethodId,
} from '@/lib/orders'
import { readStored, writeStored } from '@/lib/storage'

const EMPTY_CUSTOMER: Customer = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  zip: '',
  province: '',
}

type FieldProps = {
  id: keyof Customer
  label: string
  type?: string
  autoComplete?: string
  value: string
  onChange: (value: string) => void
  className?: string
}

function Field({ id, label, type = 'text', autoComplete, value, onChange, className }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-[var(--radius-control)] border border-hairline bg-surface px-4 py-2.5 outline-none transition-colors duration-200 focus:border-hairline-strong"
      />
    </div>
  )
}

/**
 * El checkout.
 *
 * Una sola página en lugar de tres pasos: con seis campos de dirección, un
 * método de envío y uno de pago, un asistente por pasos añade tres pantallas de
 * carga para no ahorrar ni un campo. El resumen va al lado y siempre visible,
 * que es la parte que la gente comprueba dos veces antes de pulsar.
 *
 * TIENDA DE DEMOSTRACIÓN: no se cobra nada y no se pide ningún dato de tarjeta.
 * El método de pago se elige, no se introduce.
 */
export default function CheckoutPage() {
  const navigate = useNavigate()
  const { lines, subtotal, clear } = useCart()

  const [customer, setCustomer] = useState<Customer>(() =>
    readStored<Customer>('customer', EMPTY_CUSTOMER),
  )
  const [shippingId, setShippingId] = useState<ShippingMethodId>('estandar')
  const [paymentId, setPaymentId] = useState<PaymentMethodId>('tarjeta')
  const [placed, setPlaced] = useState(false)

  /*
    Un checkout con el carrito vacío no tiene nada que gestionar... salvo justo
    después de confirmar, que es cuando el carrito se vacía a propósito. Sin el
    `placed`, ese vaciado y la navegación al pedido caen en el mismo lote de
    React, esta guarda gana la carrera y el cliente termina de vuelta en el carrito
    vacío con el pedido ya hecho y sin ver nunca el número de confirmación.
  */
  if (lines.length === 0 && !placed) return <Navigate to="/carrito" replace />

  const method = SHIPPING_METHODS.find((item) => item.id === shippingId) ?? SHIPPING_METHODS[0]
  // El umbral de envío gratis se aplica al estándar; el express y el retiro
  // conservan su propio precio, que es lo que cuestan de verdad.
  const shipping = shippingId === 'estandar' && subtotal >= FREE_SHIPPING_FROM ? 0 : method.price
  const total = subtotal + shipping

  const set = (key: keyof Customer) => (value: string) =>
    setCustomer((current) => ({ ...current, [key]: value }))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    // Se guardan los datos para la próxima compra, nunca ningún dato de pago.
    writeStored('customer', customer)
    const order = placeOrder({
      lines,
      subtotal,
      shipping,
      total,
      customer,
      shippingMethod: shippingId,
      paymentMethod: paymentId,
    })
    setPlaced(true)
    clear()
    // `replace` para que "atrás" desde la confirmación no vuelva a un
    // formulario de pago que ya no tiene carrito detrás.
    navigate(`/pedido/${order.code}`, { replace: true })
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <Breadcrumbs
        items={[{ label: 'Inicio', to: '/' }, { label: 'Carrito', to: '/carrito' }, { label: 'Pago' }]}
      />

      <h1 className="display-lg mt-8">Finalizar pedido</h1>

      <form onSubmit={submit} className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <section>
            <h2 className="text-base font-medium">Datos de entrega</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field id="name" label="Nombre y apellidos" autoComplete="name" value={customer.name} onChange={set('name')} className="sm:col-span-2" />
              <Field id="email" label="Correo electrónico" type="email" autoComplete="email" value={customer.email} onChange={set('email')} />
              <Field id="phone" label="Teléfono" type="tel" autoComplete="tel" value={customer.phone} onChange={set('phone')} />
              <Field id="address" label="Dirección" autoComplete="street-address" value={customer.address} onChange={set('address')} className="sm:col-span-2" />
              <Field id="zip" label="Código postal" autoComplete="postal-code" value={customer.zip} onChange={set('zip')} />
              <Field id="city" label="Ciudad" autoComplete="address-level2" value={customer.city} onChange={set('city')} />
              <Field id="province" label="Provincia" autoComplete="address-level1" value={customer.province} onChange={set('province')} className="sm:col-span-2" />
            </div>
          </section>

          <fieldset className="mt-12 border-t border-hairline pt-10">
            <legend className="text-base font-medium">Envío</legend>
            <div className="mt-5 flex flex-col gap-2">
              {SHIPPING_METHODS.map((option) => {
                const active = option.id === shippingId
                const free = option.id === 'estandar' && subtotal >= FREE_SHIPPING_FROM
                return (
                  <label
                    key={option.id}
                    className={[
                      'flex cursor-pointer items-start justify-between gap-4 rounded-[var(--radius-control)] border p-4 transition-colors duration-200',
                      active ? 'border-hairline-strong bg-surface-2' : 'border-hairline hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <span className="flex gap-3">
                      <input
                        type="radio"
                        name="envio"
                        checked={active}
                        onChange={() => setShippingId(option.id)}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden
                        className={[
                          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150',
                          active ? 'border-accent' : 'border-hairline-strong',
                        ].join(' ')}
                      >
                        {active && <span className="size-2 rounded-full bg-accent" />}
                      </span>
                      <span>
                        <span className="block text-sm font-medium">{option.name}</span>
                        <span className="mt-0.5 block text-sm text-ink-muted">{option.detail}</span>
                        <span className="mt-0.5 block text-sm text-ink-muted">{option.eta}</span>
                      </span>
                    </span>
                    <span className="tnum shrink-0 text-sm">
                      {free || option.price === 0 ? 'Gratis' : pesosConCentavos.format(option.price)}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="mt-12 border-t border-hairline pt-10">
            <legend className="text-base font-medium">Pago</legend>
            <div className="mt-5 flex flex-col gap-2">
              {PAYMENT_METHODS.map((option) => {
                const active = option.id === paymentId
                return (
                  <label
                    key={option.id}
                    className={[
                      'flex cursor-pointer gap-3 rounded-[var(--radius-control)] border p-4 transition-colors duration-200',
                      active ? 'border-hairline-strong bg-surface-2' : 'border-hairline hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="pago"
                      checked={active}
                      onChange={() => setPaymentId(option.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={[
                        'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150',
                        active ? 'border-accent' : 'border-hairline-strong',
                      ].join(' ')}
                    >
                      {active && <span className="size-2 rounded-full bg-accent" />}
                    </span>
                    <span>
                      <span className="block text-sm font-medium">{option.name}</span>
                      <span className="mt-0.5 block text-sm text-ink-muted">{option.detail}</span>
                    </span>
                  </label>
                )
              })}
            </div>

            {/* Dicho aquí, junto al botón que lo confirma, y no sólo en el pie. */}
            <p className="mt-5 rounded-[var(--radius-control)] border border-hairline bg-surface px-4 py-3 text-sm text-ink-muted">
              Esto es una tienda de demostración. No se solicita ningún dato de tarjeta y no se
              realiza ningún cobro.
            </p>
          </fieldset>
        </div>

        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-[var(--radius-shell)] border border-hairline bg-surface p-6">
            <h2 className="text-base font-medium">Tu pedido</h2>

            <ul className="mt-5 flex flex-col gap-4">
              {lines.map((line) => (
                <li key={line.key} className="flex justify-between gap-4 text-sm">
                  <span>
                    <span className="block">
                      {line.name}
                      {line.quantity > 1 && <span className="text-ink-muted"> × {line.quantity}</span>}
                    </span>
                    <span className="block text-ink-muted">
                      {line.finishName} · {line.storage}
                    </span>
                  </span>
                  <span className="tnum shrink-0">{pesos.format(line.unitPrice * line.quantity)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-6 flex flex-col gap-2.5 border-t border-hairline pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="tnum">{pesos.format(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">{method.name}</dt>
                <dd className="tnum">{shipping === 0 ? 'Gratis' : pesosConCentavos.format(shipping)}</dd>
              </div>
            </dl>

            <div className="mt-5 flex items-baseline justify-between border-t border-hairline pt-5">
              <span className="text-sm text-ink-soft">Total</span>
              <span className="display-md tnum">{pesos.format(total)}</span>
            </div>

            <button
              type="submit"
              className="mt-6 flex w-full items-center justify-center rounded-full bg-accent px-6 py-3.5 font-medium text-accent-ink transition-[background-color,transform] duration-200 ease-[var(--ease-out)] hover:bg-[#f06a3b] active:scale-[0.98]"
            >
              Confirmar pedido
            </button>

            <p className="mt-4 text-center text-xs text-ink-muted">
              IVA incluido · 30 días para devolver
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}
