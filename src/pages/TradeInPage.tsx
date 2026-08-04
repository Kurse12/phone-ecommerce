import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { CheckGroup } from '@/components/tradein/CheckGroup'
import { ChoiceGroup } from '@/components/tradein/ChoiceGroup'
import { ModelPicker } from '@/components/tradein/ModelPicker'
import { QuotePanel } from '@/components/tradein/QuotePanel'
import type { TradeInModel } from '@/data/tradeIn'
import { pesos } from '@/lib/catalog'
import { easeOut } from '@/lib/motion'
import { useLenis } from '@/lib/scroll'
import { whatsappLink } from '@/lib/whatsapp'
import {
  BATTERY_OPTIONS,
  BLOCKERS,
  CHASSIS_OPTIONS,
  EMPTY_ANSWERS,
  EXTRA_OPTIONS,
  FAULT_OPTIONS,
  SCREEN_OPTIONS,
  quoteMessage,
  quoteTradeIn,
  saveQuote,
  type BlockerId,
  type ExtraId,
  type FaultId,
  type SavedQuote,
  type TradeInAnswers,
} from '@/lib/tradein'

/** Añade o quita un valor de una lista de casillas. */
const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value]

/*
  El orden de las preguntas, y el bloqueo va segundo.

  Es lo primero que se sabe y lo único que puede cancelar la operación entera:
  preguntarlo al final obligaría a responder seis cosas sobre la batería y las
  cámaras a alguien a quien de todas formas vamos a decirle que no. Después del
  equipo porque el rótulo cambia con el sistema —iCloud en un iPhone, la cuenta
  de Google en un Android— y sin saber cuál es no se puede formular.
*/
const STEPS = [
  'modelo',
  'bloqueos',
  'capacidad',
  'pantalla',
  'chasis',
  'bateria',
  'fallas',
  'extras',
] as const

type StepId = (typeof STEPS)[number]

/**
 * El cotizador del plan canje, paso a paso.
 *
 * Nació como una sola pantalla con las ocho preguntas a la vista y el importe
 * en una columna pegajosa al lado. Sobre un monitor se defendía; en un teléfono
 * era una tirada de scroll de seis pantallas en la que nunca se veían a la vez
 * la pregunta y el número que movía, que era justamente lo que la disposición
 * pretendía conseguir.
 *
 * Un paso por pregunta lo arregla por el lado contrario: cada paso entra entero
 * en la pantalla de un celular, y el importe provisorio viaja en la cabecera de
 * la tarjeta, así que sigue estando delante cuando se contesta. Lo que se pierde
 * —ver de un golpe todo lo que se va a preguntar— se devuelve con el contador de
 * pasos y la barra de avance.
 *
 * El formulario no se envía a ninguna parte. No hay `<form>` con submit porque
 * no hay nada que enviar: el cálculo es local, guardar la tasación escribe un
 * código en este navegador y mandarla por WhatsApp abre una conversación con el
 * texto ya escrito, que la manda el cliente desde su aplicación o no la manda.
 */
