import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { pesos } from '@/lib/catalog'
import { allOrders, orderDate } from '@/lib/orders'
import { readStored, writeStored } from '@/lib/storage'
import type { Customer } from '@/lib/orders'
import { useWishlist } from '@/lib/wishlist'

const EMPTY: Customer = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  zip: '',
  province: '',
}

const FIELDS: { id: keyof Customer; label: string; type?: string; autoComplete?: string }[] = [
  { id: 'name', label: 'Nombre y apellidos', autoComplete: 'name' },
  { id: 'email', label: 'Correo electrónico', type: 'email', autoComplete: 'email' },
  { id: 'phone', label: 'Teléfono', type: 'tel', autoComplete: 'tel' },
  { id: 'address', label: 'Dirección', autoComplete: 'street-address' },
  { id: 'zip', label: 'Código postal', autoComplete: 'postal-code' },
  { id: 'city', label: 'Ciudad', autoComplete: 'address-level2' },
  { id: 'province', label: 'Provincia', autoComplete: 'address-level1' },
]

/**
 * La cuenta.
 *
 * DECISIÓN, dicha en voz alta: aquí no hay registro ni inicio de sesión. Sin
 * servidor, un formulario de contraseña sólo puede guardarla en texto plano en
 * el navegador, y una pantalla que pide una contraseña y luego la trata así es
 * peor que no tenerla: enseña un hábito falso y recoge un dato que la mayoría
 * de la gente reutiliza en otros sitios.
 *
 * Lo que sí es útil sin cuenta —los datos de envío guardados para no volver a
 * teclearlos y el historial de pedidos de este navegador— está aquí y funciona.
 * Cuando haya backend, esta página gana la sesión y no cambia nada más.
 */
export default function AccountPage() {
  const [customer, setCustomer] = useState<Customer>(() => readStored<Customer>('customer', EMPTY))
  const [saved, setSaved] = useState(false)
  const orders = allOrders()
  const { count: savedCount } = useWishlist()

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    writeStored('customer', customer)
    setSaved(true)
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
      <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Mi cuenta' }]} />

      <h1 className="display-lg mt-8">Mi cuenta</h1>
      <p className="body-lg mt-4 text-ink-soft">
        Esta tienda funciona sin registro. Los datos de envío y los pedidos se guardan en este
        navegador y no salen de él, así que no hay contraseña que recordar ni mail que confirmar.
      </p>

      <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <form onSubmit={submit} className="lg:col-span-7">
          <h2 className="text-base font-medium">Datos de envío guardados</h2>
          <p className="mt-2 text-sm text-ink-muted">Se completan solos en el próximo pedido.</p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {FIELDS.map((field) => (
              <div key={field.id} className={field.id === 'address' || field.id === 'name' ? 'sm:col-span-2' : ''}>
                <label htmlFor={field.id} className="block text-sm text-ink-soft">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type={field.type ?? 'text'}
                  autoComplete={field.autoComplete}
                  value={customer[field.id]}
                  onChange={(event) => {
                    setSaved(false)
                    setCustomer((current) => ({ ...current, [field.id]: event.target.value }))
                  }}
                  className="mt-2 w-full rounded-[var(--radius-control)] border border-hairline bg-surface px-4 py-2.5 outline-none transition-colors duration-200 focus:border-hairline-strong"
                />
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-5">
            <Button type="submit">Guardar</Button>
            {/* Se anuncia solo: el foco se queda en el botón. */}
            <p role="status" className="text-sm text-accent">
              {saved && 'Guardado en este navegador.'}
            </p>
          </div>
        </form>

        <div className="lg:col-span-5">
          <h2 className="text-base font-medium">Mis pedidos</h2>

          {orders.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              Todavía no hay ninguno. Cuando hagas uno va a aparecer acá con su código de seguimiento.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-hairline border-y border-hairline">
              {orders.map((order) => (
                <li key={order.code} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <Link to={`/pedido/${order.code}`} className="tnum text-sm font-medium">
                      {order.code}
                    </Link>
                    <p className="mt-1 text-sm text-ink-muted">
                      {orderDate.format(new Date(order.createdAt))} ·{' '}
                      {order.lines.length} {order.lines.length === 1 ? 'producto' : 'productos'}
                    </p>
                  </div>
                  <p className="tnum shrink-0 text-sm">{pesos.format(order.total)}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-10 rounded-[var(--radius-shell)] border border-hairline bg-surface p-6">
            <h3 className="text-sm font-medium">Favoritos</h3>
            <p className="mt-2 text-sm text-ink-muted">
              {savedCount === 0
                ? 'Todavía no guardaste ninguno.'
                : `${savedCount} ${savedCount === 1 ? 'celular guardado' : 'celulares guardados'}.`}
            </p>
            <Link
              to="/favoritos"
              className="mt-4 inline-block text-xs font-medium tracking-[0.12em] text-accent uppercase"
            >
              Ver favoritos
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
