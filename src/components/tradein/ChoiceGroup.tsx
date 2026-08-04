/**
 * Un grupo de opciones excluyentes del cotizador.
 *
 * Radios de verdad dentro de un `fieldset`, por el mismo motivo que el panel de
 * filtros usa casillas reales: el navegador ya trae la navegación con flechas,
 * el anuncio "3 de 4" del lector de pantalla y el foco agrupado. Reescribir eso
 * con `div`s sale mal siempre y aquí se nota más, porque el formulario tiene
 * seis grupos seguidos y se recorre entero con el teclado.
 */

type Choice<T extends string> = {
  id: T
  label: string
  detail?: string
}

type ChoiceGroupProps<T extends string> = {
  /** Une los radios del grupo. Tiene que ser único en la página. */
  name: string
  /** La pregunta del paso. Es la `legend` real, no un rótulo decorativo. */
  legend: string
  help?: string
  /** `null` mientras no se haya contestado: ninguna opción viene marcada de fábrica. */
  value: T | null
  options: Choice<T>[]
  onChange: (value: T) => void
  /** `tira` para etiquetas cortas —capacidades—; `lista` para las que llevan detalle. */
  layout?: 'lista' | 'tira'
}

export function ChoiceGroup<T extends string>({
  name,
  legend,
  help,
  value,
  options,
  onChange,
  layout = 'lista',
}: ChoiceGroupProps<T>) {
  return (
    <fieldset>
      {/* La leyenda es la pregunta y se lee como tal: en un paso que muestra una
          sola cosa, un rótulo de seis píxeles en versalitas deja la tarjeta sin
          nada que hacer de titular. */}
      <legend className="text-lg leading-snug font-medium text-balance">{legend}</legend>
      {help && <p className="mt-2 text-sm text-ink-muted">{help}</p>}

      <div
        className={layout === 'tira' ? 'mt-5 flex flex-wrap gap-2' : 'mt-5 flex flex-col gap-1.5'}
      >
        {options.map((option) => {
          const checked = option.id === value
          return (
            <label
              key={option.id}
              className={[
                'relative cursor-pointer rounded-[var(--radius-control)] border bg-surface',
                'transition-colors duration-200 ease-[var(--ease-out)]',
                layout === 'tira' ? 'px-4 py-2.5 text-sm' : 'flex items-start gap-3 px-4 py-2.5',
                checked
                  ? 'border-accent bg-surface-2'
                  : 'border-hairline hover:border-hairline-strong',
              ].join(' ')}
            >
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={checked}
                onChange={() => onChange(option.id)}
                className="peer sr-only"
              />
              {/* El anillo de foco vive en un hermano posterior al input porque
                  el propio input está oculto y no puede dibujarlo él. */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[inherit] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
              />

              {layout === 'lista' && (
                <span
                  aria-hidden
                  className={[
                    'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150',
                    checked ? 'border-accent' : 'border-hairline-strong',
                  ].join(' ')}
                >
                  {checked && <span className="size-2 rounded-full bg-accent" />}
                </span>
              )}

              <span className={layout === 'tira' ? '' : 'min-w-0'}>
                <span className={`block text-sm ${checked ? 'text-ink' : 'text-ink-soft'}`}>
                  {option.label}
                </span>
                {option.detail && layout === 'lista' && (
                  <span className="mt-1 block text-xs text-ink-muted">{option.detail}</span>
                )}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
