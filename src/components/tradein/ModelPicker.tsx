import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { TRADE_IN_MODELS, type TradeInModel } from '@/data/tradeIn'
import { brandName, pesos } from '@/lib/catalog'

/** El techo del modelo: capacidad más alta y sin una marca. */
const ceilingOf = (model: TradeInModel) =>
  model.base + Math.max(...model.storages.map((storage) => storage.bonus))

/**
 * El selector de equipo.
 *
 * Un buscador y la lista, sin filtro de marca. Los chips que había aquí eran
 * una segunda forma de hacer lo que el campo de texto ya hacía mejor: escribir
 * "sam" deja la lista igual que pulsar Samsung, y con dos controles delante hay
 * que decidir cuál usar antes de poder buscar. Cada fila dice ya su marca, así
 * que tampoco se pierde de dónde es cada equipo.
 *
 * Cada fila lleva el tope de tasación a la derecha, y dice "hasta". Es el
 * número del equipo impecable con la mayor capacidad, y ponerlo así —en vez de
 * un valor a secas que después baja— evita la única decepción que arruina un
 * cotizador: creer que ya te ofrecieron una cifra y verla caer paso a paso.
 */
export function ModelPicker({
  value,
  onChange,
}: {
  value: string | null
  onChange: (model: TradeInModel) => void
}) {
  const [query, setQuery] = useState('')

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return TRADE_IN_MODELS
    return TRADE_IN_MODELS.filter((model) =>
      `${brandName(model.brand)} ${model.name}`.toLowerCase().includes(needle),
    )
  }, [query])

  return (
    /*
      Sigue siendo un `fieldset` aunque su leyenda no se vea: la pregunta la
      escribe el paso que envuelve a esto, y repetirla aquí sería leerla dos
      veces. Quitar el `fieldset` sí tenía coste —los radios se quedaban sin
      nombre de grupo y un lector de pantalla anunciaba "1 de 50" sin decir de
      qué—, así que se queda con la leyenda escondida.
    */
    <fieldset>
      <legend className="sr-only">Modelo del equipo a canjear</legend>

      <div className="relative">
        <MagnifyingGlass
          size={17}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscá tu modelo: iPhone 13, Galaxy S23…"
          autoComplete="off"
          spellCheck={false}
          aria-label="Buscar modelo"
          className="w-full rounded-[var(--radius-control)] border border-hairline bg-surface py-3 pr-4 pl-11 outline-none transition-colors duration-200 focus:border-hairline-strong"
        />
      </div>

      {results.length === 0 ? (
        <p className="mt-4 rounded-[var(--radius-control)] border border-hairline bg-surface px-4 py-5 text-sm text-ink-soft">
          No tenemos ese modelo en la tabla de canje.{' '}
          <Link to="/contacto" className="text-accent underline underline-offset-4">
            Escribinos
          </Link>{' '}
          y lo tasamos a mano en el día.
        </p>
      ) : (
        /*
          Alto máximo y scroll propio: la lista completa son cincuenta filas.

          La medida está atada al alto de la ventana y no sólo a un `rem` fijo,
          que es lo que hacía que en un celular el paso no entrara entero: 24rem
          son 384px, más el buscador y los botones no caben en los 640 de un
          teléfono chico. Con `min()` la lista cede en pantallas bajas y
          conserva su alto cómodo en las altas.
        */
        <div
          // Lenis le cede la rueda a este panel mientras el puntero esté encima;
          // sin esto la lista se queda quieta y lo que se mueve es la página.
          data-lenis-prevent
          className="mt-4 max-h-[min(24rem,38vh)] overflow-y-auto rounded-[var(--radius-control)] border border-hairline"
        >
          <div className="flex flex-col divide-y divide-hairline">
            {results.map((model) => {
              const checked = model.id === value
              return (
                <label
                  key={model.id}
                  className={[
                    'relative flex cursor-pointer items-center gap-3 px-4 py-3',
                    'transition-colors duration-200 ease-[var(--ease-out)]',
                    checked ? 'bg-surface-2' : 'hover:bg-surface',
                  ].join(' ')}
                >
                  <input
                    type="radio"
                    name="modelo-canje"
                    value={model.id}
                    checked={checked}
                    onChange={() => onChange(model)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 peer-focus-visible:outline peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-accent"
                  />
                  <span
                    aria-hidden
                    className={[
                      'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150',
                      checked ? 'border-accent' : 'border-hairline-strong',
                    ].join(' ')}
                  >
                    {checked && <span className="size-2 rounded-full bg-accent" />}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${checked ? 'text-ink' : 'text-ink-soft'}`}>
                      {model.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {brandName(model.brand)} · {model.year}
                    </span>
                  </span>

                  <span className="tnum shrink-0 text-right text-sm text-ink-muted">
                    hasta {pesos.format(ceilingOf(model))}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      )}
    </fieldset>
  )
}
