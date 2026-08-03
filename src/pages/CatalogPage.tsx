import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { FunnelSimple, X } from '@phosphor-icons/react'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { ProductGrid } from '@/components/shop/ProductGrid'
import { FilterPanel } from '@/components/shop/FilterPanel'
import { Button } from '@/components/ui/Button'
import {
  PHONES,
  SORTS,
  activeFilterCount,
  applyFilters,
  buildFacets,
  filtersFromParams,
  paramsFromFilters,
  sortPhones,
  type Filters,
  type SortId,
} from '@/lib/shop'
import { pesos } from '@/lib/catalog'
import { easeOut, springDrawer } from '@/lib/motion'

/**
 * El catálogo.
 *
 * Todo el estado vive en la query string y no en React. Es lo que hace que un
 * enlace filtrado se pueda compartir, que recargar no pierda la selección y que
 * el botón "atrás" deshaga un filtro en lugar de sacarte de la página. La
 * cabecera del sitio se apoya en lo mismo: sus enlaces a iPhone, Android y
 * Plegables no son rutas propias, son este catálogo con parámetros.
 */
export default function CatalogPage() {
  const reduceMotion = useReducedMotion()
  const [params, setParams] = useSearchParams()
  const [panelOpen, setPanelOpen] = useState(false)

  const filters = useMemo(() => filtersFromParams(params), [params])

  const facets = useMemo(() => buildFacets(PHONES, filters), [filters])
  const results = useMemo(
    () => sortPhones(applyFilters(PHONES, filters), filters.sort),
    [filters],
  )

  /* El panel móvil bloquea el scroll de fondo mientras está abierto. */
  useEffect(() => {
    if (!panelOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPanelOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [panelOpen])

  /*
    `replace: true` en cada cambio de faceta. Sin él, marcar cinco casillas deja
    cinco entradas en el historial y hacen falta cinco pulsaciones de "atrás"
    para volver a donde estabas.
  */
  const commit = (next: Filters) => setParams(paramsFromFilters(next), { replace: true })

  const toggleValue = (key: 'brands' | 'os' | 'tiers' | 'forms' | 'price', value: string) => {
    const current = filters[key] as string[]
    commit({
      ...filters,
      [key]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    } as Filters)
  }

  const toggleFlag = (key: 'inStock' | 'onSale') => commit({ ...filters, [key]: !filters[key] })

  const groups = [
    { key: 'brands' as const, title: 'Marca', options: facets.brands },
    { key: 'os' as const, title: 'Sistema', options: facets.os },
    { key: 'tiers' as const, title: 'Gama', options: facets.tiers },
    { key: 'price' as const, title: 'Precio', options: facets.price },
    { key: 'forms' as const, title: 'Formato', options: facets.forms, collapsed: true },
  ]

  const activeCount = activeFilterCount(filters)

  const cheapest = results.length ? Math.min(...results.map((phone) => phone.basePrice)) : 0
  const dearest = results.length ? Math.max(...results.map((phone) => phone.basePrice)) : 0

  const panel = (
    <FilterPanel filters={filters} groups={groups} onToggle={toggleValue} onToggleFlag={toggleFlag} />
  )

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Catálogo' }]} />

      <header className="mt-8 border-b border-hairline pb-8">
        <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">Catálogo</p>
        <h1 className="display-lg mt-4">
          {filters.q ? `Resultados para «${filters.q}»` : 'Todos los celulares'}
        </h1>
        <p className="mt-4 text-sm text-ink-soft">
          {results.length === 0
            ? 'Ningún celular cumple estos filtros.'
            : `${results.length} ${results.length === 1 ? 'modelo' : 'modelos'} · de ${pesos.format(cheapest)} a ${pesos.format(dearest)}`}
        </p>
      </header>

      <div className="mt-8 flex gap-10">
        {/* Panel fijo en escritorio. `sticky` y no `fixed`: tiene que dejar de
            seguir cuando llega al pie, no flotar sobre él. */}
        <aside className="hidden w-60 shrink-0 lg:block">
          {/*
            `data-lenis-prevent`: con doce marcas y cinco escaleras de filtros
            la columna desborda su propio alto, y el suavizado global se queda
            con la rueda de todo el documento salvo donde se le diga. Es el
            único panel de la tienda con scroll propio que convive con la página
            —los otros dos son modales—, así que sin esto rodar sobre los
            filtros mueve la rejilla de al lado.
          */}
          <div
            className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto pr-2"
            data-lenis-prevent
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-sm font-medium">Filtros</h2>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={() => commit({ ...filters, brands: [], os: [], tiers: [], forms: [], price: [], inStock: false, onSale: false })}
                  className="text-xs text-accent"
                >
                  Limpiar ({activeCount})
                </button>
              )}
            </div>
            {panel}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-8 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="flex items-center gap-2 rounded-full border border-hairline px-4 py-2.5 text-sm transition-colors duration-200 hover:border-hairline-strong lg:hidden"
            >
              <FunnelSimple size={15} aria-hidden />
              Filtros
              {activeCount > 0 && (
                <span className="tnum rounded-full bg-accent px-1.5 text-xs text-accent-ink">
                  {activeCount}
                </span>
              )}
            </button>

            <label className="ml-auto flex items-center gap-3 text-sm">
              <span className="text-ink-muted">Ordenar</span>
              {/*
                Un `<select>` nativo. En móvil abre la rueda del sistema, que es
                más rápida y más accesible que cualquier desplegable propio, y
                aquí no hay nada que ganar sustituyéndolo.
              */}
              <select
                value={filters.sort}
                onChange={(event) => commit({ ...filters, sort: event.target.value as SortId })}
                className="rounded-[var(--radius-control)] border border-hairline bg-surface px-3 py-2 text-sm outline-none transition-colors duration-200 focus:border-hairline-strong"
              >
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id} className="bg-surface">
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {results.length === 0 ? (
            /*
              El vacío devuelve la acción que lo arregla. "Sin resultados" a
              secas deja al usuario adivinando cuál de los seis filtros que
              puso es el que sobra.
            */
            <div className="flex flex-col items-start gap-5 rounded-[var(--radius-shell)] border border-hairline bg-surface px-8 py-14">
              <p className="body-lg text-ink-soft">
                No hay ningún celular que cumpla todo lo que pediste a la vez. Suele pasar al
                cruzar un tramo de precio con una gama.
              </p>
              <Button onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                Quitar todos los filtros
              </Button>
            </div>
          ) : (
            <ProductGrid phones={results} columns={3} />
          )}
        </div>
      </div>

      {/* --------------------------------------------------- panel en móvil */}
      <AnimatePresence>
        {panelOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-70 bg-canvas/70 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: easeOut }}
              onClick={() => setPanelOpen(false)}
              aria-hidden
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Filtros"
              className="fixed inset-y-0 left-0 z-80 flex w-full max-w-xs flex-col border-r border-hairline bg-surface lg:hidden"
              initial={reduceMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={reduceMotion ? { duration: 0.15 } : springDrawer}
            >
              <header className="flex items-center justify-between border-b border-hairline px-5 py-4">
                <h2 className="text-base font-medium">Filtros</h2>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Cerrar los filtros"
                  className="flex size-10 items-center justify-center rounded-full hover:bg-white/6"
                >
                  <X size={18} aria-hidden />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto px-5 py-5" data-lenis-prevent>
                {panel}
              </div>

              <footer className="border-t border-hairline p-5">
                <Button block onClick={() => setPanelOpen(false)}>
                  Ver {results.length} {results.length === 1 ? 'modelo' : 'modelos'}
                </Button>
              </footer>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
