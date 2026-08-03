import { useState } from 'react'
import { CaretDown } from '@phosphor-icons/react'
import type { FacetOption, Filters } from '@/lib/shop'

type Group = {
  key: keyof Pick<Filters, 'brands' | 'os' | 'tiers' | 'forms' | 'price'>
  title: string
  options: FacetOption[]
  /** Los grupos largos empiezan cerrados para que el panel quepa en pantalla. */
  collapsed?: boolean
}

type FilterPanelProps = {
  filters: Filters
  groups: Group[]
  onToggle: (key: Group['key'], value: string) => void
  onToggleFlag: (key: 'inStock' | 'onSale') => void
}

/**
 * El panel de facetas.
 *
 * Casillas reales dentro de un `fieldset` con `legend`, no botones con estado:
 * un filtro multiselección *es* un grupo de casillas, y reimplementarlo con
 * `div`s obliga a reescribir a mano el foco, el anuncio del estado y la
 * navegación por teclado que el navegador ya trae.
 *
 * Cada opción lleva su recuento. Un filtro que no dice cuántos resultados
 * quedan obliga a probarlo para averiguarlo, y probar filtros que devuelven
 * cero es la forma más rápida de que alguien abandone un catálogo.
 */
export function FilterPanel({ filters, groups, onToggle, onToggleFlag }: FilterPanelProps) {
  const [closed, setClosed] = useState<string[]>(
    groups.filter((group) => group.collapsed).map((group) => group.key),
  )

  const toggleGroup = (key: string) =>
    setClosed((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    )

  return (
    <div className="flex flex-col divide-y divide-hairline">
      {groups.map((group) => {
        const isClosed = closed.includes(group.key)
        const selected = filters[group.key] as string[]

        // Un grupo sin opciones no se dibuja. Un título con un desplegable
        // vacío debajo parece un fallo de carga, no una faceta agotada.
        if (group.options.length === 0) return null

        return (
          <fieldset key={group.key} className="py-5 first:pt-0">
            <legend className="sr-only">{group.title}</legend>

            <button
              type="button"
              onClick={() => toggleGroup(group.key)}
              aria-expanded={!isClosed}
              className="flex w-full items-center justify-between text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase"
            >
              {group.title}
              <CaretDown
                size={12}
                weight="bold"
                aria-hidden
                className={`transition-transform duration-200 ease-[var(--ease-out)] ${isClosed ? '' : 'rotate-180'}`}
              />
            </button>

            {!isClosed && (
              <div className="mt-4 flex flex-col gap-2.5">
                {group.options.map((option) => {
                  const checked = selected.includes(option.value)
                  return (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-center gap-3 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggle(group.key, option.value)}
                        className="peer sr-only"
                      />
                      {/* La marca es un cuadrado que se rellena de acento; el
                          estado nunca depende sólo del color porque el borde
                          también cambia. */}
                      <span
                        aria-hidden
                        className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-hairline-strong transition-colors duration-150 peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                      >
                        {checked && (
                          <svg viewBox="0 0 10 8" className="h-2 w-2.5 fill-none stroke-accent-ink stroke-2">
                            <path d="M1 4l2.5 2.5L9 1" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className={checked ? 'text-ink' : 'text-ink-soft'}>{option.label}</span>
                      <span className="tnum ml-auto text-xs text-ink-muted">{option.count}</span>
                    </label>
                  )
                })}
              </div>
            )}
          </fieldset>
        )
      })}

      <fieldset className="py-5">
        <legend className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase">
          Disponibilidad
        </legend>
        <div className="mt-4 flex flex-col gap-2.5">
          {(
            [
              { key: 'inStock' as const, label: 'Sólo con stock' },
              { key: 'onSale' as const, label: 'Sólo en oferta' },
            ]
          ).map((flag) => (
            <label key={flag.key} className="flex cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={filters[flag.key]}
                onChange={() => onToggleFlag(flag.key)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-hairline-strong transition-colors duration-150 peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
              >
                {filters[flag.key] && (
                  <svg viewBox="0 0 10 8" className="h-2 w-2.5 fill-none stroke-accent-ink stroke-2">
                    <path d="M1 4l2.5 2.5L9 1" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className={filters[flag.key] ? 'text-ink' : 'text-ink-soft'}>{flag.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
