import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Package, SealCheck, ShieldCheck, Truck } from '@phosphor-icons/react'

const TRUST = [
  { icon: SealCheck, title: 'Sellados de fábrica', detail: 'Importación directa, nunca reacondicionados.' },
  { icon: Truck, title: 'Envío gratis', detail: 'En pedidos por encima de $450.000.' },
  { icon: ShieldCheck, title: '3 años de garantía', detail: 'Muy por encima del mínimo legal.' },
  { icon: Package, title: '30 días para devolver', detail: 'Sin explicaciones y con la etiqueta paga.' },
]

const COLUMNS = [
  {
    title: 'Comprar',
    links: [
      { to: '/catalogo', label: 'Todo el catálogo' },
      { to: '/catalogo?so=ios', label: 'iPhone' },
      { to: '/catalogo?so=android', label: 'Android' },
      { to: '/catalogo?formato=plegable-libro,plegable-concha', label: 'Plegables' },
      { to: '/catalogo?oferta=1', label: 'Ofertas' },
      { to: '/plan-canje', label: 'Cotizar plan canje' },
    ],
  },
  {
    title: 'Ayuda',
    links: [
      { to: '/seguimiento', label: 'Seguir un pedido' },
      { to: '/ayuda/envios', label: 'Envíos y entregas' },
      { to: '/ayuda/devoluciones', label: 'Cambios y devoluciones' },
      { to: '/ayuda/faq', label: 'Preguntas frecuentes' },
    ],
  },
  {
    title: 'Nosotros',
    links: [
      { to: '/nosotros', label: 'La distribuidora' },
      { to: '/guia', label: 'Cómo elegir celular' },
      { to: '/marcas', label: 'Marcas' },
      { to: '/contacto', label: 'Contacto' },
    ],
  },
]

export function SiteFooter() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  return (
    <footer className="relative z-10 mt-24 border-t border-hairline bg-canvas">
      {/* Cinta de garantías. Va arriba del pie porque es lo que una persona
          comprueba justo antes de decidirse, no después de haber comprado. */}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 border-b border-hairline px-5 py-12 md:grid-cols-4 md:px-8">
        {TRUST.map(({ icon: Icon, title, detail }) => (
          <div key={title} className="flex gap-3">
            <Icon size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <div>
              <p className="text-sm font-medium">{title}</p>
              <p className="mt-1 text-sm text-ink-muted">{detail}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-14 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-[0.95rem] font-semibold tracking-[0.2em] uppercase">Tienda</p>
          <p className="body-lg mt-4 text-ink-soft">
            Distribuidor multimarca de telefonía. Doce fabricantes, cuarenta y ocho referencias en stock
            y depósito propio en CABA.
          </p>

          <form
            className="mt-8"
            onSubmit={(event) => {
              event.preventDefault()
              setSent(true)
            }}
          >
            <label htmlFor="newsletter" className="text-sm text-ink-soft">
              Avisame de bajadas de precio
            </label>
            <div className="mt-3 flex max-w-sm gap-2">
              <input
                id="newsletter"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="tu@mail.com"
                className="min-w-0 flex-1 rounded-[var(--radius-control)] border border-hairline bg-surface px-4 py-2.5 text-sm outline-none transition-colors duration-200 placeholder:text-ink-muted focus:border-hairline-strong"
              />
              <button
                type="submit"
                className="flex shrink-0 items-center gap-2 rounded-[var(--radius-control)] bg-accent px-4 py-2.5 text-sm font-medium text-accent-ink transition-colors duration-200 hover:bg-[#f06a3b]"
              >
                Suscribirme
                <ArrowRight size={14} weight="bold" aria-hidden />
              </button>
            </div>
            {/* `role="status"` y no un texto suelto: la confirmación tiene que
                anunciarse sola, porque el foco se queda en el botón. */}
            <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
              {sent && 'Apuntado. Escribimos como mucho una vez al mes.'}
            </p>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase">
                {column.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-ink-soft transition-colors duration-200 ease-[var(--ease-out)] hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-hairline">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-xs text-ink-muted md:flex-row md:items-center md:justify-between md:px-8">
          <p>© {new Date().getFullYear()}. Todos los derechos reservados.</p>
          {/* Dicho donde se ve, no en un aviso legal que nadie abre. */}
          <p>Tienda de demostración · Los pagos no son reales.</p>
        </div>
      </div>
    </footer>
  )
}
