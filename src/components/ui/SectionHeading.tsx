import { Link } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react'
import { Reveal } from './Reveal'

type SectionHeadingProps = {
  /** Etiqueta en versalitas sobre el título. Da contexto sin robarle peso. */
  eyebrow: string
  title: string
  description?: string
  /** Enlace de la esquina derecha. Siempre lleva a la lista completa. */
  action?: { to: string; label: string }
}

/**
 * La cabecera de sección de la tienda.
 *
 * Una sola pieza para las nueve secciones de la portada y las cabeceras de las
 * páginas internas: si cada bloque compusiera su propio título, la jerarquía se
 * iría desalineando sección a sección hasta que la página dejara de leerse como
 * una sola cosa.
 */
export function SectionHeading({ eyebrow, title, description, action }: SectionHeadingProps) {
  return (
    <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">{eyebrow}</p>
        <h2 className="display-lg mt-4 max-w-[18ch]">{title}</h2>
        {description && <p className="body-lg mt-4 text-ink-soft">{description}</p>}
      </div>

      {action && (
        <Link
          to={action.to}
          // `py-2.5` sube el área de pulsación por encima del mínimo; la
          // etiqueta sola se queda en veinte píxeles de alto.
          className="group inline-flex shrink-0 items-center gap-2 py-2.5 text-sm font-medium tracking-[0.1em] text-ink-soft uppercase transition-colors duration-200 ease-[var(--ease-out)] hover:text-ink"
        >
          {action.label}
          <ArrowRight
            size={14}
            weight="bold"
            aria-hidden
            className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
          />
        </Link>
      )}
    </Reveal>
  )
}
