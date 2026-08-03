import { Fragment } from 'react'
import { Link } from 'react-router-dom'

export type Crumb = { label: string; to?: string }

/**
 * Migas. El último elemento nunca es un enlace —lleva a la página en la que ya
 * estás— y se marca con `aria-current`, que es la única parte de esto que un
 * lector de pantalla necesita para situarse.
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
        {items.map((item, index) => (
          <Fragment key={`${item.label}-${index}`}>
            {index > 0 && (
              <li aria-hidden className="text-ink-muted/50">
                /
              </li>
            )}
            <li>
              {item.to ? (
                <Link
                  to={item.to}
                  className="transition-colors duration-200 ease-[var(--ease-out)] hover:text-ink"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-ink-soft">
                  {item.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}