export default function TradeInPage() {
  const reduceMotion = useReducedMotion()
  const lenis = useLenis()

  const [answers, setAnswers] = useState<TradeInAnswers>(EMPTY_ANSWERS)
  const [saved, setSaved] = useState<SavedQuote>()
  /** Índice dentro de `STEPS`; al pasarse del último, la tarjeta es el resultado. */
  const [step, setStep] = useState(0)

  const quote = useMemo(() => quoteTradeIn(answers), [answers])
  const card = useRef<HTMLDivElement>(null)
  /*
    El paso que ya se atendió.

    Guarda el valor en lugar de un booleano de "ya montó" porque en desarrollo
    React monta, desmonta y vuelve a montar cada componente para cazar efectos
    sucios: con una bandera, la segunda pasada la encontraba puesta y arrastraba
    el scroll nada más abrir la página, que es justo lo que la bandera existía
    para evitar. Comparando el paso, las dos pasadas ven el mismo número y
    ninguna hace nada.
  */
  const attended = useRef(step)

  // Pasado el último paso, la tarjeta deja de ser una pregunta y es el resultado.
  const stepId: StepId | 'resultado' = step < STEPS.length ? STEPS[step] : 'resultado'
  const blocked = answers.blockers.length > 0
  const done = stepId === 'resultado'

  /*
    Cada avance deja el paso entero a la vista.

    Los pasos que caben en la pantalla no se tocan: la tarjeta ya está centrada
    en el primer pantallazo, y arrastrarla hasta debajo de la barra pegajosa la
    descentraría en cada clic para ganar un espacio que no hacía falta. Por eso
    el destino es el principio de la página y no la tarjeta.

    Sólo cuando el paso no entra —la lista de cincuenta modelos en un teléfono
    bajo, o el resultado con el "cómo sigue" debajo— se sube su comienzo hasta
    el borde: 76px lo dejan justo bajo la barra, que mide 64. Menos que eso lo
    pega al canto; más, regala alto donde no sobra.

    Se pide por Lenis cuando está montado —si no, pelearía con el suavizado— y
    por el camino nativo cuando no lo está, que es lo que pasa con movimiento
    reducido.
  */
  useEffect(() => {
    if (attended.current === step) return
    attended.current = step
    const target = card.current
    if (!target) return
    const fits = target.getBoundingClientRect().height <= window.innerHeight - 76
    if (lenis) {
      /* Lenis guarda el alto desplazable y sólo lo recalcula al redimensionar la
         ventana. Aquí lo que cambia de alto es el documento —cada paso mide lo
         suyo—, así que sin refrescarlo el destino se calcula contra un límite
         viejo y un paso corto detrás de uno largo acaba fuera de sitio. */
      lenis.resize()
      if (fits) lenis.scrollTo(0)
      else lenis.scrollTo(target, { offset: -76 })
    } else if (fits) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
    else
      target.scrollIntoView({
        block: 'start',
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    /*
      Foco al contenedor del paso: quien navega con teclado o lector de pantalla
      tiene que aterrizar en la pregunta nueva y no seguir en un botón que ya no
      está donde estaba.

      Sin anillo, y por una vez con razón. La regla global de la hoja de estilos
      pinta el foco de acento, y aquí eso dibujaba un recuadro naranja alrededor
      de la tarjeta entera después de cada paso: exactamente la misma señal que
      usa el aviso de equipo bloqueado, puesta en un avance que salió bien. El
      anillo sirve para saber qué control vas a accionar, y esta caja no es un
      control: sólo recoge el foco para soltarlo en la primera opción al tabular.
    */
    target.focus({ preventScroll: true })
  }, [step, lenis, reduceMotion])

  /*
    Cualquier cambio invalida la tasación guardada. Un código que sigue en
    pantalla mientras el importe de al lado ya es otro es peor que no tener
    código: es un número viejo con aspecto de vigente.
  */
  const update = (patch: Partial<TradeInAnswers>) => {
    setAnswers((current) => ({ ...current, ...patch }))
    setSaved(undefined)
  }

  const pickModel = (model: TradeInModel) =>
    // La capacidad se vacía en lugar de caer en la de entrada: las escaleras
    // cambian entre modelos, y una respuesta puesta por el programa es
    // exactamente lo que este formulario evita.
    update({ modelId: model.id, storageId: '' })

  /** Devuelve el registro además de guardarlo: el envío por WhatsApp lo necesita
   *  en el mismo clic, y esperar al siguiente render para leerlo del estado
   *  dejaría el mensaje sin código justo la primera vez. */
  const storeQuote = () => {
    if (quote?.status !== 'ok') return
    const storage =
      quote.model.storages.find((item) => item.id === answers.storageId) ?? quote.model.storages[0]
    const record = saveQuote({
      modelName: quote.model.name,
      storageLabel: storage.label,
      total: quote.total,
    })
    setSaved(record)
    return record
  }

  /*
    La tasación, por WhatsApp.

    El mensaje se compone entero aquí y no se manda a ninguna parte: `wa.me` abre
    la conversación con el texto ya escrito y quien decide enviarlo es el cliente
    desde su propia aplicación. Esta página no conoce su número ni se lo pide,
    que es la misma promesa que hace el botón de guardar.

    Se abre en una pestaña nueva porque en el escritorio `wa.me` resuelve a
    WhatsApp Web: llevándose la pestaña actual, volver al cotizador sería el
    botón de atrás y la tasación se habría perdido. El `noopener` es el de
    siempre —la página de destino no tiene por qué poder tocar esta—, y va en
    `window.open` en lugar de en un `<a>` porque antes de salir hay que guardar.
  */
  const sendQuote = () => {
    if (!quote) return
    const record = quote.status === 'ok' ? (saved ?? storeQuote()) : undefined
    window.open(whatsappLink(quoteMessage(quote, answers, record)), '_blank', 'noopener,noreferrer')
  }

  const model = quote?.model

  /*
    Si el paso está contestado. Los grupos de casillas cuentan siempre como
    contestados: "ninguna" es una respuesta válida y esperar a que alguien marque
    una falla que no tiene dejaría el asistente sin salida.
  */
  const answered: Record<StepId, boolean> = {
    modelo: Boolean(answers.modelId),
    bloqueos: true,
    capacidad: Boolean(answers.storageId),
    pantalla: Boolean(answers.screen),
    chasis: Boolean(answers.chassis),
    bateria: Boolean(answers.battery),
    fallas: true,
    extras: true,
  }

  const canAdvance = !done && answered[stepId as StepId] && !blocked

  /*
    Qué dice el botón de avanzar.

    En los pasos de casillas, no marcar nada es la respuesta más común y era la
    única que no se podía dar explícitamente: había que leer una línea de ayuda
    que decía "si no, seguí de largo" y fiarse. Poniéndolo en el botón, saltar
    deja de ser una omisión y pasa a ser una afirmación —"no falla nada"— que
    además se lee en un cuarto del alto que ocupaba la aclaración.
  */
  const nextLabel = () => {
    if (step === STEPS.length - 1) return 'Ver la tasación'
    if (stepId === 'bloqueos') return 'Está libre y es mío'
    if (stepId === 'fallas' && answers.faults.length === 0) return 'No falla nada'
    return 'Siguiente'
  }

  return (
    /*
      La tarjeta va centrada en el hueco que deja la cabecera pegajosa, y sola.

      Encima llevaba las migas y un titular que entre rótulo, texto y márgenes
      se comía ciento noventa píxeles: en un teléfono de 640 de alto es casi un
      tercio de la pantalla gastada en repetir el nombre de una página en la que
      ya estás, y era lo que obligaba a hacer scroll para ver el paso entero.
      Sin nada delante, el primer paso entra completo y el resto quedan
      centrados en lugar de colgando del borde de arriba.

      `min-h` y no `h`: cuando el paso crece —o al final, con la tasación y el
      "cómo sigue" debajo— la caja tiene que poder pasarse de la pantalla en vez
      de recortar. El `justify-center` sólo reparte el sobrante cuando lo hay.

      El `h1` no desaparece, se vuelve invisible: la página necesita su
      encabezado de primer nivel aunque el diseño no lo enseñe.
    */
    <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-3xl flex-col justify-center px-5 py-6 md:px-8 md:py-16">
      <h1 className="sr-only">Cotizá tu celular en dos minutos</h1>

      <div
        ref={card}
        tabIndex={-1}
        data-paso={stepId}
        className={[
          'rounded-[var(--radius-shell)] border bg-surface p-4 md:p-7',
          'focus:outline-none focus-visible:outline-none',
          'transition-colors duration-300 ease-[var(--ease-out)]',
          // El borde de alarma lo pone la tarjeta, no el panel de dentro: así el
          // aviso enmarca el paso entero en vez de abrir una caja dentro de otra.
          blocked ? 'border-accent/40' : 'border-hairline',
        ].join(' ')}
      >
        {/* --------------------------------------------------- cabecera del paso */}
        {!done && (
          <>
            <div className="flex items-baseline justify-between gap-4">
              {/*
                El contador, y con él el equipo que se está tasando.

                Va aquí y no en una línea propia porque el renglón ya existe y
                le sobra sitio a la izquierda: el nombre del modelo entra sin
                costar un píxel de alto, que es lo único que esta página no
                tiene de sobra. Cuatro de los ocho pasos —pantalla, chasis,
                fallas y extras— no nombran el equipo en su pregunta, y sin esto
                se contestan a ciegas después de haberlo elegido seis pantallas
                antes.

                En minúscula y sin la separación entre letras del contador: es
                un nombre propio, no un rótulo, y "IPHONE 1 3   P R O" se lee
                peor que como se escribe.
              */}
              <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase">
                Paso {step + 1} de {STEPS.length}
                {model && (
                  <span className="ml-2 tracking-normal text-ink-soft normal-case">
                    {model.name}
                  </span>
                )}
              </p>

              {/*
                El importe provisorio, que es lo que esta tarjeta le debe a la
                versión de una sola pantalla: la pregunta y el número que la
                mueve, juntos. Dice "provisorio" porque lo es —queda al menos una
                pregunta sin responder— y callarlo sería prometer una cifra que
                todavía puede bajar.
              */}
              {quote?.status === 'ok' && step > 0 && (
                <p className="tnum text-right text-sm">
                  <span className="text-ink-muted">Provisorio </span>
                  {pesos.format(quote.total)}
                </p>
              )}
            </div>

            <div className="mt-3 h-px w-full bg-hairline" aria-hidden>
              <div
                className="h-px bg-accent transition-[width] duration-500 ease-[var(--ease-out)]"
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              />
            </div>
          </>
        )}

        {/* ------------------------------------------------------------- el paso */}
        {/*
          Entrada sin salida, y sin `AnimatePresence`.

          Con `mode="wait"` el paso viejo tardaba en irse un cuarto de segundo, y
          durante ese rato la tarjeta conservaba su alto anterior: el efecto que
          lleva la tarjeta a la vista calculaba entonces sobre una maqueta que
          estaba a punto de cambiar, y el paso siguiente aterrizaba a media
          altura o directamente por encima del borde. Con la `key` a secas React
          cambia el contenido en el mismo fotograma, la altura ya es la
          definitiva cuando se mide, y lo único que se pierde es una animación de
          salida que nadie llega a ver porque el scroll se la lleva.
        */}
        <motion.div
          key={stepId}
          initial={reduceMotion ? false : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, ease: easeOut }}
          className={done ? '' : 'mt-5 md:mt-7'}
        >
          {stepId === 'modelo' && (
            <>
              <p className="text-lg leading-snug font-medium">¿Qué equipo querés canjear?</p>
              <p className="mt-2 text-sm text-ink-muted">
                Buscalo por nombre o elegilo de la lista. El importe de la derecha es el tope de
                cada modelo.
              </p>
              <div className="mt-5">
                <ModelPicker value={answers.modelId} onChange={pickModel} />
              </div>
            </>
          )}

          {stepId === 'bloqueos' && model && (
            <>
              <CheckGroup
                tone="alerta"
                legend="¿El equipo está libre y a tu nombre?"
                help="Marcá lo que corresponda."
                values={answers.blockers}
                options={BLOCKERS.map((blocker) => ({
                  id: blocker.id,
                  label: blocker.label(model.os),
                }))}
                onToggle={(id: BlockerId) => update({ blockers: toggle(answers.blockers, id) })}
              />

              {/* El rechazo aparece aquí mismo y el asistente se acaba: hacer
                    responder seis preguntas más para negar al final la operación
                    es tiempo de otro gastado a sabiendas. */}
              {blocked && (
                <div className="mt-6">
                  <QuotePanel quote={quote} saved={saved} onSave={storeQuote} onSend={sendQuote} />
                </div>
              )}
            </>
          )}

          {stepId === 'capacidad' && model && (
            <ChoiceGroup
              name="capacidad"
              legend={`¿De cuánto es tu ${model.name}?`}
              help="La que figura en Ajustes → General → Información, no la que quedó libre."
              layout="tira"
              value={answers.storageId || null}
              options={model.storages.map((storage) => ({
                id: storage.id,
                label: storage.label,
              }))}
              onChange={(storageId) => update({ storageId })}
            />
          )}

          {stepId === 'pantalla' && (
            <ChoiceGroup
              name="pantalla"
              legend="¿Cómo está la pantalla?"
              help="Mirala apagada y con luz de frente: es como la vamos a revisar nosotros."
              value={answers.screen}
              options={SCREEN_OPTIONS}
              onChange={(screen) => update({ screen })}
            />
          )}

          {stepId === 'chasis' && (
            <ChoiceGroup
              name="chasis"
              legend="¿Y el chasis y la tapa?"
              value={answers.chassis}
              options={CHASSIS_OPTIONS}
              onChange={(chassis) => update({ chassis })}
            />
          )}

          {stepId === 'bateria' && model && (
            <ChoiceGroup
              name="bateria"
              legend="¿Cuánta salud le queda a la batería?"
              help={
                model.os === 'ios'
                  ? 'Ajustes → Batería → Salud de la batería y carga.'
                  : 'Ajustes → Batería, o la app de diagnóstico de tu marca.'
              }
              value={answers.battery}
              options={BATTERY_OPTIONS}
              onChange={(battery) => update({ battery })}
            />
          )}

          {stepId === 'fallas' && (
            <CheckGroup
              legend="¿Algo no funciona?"
              // Lo que decía de más —que igual lo revisamos al recibirlo— está
              // al pie del resultado, que es donde se lee sin costar alto aquí.
              help="Marcá sólo lo que falla hoy."
              values={answers.faults}
              options={FAULT_OPTIONS.map(({ id, label, detail }) => ({
                id,
                label,
                detail,
              }))}
              onToggle={(id: FaultId) => update({ faults: toggle(answers.faults, id) })}
            />
          )}

          {stepId === 'extras' && (
            <CheckGroup
              legend="¿Qué conservás de la compra?"
              help="Esto suma, no resta: sin nada de esto la tasación es la misma."
              values={answers.extras}
              options={EXTRA_OPTIONS.map(({ id, label, detail }) => ({
                id,
                label,
                detail,
              }))}
              onToggle={(id: ExtraId) => update({ extras: toggle(answers.extras, id) })}
            />
          )}

          {done && <QuotePanel quote={quote} saved={saved} onSave={storeQuote} onSend={sendQuote} />}
        </motion.div>

        {/* --------------------------------------------------------- navegación */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 md:mt-8">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((current) => current - 1)}
              className="inline-flex items-center gap-2 py-2 text-sm text-ink-soft transition-colors duration-200 hover:text-ink"
            >
              <ArrowLeft size={15} aria-hidden />
              {done ? 'Cambiar respuestas' : 'Atrás'}
            </button>
          ) : (
            <span />
          )}

          {/*
            "Siguiente" sólo cuando hay respuesta. Deshabilitado y visible sería
            un botón que no dice qué le falta; ausente, el único elemento
            accionable de la tarjeta es la propia pregunta.
          */}
          {canAdvance && (
            <Button onClick={() => setStep((current) => current + 1)} withArrow>
              {nextLabel()}
            </Button>
          )}
        </div>
      </div>

      {/* Sólo al final: durante el recorrido esto es una segunda página debajo
          de la tarjeta que empuja el paso fuera de la pantalla. */}
      {done && quote?.status === 'ok' && (
        <section className="mt-16 border-t border-hairline pt-10">
          <h2 className="display-md">Cómo sigue</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {[
              {
                title: 'Traés el equipo',
                detail:
                  'A la sucursal de Corrientes 1424 o con la etiqueta de envío que te mandamos, paga por nosotros.',
              },
              {
                title: 'Lo revisamos delante tuyo',
                detail:
                  'Quince minutos: IMEI, pantalla, batería y las cámaras. Si todo coincide con lo que declaraste, el importe no se mueve.',
              },
              {
                title: 'Se descuenta del total',
                detail:
                  'Del precio del equipo nuevo, antes de pagar. Si preferís efectivo o transferencia, también.',
              },
            ].map((item, index) => (
              <li key={item.title}>
                <p className="tnum text-sm text-accent">0{index + 1}</p>
                <p className="mt-3 font-medium">{item.title}</p>
                <p className="mt-2 text-sm text-ink-muted">{item.detail}</p>
              </li>
            ))}
          </ol>

          <p className="mt-12 text-sm text-ink-muted">
            La tasación es orientativa y vale lo que valga la revisión presencial: si el equipo
            llega con algo que no estaba declarado, te decimos el importe nuevo y decidís ahí mismo
            si seguís o te lo llevás de vuelta. Nunca nos quedamos con un teléfono sin que hayas
            aceptado el precio.
          </p>
        </section>
      )}
    </div>
  )
}
