import { Link } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'
import { USE_CASES } from '@/lib/shop'

/**
 * Los seis accesos por intención.
 *
 * Una lista y no una rejilla de tarjetas: son enlaces de navegación, no
 * productos, y darles el mismo peso visual que a una ficha haría competir dos
 * cosas distintas por la misma atención. La numeración a la izquierda dice
 * cuántos son de un vistazo, que es lo único que hace falta saber antes de
 * empezar a leerlos.
 */
export function UseCases() {
  return (
    <section className="page-surface relative px-5 py-24 md:px-8">
      <div className="relative mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Por dónde empezar"
          title="¿Qué estás buscando?"
          description="Seis atajos al catálogo con los filtros ya puestos. Ninguno lleva a una categoría inventada: todos son una consulta real sobre el stock."
        />

        <ul className="mt-14 border-t border-hairline">
          {USE_CASES.map((useCase, index) => (
            <Reveal as="li" key={useCase.id} index={index % 3} className="border-b border-hairline">
              <Link
                to={useCase.to}
                className="group flex items-baseline gap-5 py-7 transition-colors duration-300 ease-[var(--ease-out)] sm:gap-10"
              >
                <span className="tnum shrink-0 text-xs text-ink-muted tabular-nums">
                  {String(index + 1).padStart(2, '0')} / {String(USE_CASES.length).padStart(2, '0')}
                </span>

                <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-8">
                  <span className="display-md block transition-colors duration-300 ease-[var(--ease-out)] group-hover:text-accent sm:w-[38%] sm:shrink-0">
                    {useCase.title}
                  </span>
                  <span className="mt-2 block text-sm leading-relaxed text-ink-soft sm:mt-0">
                    {useCase.blurb}
                  </span>
                </span>

                <ArrowRight
                  size={16}
                  weight="bold"
                  aria-hidden
                  className="shrink-0 self-center text-ink-muted transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1.5 group-hover:text-ink"
                />
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
