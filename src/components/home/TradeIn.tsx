import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'
import { pesos, monthlyOf, pesosConCentavos } from '@/lib/catalog'

/** El precio que se usa de ejemplo en la cuota. Un insignia medio del catálogo. */
const EXAMPLE_PRICE = 1_978_500

/** Tasación de referencia del plan canje. */
const TRADE_IN_VALUE = 480_000

/**
 * La banda de financiación y plan renove.
 *
 * Va a sangre y sobre superficie sólida, no sobre el escenario 3D: es la única
 * sección de la portada que habla de dinero y no de producto, y romper el ritmo
 * visual es justamente lo que la separa de las rejillas que tiene encima y
 * debajo.
 */
export function TradeIn() {
  return (
    <section className="relative overflow-hidden border-y border-hairline bg-surface">
      <div
        className="absolute inset-0 bg-[radial-gradient(70%_120%_at_18%_50%,rgb(232_93_47/0.13),transparent_65%)]"
        aria-hidden
      />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-24 md:px-8 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-6">
          <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">
            Plan canje y cuotas
          </p>
          <h2 className="display-lg mt-4 max-w-[16ch]">
            El celular que ya tenés vale más de lo que creés.
          </h2>
          <p className="body-lg mt-6 text-ink-soft">
            Lo tasamos en el momento, con el precio a la vista y sin condiciones escondidas en la letra
            chica. El importe se descuenta del total antes de pagar, no después en forma de crédito.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            {/* La llamada principal lleva al cotizador y no a la guía: la
                sección promete un importe, y el único sitio donde ese importe
                aparece de verdad es el formulario de tasación. */}
            <Button to="/plan-canje" withArrow>
              Cotizar mi celular
            </Button>
            <Button to="/catalogo" variant="ghost">
              Ver el catálogo
            </Button>
          </div>
        </Reveal>

        <Reveal index={1} className="lg:col-span-5 lg:col-start-8">
          <dl className="divide-y divide-hairline">
            <div className="pb-6">
              <dt className="text-sm text-ink-soft">24 cuotas</dt>
              <dd className="tnum display-md mt-2">
                {pesosConCentavos.format(monthlyOf(EXAMPLE_PRICE))}
                <span className="ml-2 text-base font-normal text-ink-muted">por mes</span>
              </dd>
              {/* El ejemplo lleva el modelo y el precio delante: una cuota sin
                  el importe del que sale es publicidad, no información. */}
              <dd className="mt-2 text-sm text-ink-muted">
                Ejemplo sobre un iPhone 17 Pro de {pesos.format(EXAMPLE_PRICE)}, sin interés y sin
                anticipo.
              </dd>
            </div>
            <div className="py-6">
              <dt className="text-sm text-ink-soft">Tasación promedio de un iPhone 15</dt>
              <dd className="tnum display-md mt-2">{pesos.format(TRADE_IN_VALUE)}</dd>
              <dd className="mt-2 text-sm text-ink-muted">
                Con pantalla sin roturas y batería por encima del 85 %.
              </dd>
            </div>
            <div className="pt-6">
              <dt className="text-sm text-ink-soft">Plazo para devolver</dt>
              <dd className="tnum display-md mt-2">30 días</dd>
              <dd className="mt-2 text-sm text-ink-muted">
                Etiqueta de devolución paga y reintegro en 72 horas.
              </dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </section>
  )
}
