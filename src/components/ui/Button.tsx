import { Link } from 'react-router-dom'
import { ArrowUpRight } from '@phosphor-icons/react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

type Variant = 'primary' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

/*
  El contraste es la razón entera de que la variante primaria lleve texto casi
  negro: el naranja de acento da 6,0:1 contra #0A0705 y sólo 3,5:1 contra
  blanco, que falla AA por debajo de 18 px. Blanco sobre naranja es lo primero
  que todo el mundo prueba y es ilegible.
*/
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:bg-[#f06a3b]',
  ghost: 'bg-surface-2 text-ink border border-hairline hover:border-hairline-strong hover:bg-[#1d1d22]',
}

const WELLS: Record<Variant, string> = {
  primary: 'bg-accent-ink/12',
  ghost: 'bg-white/8',
}

/*
  `sm` existe para un solo caso: un botón anidado dentro de otra píldora. Ahí el
  tamaño normal deja la cápsula exterior con dos píxeles de aire a cada lado y
  el conjunto se lee como un botón con un borde raro en vez de como un control
  dentro de una barra. Fuera de ese caso no hay que usarlo: un botón de 36px de
  alto suelto en la página es un botón que cuesta acertar.
*/
const SIZES: Record<Size, string> = {
  sm: 'py-2 text-sm',
  md: 'py-2.5 text-[0.9375rem]',
  lg: 'py-3.5 text-base',
}

type CommonProps = {
  variant?: Variant
  size?: Size
  /** Anida la flecha en su propio pozo circular, a ras del interior de la píldora. */
  withArrow?: boolean
  /** Ocupa todo el ancho disponible. Necesario en el cajón y en el checkout. */
  block?: boolean
  children: ReactNode
  className?: string
}

type ButtonAsLink = CommonProps & Omit<ComponentPropsWithoutRef<'a'>, 'href'> & { to: string; href?: never }
type ButtonAsAnchor = CommonProps & ComponentPropsWithoutRef<'a'> & { href: string; to?: never }
type ButtonAsButton = CommonProps & ComponentPropsWithoutRef<'button'> & { to?: never; href?: never }

type ButtonProps = ButtonAsLink | ButtonAsAnchor | ButtonAsButton

/**
 * El botón de la tienda, en tres formas: enlace de router, ancla normal y botón
 * real.
 *
 * La distinción no es cosmética. Un control que navega tiene que ser un enlace
 * —se puede abrir en otra pestaña, se copia, el lector de pantalla lo anuncia
 * como enlace— y un control que ejecuta una acción tiene que ser un `<button>`.
 * Antes esto era siempre un `<a>`, y "Agregar al carrito" se anunciaba como un
 * enlace que no llevaba a ninguna parte.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  withArrow,
  block,
  children,
  className,
  ...rest
}: ButtonProps) {
  const classes = [
    'group inline-flex items-center gap-3 rounded-full pl-6 font-medium',
    block ? 'w-full justify-center' : '',
    withArrow ? 'pr-2.5' : 'pr-6',
    // La duración se queda por debajo del techo de 300 ms: una llamada a la
    // acción que tarda más que eso en acusar la pulsación se lee como lenta.
    'transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-out)]',
    'active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45',
    SIZES[size],
    VARIANTS[variant],
    className ?? '',
  ].join(' ')

  const content = (
    <>
      {/* whitespace-nowrap: una etiqueta de CTA que envuelve a dos líneas es un botón roto. */}
      <span className="whitespace-nowrap">{children}</span>
      {withArrow && (
        <span
          className={[
            'flex size-8 shrink-0 items-center justify-center rounded-full',
            'transition-transform duration-200 ease-[var(--ease-out)]',
            'group-hover:translate-x-0.5 group-hover:-translate-y-px',
            WELLS[variant],
          ].join(' ')}
        >
          <ArrowUpRight size={15} weight="bold" aria-hidden />
        </span>
      )}
    </>
  )

  if ('to' in rest && rest.to) {
    const { to, ...anchorProps } = rest as ButtonAsLink
    return (
      <Link to={to} className={classes} {...anchorProps}>
        {content}
      </Link>
    )
  }

  if ('href' in rest && rest.href) {
    return (
      <a className={classes} {...(rest as ComponentPropsWithoutRef<'a'>)}>
        {content}
      </a>
    )
  }

  return (
    <button type="button" className={classes} {...(rest as ComponentPropsWithoutRef<'button'>)}>
      {content}
    </button>
  )
}
