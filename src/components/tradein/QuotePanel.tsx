import { CheckCircle, LockKey, WarningOctagon, WhatsappLogo } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { pesos } from '@/lib/catalog'
import { orderDate } from '@/lib/orders'
import {
  QUOTE_VALID_DAYS,
  quoteExpiry,
  signedPesos,
  type SavedQuote,
  type TradeInQuote,
} from '@/lib/tradein'

/**
 * El botón de mandar la tasación al mostrador.
 *
 * Es un `<button>` y no un enlace aunque termine abriendo WhatsApp: antes de
 * salir hay que guardar la tasación para que el mensaje lleve su código, y un
 * `<a>` con un `href` fijo no puede hacer eso. La etiqueta nombra el canal
 * porque abrir otra aplicación es lo bastante brusco como para avisarlo.
 */
const SendButton = ({ onSend, children }: { onSend: () => void; children: string }) => (
  <Button onClick={onSend} variant="ghost" block>
    <span className="inline-flex items-center gap-2">
      <WhatsappLogo size={18} weight="fill" aria-hidden />
      {children}
    </span>
  </Button>
)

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
  onSend,
}: {
  quote: TradeInQuote | null
  saved?: SavedQuote
  onSave: () => void
  /** Abre WhatsApp con la tasación entera escrita. La compone la página. */
  onSend: () => void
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

        {/*
          Un bloqueo no siempre es definitivo —una denuncia mal dada de baja, una
          financiación ya cancelada sin la constancia— y lo que hace falta para
          resolverlo es hablar con alguien. El mensaje sale con el equipo y con
          el motivo que lo frenó, así que la consulta empieza donde la dejó el
          cotizador y no en un "hola, tengo una duda".
        */}
        <div className="mt-2 flex flex-col gap-3">
          <SendButton onSend={onSend}>Consultarlo por WhatsApp</SendButton>
          <Button to="/contacto" variant="ghost" block>
            Otras formas de contacto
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
              {signedPesos(line.amount)}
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

      {/*
        Mandarla es la salida natural del cotizador: la tasación deja de vivir
        sólo en este navegador y pasa a estar en el teléfono del cliente y en el
        del mostrador, con el desglose y el total tal como se leen arriba.

        Va debajo de guardar y no en su lugar porque son cosas distintas —una
        deja el código a mano para el checkout, la otra abre una conversación—,
        pero si todavía no hay código la página lo crea antes de salir: un
        mensaje que se puede buscar por código vale bastante más que el mismo
        mensaje suelto.
      */}
      <div className="mt-3 flex flex-col gap-3">
        <SendButton onSend={onSend}>Mandarla por WhatsApp</SendButton>
        <Button to="/catalogo" variant="ghost" block>
          Ver el catálogo
        </Button>
      </div>
    </div>
  )
}
