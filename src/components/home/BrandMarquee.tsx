import { Link } from 'react-router-dom'
import { useReducedMotion } from 'motion/react'
import { BRANDS } from '@/lib/catalog'

/**
 * El carrusel de marcas.
 *
 * La lista se duplica y la pista se desplaza exactamente la mitad de su ancho,
 * que es lo que hace que el bucle no tenga costura. La copia va `aria-hidden`
 * para que un lector de pantalla no lea doce marcas dos veces.
 *
 * Con movimiento reducido no se anima: se convierte en una fila normal con
 * scroll horizontal, que sigue conteniendo la misma información y el mismo
 * conjunto de enlaces.
 */
export function BrandMarquee() {
  const reduceMotion = useReducedMotion()

  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {BRANDS.map((brand) => (
        <li key={brand.id} className="px-7">
          <Link
            to={`/catalogo?marca=${brand.id}`}
            tabIndex={hidden ? -1 : undefined}
            className="block py-2.5 text-lg font-medium tracking-tight whitespace-nowrap text-ink-muted transition-colors duration-200 ease-[var(--ease-out)] hover:text-ink"
          >
            {brand.name}
          </Link>
        </li>
      ))}
    </ul>
  )

  return (
    <section className="page-surface relative overflow-hidden border-y border-hairline py-10">
      <h2 className="sr-only">Marcas que distribuimos</h2>
      <p className="mb-8 text-center text-[0.6875rem] tracking-[0.18em] text-ink-muted uppercase">
        Doce fabricantes, todos con garantía oficial en el país
      </p>

      {reduceMotion ? (
        <div className="overflow-x-auto">
          <div className="flex w-max px-5">{row(false)}</div>
        </div>
      ) : (
        <div className="relative flex w-max animate-[marquee_38s_linear_infinite] hover:[animation-play-state:paused]">
          {row(false)}
          {row(true)}
        </div>
      )}

      {/* Difuminado en los dos extremos, para que los enlaces entren y salgan
          en lugar de aparecer cortados contra el borde. */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-linear-to-r from-canvas to-transparent"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-linear-to-l from-canvas to-transparent"
        aria-hidden
      />
    </section>
  )
}
