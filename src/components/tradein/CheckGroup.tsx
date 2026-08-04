/**
 * Un grupo de casillas del cotizador: fallas, extras y bloqueos.
 *
 * `tone="alerta"` es para el bloque de bloqueos. Marcar una de esas casillas no
 * baja la tasación, la cancela, y eso tiene que verse antes de marcarla y no
 * después: la casilla activa se pinta de acento y el borde entero cambia, no
 * sólo un texto de ayuda al pie.
 */

type Check<T extends string> = {
  id: T
  label: string
  detail?: string
}

type CheckGroupProps<T extends string> = {
  legend: string
  help?: string
  values: T[]
  options: Check<T>[]
  onToggle: (id: T) => void
  tone?: 'normal' | 'alerta'
}

export function CheckGroup<T extends string>({
  legend,
  help,
  values,
  options,
  onToggle,
  tone = 'normal',
}: CheckGroupProps<T>) {
  return (
    <fieldset>
      <legend className="text-lg leading-snug font-medium text-balance">{legend}</legend>
      {help && <p className="mt-2 text-sm text-ink-muted">{help}</p>}

      <div className="mt-5 flex flex-col gap-1.5">
        {options.map((option) => {
          const checked = values.includes(option.id)
          return (
            <label
              key={option.id}
              className={[
                'relative flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border px-4 py-2.5',
                'transition-colors duration-200 ease-[var(--ease-out)]',
                checked
                  ? 'border-accent bg-surface-2'
                  : 'border-hairline bg-surface hover:border-hairline-strong',
              ].join(' ')}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(option.id)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-[inherit] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
              />

              {/* Misma marca que el panel de filtros: el estado nunca depende
                  sólo del color, porque el borde cambia con él. */}
              <span
                aria-hidden
                className={[
                  'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150',
                  checked ? 'border-accent bg-accent' : 'border-hairline-strong',
                ].join(' ')}
              >
                {checked && (
                  <svg viewBox="0 0 10 8" className="h-2 w-2.5 fill-none stroke-accent-ink stroke-2">
                    <path d="M1 4l2.5 2.5L9 1" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>

              <span className="min-w-0">
                <span
                  className={`block text-sm ${
                    checked ? (tone === 'alerta' ? 'text-accent' : 'text-ink') : 'text-ink-soft'
                  }`}
                >
                  {option.label}
                </span>
                {/* El detalle baja a `text-xs`: es una aclaración de la opción,
                    no un segundo renglón de la misma importancia, y al mismo
                    cuerpo que el rótulo la fila se leía plana. */}
                {option.detail && (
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
