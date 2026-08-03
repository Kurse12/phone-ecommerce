import { Reveal } from './ui/Reveal'

/*
  Deliberately prose, not figures. The store sells hardware whose numbers are
  already public and identical everywhere; what differs between one shop and the
  next is what happens after the box arrives.
*/
const COMMITMENTS = [
  {
    title: 'Entrega',
    body: 'Sale del depósito el mismo día si comprás antes de las seis de la tarde. Gratis a partir de $450.000 y con franja horaria a elegir.',
  },
  {
    title: 'Garantía',
    body: 'Tres años con repuestos y mano de obra incluidos. Las reparaciones se hacen en nuestro taller, no se mandan afuera.',
  },
  {
    title: 'Plan canje',
    body: 'Traés el celular que usás ahora, lo tasamos delante tuyo y descontamos el importe del precio final.',
  },
]

/**
 * El cierre de la portada.
 *
 * Ya no dirige el escenario 3D: desde que el resto de la tienda es opaca, el
 * teléfono sólo aparece en el hero y en la gama anclada, y registrar aquí una
 * pose sería reservar sitio a un objeto que nadie va a ver.
 */
export function Service() {
  return (
    <section id="servicio" className="page-surface relative px-5 py-24 md:px-8 md:py-32">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <h2 className="display-lg max-w-[14ch]">El celular es igual en todas partes.</h2>
        </Reveal>

        {/*
          A short list with separators only *between* rows, never wrapping each
          one. Three commitments do not need three boxes.
        */}
        <div className="lg:col-span-6 lg:col-start-7">
          <dl className="divide-y divide-hairline">
            {COMMITMENTS.map((item, index) => (
              <Reveal key={item.title} index={index} className="py-7 first:pt-0 last:pb-0">
                <dt className="display-md">{item.title}</dt>
                <dd className="body-lg mt-3 text-ink-soft">{item.body}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
