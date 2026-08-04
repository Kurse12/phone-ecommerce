import { CheckCircle, LockKey, WarningOctagon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { pesos } from '@/lib/catalog'
import { orderDate } from '@/lib/orders'
import { QUOTE_VALID_DAYS, quoteExpiry, type SavedQuote, type TradeInQuote } from '@/lib/tradein'

/** Con signo y con espacio duro: un descuento sin el menos delante se lee como suma. */
const signed = (amount: number) =>
  `${amount < 0 ? '−' : '+'} ${pesos.format(Math.abs(amount))}`

/**
 * El resultado de la tasación: rechazado por bloqueo, o tasado con el desglose
 * entero a la vista. El desglose no es un extra: es lo único que separa a un
 * cotizador de un número inventado, y las líneas suman exactamente el total que
 * se lee arriba.
 *
 * Sin marco propio. Esto siempre se dibuja dentro de la tarjeta del paso, y un
 * recuadro con fondo y borde dentro de otro recuadro con fondo y borde es la
 * caja dentro de la caja que delata a un componente mudado de sitio. El aviso
 * de rechazo se marca con el color del rótulo y del icono; el borde de alarma lo
 * pone la tarjeta que lo contiene.
 */
export function QuotePanel({
  quote,
  saved,
  onSave,
}: {
  quote: TradeInQuote | null
  saved?: SavedQuote
  onSave: () => void
}) {
  if (!quote) return null

  if (quote.status === 'rechazado') {
    return (
      <div>
        <div className="flex items-center gap-2.5 text-accent">
          <WarningOctagon size={20} weight="fill" aria-hidden />
          <p className="text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
            No lo podemos tomar
          </p>
        </div>

        <h3 className="display-md mt-4">Este {quote.model.name} no entra en el plan canje.</h3>
        <p className="mt-3 text-sm text-ink-soft">
          No es una tasación baja: es que no hay tasación posible. Un equipo así no se puede
          reactivar ni revender, y ofrecerte unos pesos por él sería quedarnos con un problema que
          después sería tuyo igual.
        </p>

        <ul className="mt-6 flex flex-col divide-y divide-hairline border-t border-hairline">
          {quote.blockers.map((blocker) => (
            <li key={blocker.id} className="py-5">
              <p className="flex items-start gap-2.5 text-sm font-medium text-ink">
                <LockKey size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                {blocker.label(quote.model.os)}
              </p>
              <p className="mt-2.5 text-sm text-ink-muted">{blocker.reason(quote.model.os)}</p>
              <p className="mt-3 text-sm text-ink-soft">
                <span className="text-ink">Cómo resolverlo. </span>
                {blocker.fix(quote.model.os)}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-2">
          <Button to="/contacto" variant="ghost" block>
            Consultar con un tasador
          </Button>
        </div>
      </div>
    )
  }

  const [start, ...adjustments] = quote.lines

  return (
    <div>
      <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase">
        Te lo tomamos por
      </p>
      <p className="tnum display-lg mt-3">{pesos.format(quote.total)}</p>
      <p className="mt-2 text-sm text-ink-muted">
        Se descuenta del total antes de pagar, no después en forma de crédito.
      </p>

      <dl className="mt-7 flex flex-col divide-y divide-hairline border-t border-hairline text-sm">
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-ink-soft">{start.label}</dt>
          <dd className="tnum shrink-0">{pesos.format(start.amount)}</dd>
        </div>

        {adjustments.map((line, index) => (
          <div key={`${line.label}-${index}`} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="min-w-0 text-ink-soft">
              {line.label}
              {line.detail && <span className="block text-xs text-ink-muted">{line.detail}</span>}
            </dt>
            <dd className={`tnum shrink-0 ${line.amount < 0 ? 'text-ink-muted' : 'text-accent'}`}>
              {signed(line.amount)}
            </dd>
          </div>
        ))}

        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="font-medium">Total del canje</dt>
          <dd className="tnum shrink-0 font-medium">{pesos.format(quote.total)}</dd>
        </div>
      </dl>

      {quote.total < quote.best && (
        <p className="mt-4 text-sm text-ink-muted">
          El mismo equipo sin nada que declarar valdría {pesos.format(quote.best)}.
        </p>
      )}

      {saved ? (
        <div className="mt-7 rounded-[var(--radius-core)] border border-hairline bg-surface-2 p-4">
          <p className="flex items-center gap-2 text-sm text-ink">
            <CheckCircle size={17} weight="fill" className="shrink-0 text-accent" aria-hidden />
            Tasación guardada
          </p>
          <p className="tnum mt-2 text-lg">{saved.code}</p>
          <p className="mt-1.5 text-sm text-ink-muted">
            Válida hasta el {orderDate.format(quoteExpiry(saved.createdAt))}. Llevala al mostrador o
            pegala en el checkout.
          </p>
        </div>
      ) : (
        <div className="mt-7">
          <Button onClick={onSave} block>
            Guardar esta tasación
          </Button>
          <p className="mt-3 text-center text-xs text-ink-muted">
            Se guarda {QUOTE_VALID_DAYS} días con un código. No pedimos ningún dato.
          </p>
        </div>
      )}

      <div className="mt-3">
        <Button to="/catalogo" variant="ghost" block>
          Ver el catálogo
        </Button>
      </div>
    </div>
  )
}
