import type { ReactNode } from 'react'
import { BADGE_LABEL, type Badge } from '@/lib/catalog'

type Tone = 'accent' | 'neutral' | 'outline'

const TONES: Record<Tone, string> = {
  // El acento es el único color de la página, así que sólo lo lleva la oferta:
  // si "nuevo" y "más vendido" también fueran naranjas, dejaría de significar
  // nada en concreto.
  accent: 'bg-accent text-accent-ink',
  neutral: 'bg-white/10 text-ink backdrop-blur-sm',
  outline: 'border border-hairline-strong text-ink-soft',
}

export function Tag({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2.5 py-1 text-[0.6875rem] font-medium tracking-[0.08em] uppercase',
        TONES[tone],
        className ?? '',
      ].join(' ')}
    >
      {children}
    </span>
  )
}

/** Las insignias del producto, con el mismo criterio de color en toda la tienda. */
export function BadgeTag({ badge }: { badge: Badge }) {
  return <Tag tone={badge === 'oferta' ? 'accent' : 'neutral'}>{BADGE_LABEL[badge]}</Tag>
}
