import { Star } from '@phosphor-icons/react'

type StarsProps = {
  score: number
  count?: number
  size?: number
  className?: string
}

/**
 * Valoración media.
 *
 * Las estrellas van `aria-hidden` y el dato real se expone como texto: cinco
 * iconos parcialmente rellenos son ruido puro para un lector de pantalla, y
 * "4,7 sobre 5 con 1.842 valoraciones" es la información completa en una línea.
 */
export function Stars({ score, count, size = 13, className }: StarsProps) {
  const rounded = Math.round(score)

  return (
    <span className={['inline-flex items-center gap-2', className ?? ''].join(' ')}>
      <span className="flex items-center gap-0.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((index) => (
          <Star
            key={index}
            size={size}
            weight={index < rounded ? 'fill' : 'regular'}
            className={index < rounded ? 'text-accent' : 'text-ink-muted'}
          />
        ))}
      </span>
      <span className="tnum text-xs text-ink-muted">
        {score.toLocaleString('es-AR', { minimumFractionDigits: 1 })}
        {count !== undefined && ` (${count.toLocaleString('es-AR')})`}
      </span>
      <span className="sr-only">
        {score.toLocaleString('es-AR', { minimumFractionDigits: 1 })} sobre 5
        {count !== undefined && ` con ${count.toLocaleString('es-AR')} valoraciones`}
      </span>
    </span>
  )
}
