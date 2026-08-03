import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Button } from '@/components/ui/Button'
import { LINEUP_FINISH, LINEUP_POSE, useStage, useStageScene } from '@/three/stage'
import { PHONES, STAGE_MODELS } from '@/lib/shop'
import { pesos } from '@/lib/catalog'
import { easeOut } from '@/lib/motion'
import { useLenis } from '@/lib/scroll'

gsap.registerPlugin(ScrollTrigger)

/** Alturas de viewport de scroll dedicadas a cada modelo mientras la sección está fijada. */
const SCROLL_PER_MODEL = 0.55

/*
  El titular cuenta los modelos, y el número va escrito con letra porque es
  prosa. Derivarlo en vez de teclearlo no es purismo: el titular decía "ocho"
  desde que la sección se escribió contra ocho entradas que compartían un único
  GLB, y siguió diciendo "ocho" cuando dejaron de ser ocho.
*/
const CARDINALES = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']
const enLetra = (n: number) => CARDINALES[n] ?? String(n)
const capitalizar = (texto: string) => texto[0].toUpperCase() + texto.slice(1)

/*
  El enlace del pie va al catálogo filtrado por iOS, así que tiene que contar los
  iPhone del catálogo y no los del escenario. Son cosas distintas desde que la
  sección sólo admite modelos con GLB propio: el catálogo vende diez iPhone y
  aquí giran seis.
*/
const APPLE_EN_CATALOGO = PHONES.filter((phone) => phone.brand === 'apple').length

/**
 * La gama Apple, recorrida con el modelo 3D.
 *
 * El anclado es el único secuestro de scroll de la tienda y se lo gana: aquí el
 * scroll no decora, mueve una máquina de estados. Cada tramo cambia el modelo
 * activo, lo que repinta el mismo teléfono con su acabado, lo redimensiona a su
 * marco y apunta el enlace de la ficha al modelo correcto. La lista y el objeto
 * tridimensional son el mismo control.
 *
 * La lista es `STAGE_MODELS`, que son exactamente los productos con un GLB
 * propio. Antes eran ocho iPhone contra un único archivo, y la sección
 * presentaba el mismo teléfono ocho veces cambiándole el color y el nombre;
 * ahora cada tramo trae el modelo del teléfono que nombra. Un producto sin GLB
 * propio se queda fuera en lugar de que lo suplante otro, por la misma razón por
 * la que un Galaxy no entra aquí: sería enseñar un iPhone con nombre de Samsung.
 *
 * El carril sigue siendo clicable en todo momento, así que el secuestro nunca
 * es un viaje del que no se pueda bajar.
 */
export function AppleLineup() {
  const reduceMotion = useReducedMotion()
  const { setModel, setSelection } = useStage()
  const lenis = useLenis()
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)
  const rail = useRef<HTMLOListElement>(null)
  const [index, setIndex] = useState(0)

  /*
    El mismo ángulo que el resto de la página. Aquí importa más que en ninguna
    otra sección: es la única en la que el teléfono es un producto distinto en
    cada tramo, y sólo con los seis presentados igual la comparación es entre
    teléfonos. El giro de entrada lo pone el rig al cambiar de modelo, así que
    cada uno de los seis llega girando y se posa aquí.

    La pose está en `stage.tsx` porque la transición que trae hasta aquí termina
    en ella; ver `LINEUP_POSE`.
  */
  const { ref, isActive } = useStageScene<HTMLElement>(LINEUP_POSE)

  /*
    El puente entre el scroll suavizado y el anclado.

    Los dos gobiernan lo mismo desde sitios distintos: Lenis escribe la posición
    del documento en su propio fotograma, y ScrollTrigger decide dónde va el
    panel fijado leyéndola. Por defecto ScrollTrigger se entera por el evento
    `scroll` del navegador, que llega *después* del fotograma en el que Lenis ya
    movió la página: el fondo se desplaza y el panel anclado le persigue una
    imagen más tarde, que a esta escala se ve como un temblor del bloque entero
    cada vez que se rueda.

    Colgado del evento de Lenis, la lectura ocurre dentro del mismo fotograma en
    el que se escribió la posición, y las dos cosas van juntas otra vez.

    `ScrollTrigger.update` no se pasa por referencia a propósito: Lenis llama a
    sus oyentes con la instancia como argumento, y el primer parámetro de
    `update` es el `reset` que le hace recalcular todos los disparadores. Sería
    una invalidación completa por fotograma de scroll.

    `lagSmoothing(0)` apaga la corrección de GSAP para fotogramas largos. Existe
    para que una animación por tiempo no se coma medio recorrido tras un tirón,
    pero aquí no hay nada animándose por tiempo: la posición viene del scroll, y
    dejar que GSAP la reinterprete es meterle un salto a la única cosa que el
    usuario está moviendo con la mano.
  */
  useEffect(() => {
    if (!lenis) return

    const update = () => ScrollTrigger.update()
    lenis.on('scroll', update)
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenis.off('scroll', update)
      gsap.ticker.lagSmoothing(500, 33)
    }
  }, [lenis])

  useEffect(() => {
    // Con movimiento reducido no se ancla nada, así que no hay disparador que
    // crear ni secuestro de scroll del que escapar.
    if (reduceMotion || !wrapper.current) return

    const context = gsap.context(() => {
      trigger.current = ScrollTrigger.create({
        trigger: wrapper.current,
        start: 'top top',
        end: `+=${STAGE_MODELS.length * SCROLL_PER_MODEL * 100}%`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const next = Math.min(
            STAGE_MODELS.length - 1,
            Math.floor(self.progress * STAGE_MODELS.length),
          )
          setIndex((current) => (current === next ? current : next))
        },
      })
    }, wrapper)

    return () => {
      context.revert()
      trigger.current = null
    }
  }, [reduceMotion])

  /*
    Fuera de `onUpdate`, para que el escenario se escriba desde un render ya
    confirmado y nunca desde dentro de un tick de GSAP.

    Condicionado a `isActive` porque salir de esta sección implica recorrer
    todos los tramos que queden de camino. Sin la condición, pulsar "Ver ficha"
    en el iPhone Air haría pasar por el 17, el 16 y el 16e, y el escenario se
    quedaría con el último de la secuencia.
  */
  useEffect(() => {
    if (!isActive) return
    const entry = STAGE_MODELS[index]
    setModel(entry, LINEUP_FINISH.get(entry.id))
  }, [index, isActive, setModel])

  /*
    Mantiene el modelo activo centrado en el carril tumbado.

    Sólo hace algo cuando el carril desplaza de verdad, o sea en vertical: en
    apaisado la lista es una columna y no hay eje horizontal que mover. Se mide
    contra los rectángulos y no contra `offsetLeft` porque el elemento que sirve
    de origen a ese cálculo cambia con la maqueta, y un carril que se centra
    solo en un breakpoint es peor que uno que no se centra nunca.

    El desplazamiento es del propio carril y no de la página, así que no compite
    con el anclado de GSAP que está gobernando el scroll en ese momento.
  */
  useEffect(() => {
    const list = rail.current
    const item = list?.children[index] as HTMLElement | undefined
    if (!list || !item || list.scrollWidth <= list.clientWidth) return

    const listBox = list.getBoundingClientRect()
    const itemBox = item.getBoundingClientRect()
    const offset = itemBox.left - listBox.left - (listBox.width - itemBox.width) / 2

    list.scrollTo({ left: list.scrollLeft + offset, behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [index, reduceMotion])

  const jumpTo = (target: number) => {
    const instance = trigger.current
    if (!instance) return
    // Aterriza en mitad del tramo, no en su frontera, o el redondeo del scrub
    // te deja en el modelo vecino.
    const span = instance.end - instance.start
    const top = instance.start + (span * (target + 0.5)) / STAGE_MODELS.length

    /*
      Por Lenis, no por `window.scrollTo`. Dos razones, y las dos importan.

      El desplazamiento suave: antes lo daba `scroll-behavior: smooth` en la
      hoja de estilos, y Lenis lo apaga. Sin duración explícita aquí, pulsar un
      nombre del carril teletransportaba a mitad de la gama sin enseñar el
      camino, y el recorrido *es* la sección.

      Y la contabilidad: mover el documento por debajo de Lenis le deja creyendo
      que la página sigue donde estaba, así que la siguiente muesca de rueda
      devolvía el scroll al modelo del que se acababa de salir.

      Ocho décimas es un poco más que el suavizado de la rueda, que es lo que
      hace leer el salto como un recorrido y no como un corte: da tiempo a ver
      pasar los modelos intermedios y el teléfono llega girando a la pose, que es
      exactamente lo que hace cuando se llega rodando.
    */
    if (lenis) lenis.scrollTo(top, { duration: 0.8 })
    else window.scrollTo({ top })
  }

  const active = STAGE_MODELS[index]

  if (reduceMotion) {
    return (
      <section ref={ref} id="gama" className="relative px-5 py-24 md:px-8">
        <div className="stage-scrim md:hidden" aria-hidden />

        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">
            La gama en 3D
          </p>
          <h2 className="display-lg mt-4 max-w-[16ch]">{capitalizar(enLetra(STAGE_MODELS.length))} maneras de llevar un iPhone.</h2>
          <ul className="mt-14 space-y-14">
            {STAGE_MODELS.map((entry) => (
              <li key={entry.id}>
                <h3 className="display-md">{entry.name}</h3>
                <p className="mt-1 text-ink-soft">{entry.tagline}</p>
                <p className="body-lg mt-4 text-ink-soft">{entry.description}</p>
                <p className="tnum mt-4 text-ink">Desde {pesos.format(entry.basePrice)}</p>
                <div className="mt-5">
                  <Button to={`/telefono/${entry.id}`} variant="ghost">
                    Ver ficha
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    )
  }

  return (
    <section ref={ref} id="gama" className="relative px-5 md:px-8">
      {/*
        Anclado, la sección es una pantalla partida: el teléfono ocupa la mitad
        de arriba y la ficha del modelo la de abajo. En apaisado la partición es
        vertical —texto a la izquierda, teléfono a la derecha— y es la de
        siempre.

        Antes las dos mitades eran la misma: en vertical la lista, el resumen y
        la ficha técnica caían encima del chasis, y con el teléfono en plata no
        se leía ni la mitad. El velo que lo tapaba lo tapaba entero, así que la
        alternativa era texto ilegible o un escenario 3D convertido en silueta.
        Repartir el alto resuelve las dos cosas sin apagar nada.
      */}
      <div
        ref={wrapper}
        className="mx-auto flex min-h-[100dvh] max-w-7xl items-end pt-6 pb-10 lg:items-center lg:py-24"
      >
        <div className="grid w-full grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            {/*
              El fondo del panel, sólo en vertical. A sangre —de ahí los
              márgenes negativos— para que el teléfono no asome por los lados, y
              con un degradado por encima del borde, que si no la tapa corta el
              chasis con una línea recta.
            */}
            <div
              className="absolute inset-x-[-1.25rem] top-0 bottom-[-2.5rem] bg-canvas lg:hidden"
              aria-hidden
            />
            <div
              className="absolute inset-x-[-1.25rem] bottom-full h-24 bg-gradient-to-t from-canvas to-transparent lg:hidden"
              aria-hidden
            />

            <div className="relative">
              <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">La gama en 3D</p>
              <h2 className="mt-2 text-lg font-medium tracking-tight text-ink-soft lg:display-md lg:mt-4">
                {capitalizar(enLetra(STAGE_MODELS.length))} maneras de llevar un iPhone.
              </h2>

              {/*
                El carril es la espina de la sección: una lista real de
                productos reales, legible de una vez, con el actual encendido.
                Todo lo demás es detalle colgando de la fila activa.

                En vertical se tumba. Seis nombres apilados se comen media
                pantalla de las dos que hay, y la lista es justo lo que no se
                puede recortar: es el índice de la sección y su única salida
                manual. Tumbada cuesta una línea, sigue siendo la misma lista de
                botones y el scroll la centra sola.
              */}
              <ol
                className="mt-5 -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:mt-8 lg:-ml-1 lg:block lg:overflow-visible lg:px-0"
                aria-label="Modelos disponibles"
                ref={rail}
              >
                {STAGE_MODELS.map((entry, position) => {
                  const current = position === index
                  return (
                    <li key={entry.id} className="shrink-0 snap-center lg:shrink">
                      <button
                        type="button"
                        onClick={() => jumpTo(position)}
                        aria-current={current ? 'true' : undefined}
                        className="group flex w-full items-center gap-4 py-1 text-left"
                      >
                        {/*
                          El marcador lleva el estado como posición y longitud,
                          no sólo como color, así que sobrevive a un render en
                          escala de grises y a un lector daltónico. Tumbado pasa
                          de guion delante del nombre a subrayado debajo, que es
                          la misma información en el eje que toca.
                        */}
                        <span className="relative hidden h-px w-8 shrink-0 overflow-hidden bg-hairline-strong lg:block">
                          <motion.span
                            className="absolute inset-0 block bg-accent"
                            initial={false}
                            animate={{ scaleX: current ? 1 : 0 }}
                            style={{ transformOrigin: 'left' }}
                            transition={{ duration: 0.35, ease: easeOut }}
                          />
                        </span>

                        <motion.span
                          className="relative block pb-2 text-base font-medium tracking-tight whitespace-nowrap transition-transform duration-300 ease-[var(--ease-out)] group-aria-[current=true]:lg:translate-x-1.5 lg:pb-0 lg:text-[clamp(1.15rem,2vw,1.7rem)]"
                          initial={false}
                          animate={{ opacity: current ? 1 : 0.32 }}
                          transition={{ duration: 0.35, ease: easeOut }}
                        >
                          {entry.name}
                          <motion.span
                            className="absolute inset-x-0 bottom-0 block h-px bg-accent lg:hidden"
                            initial={false}
                            animate={{ scaleX: current ? 1 : 0 }}
                            style={{ transformOrigin: 'left' }}
                            transition={{ duration: 0.35, ease: easeOut }}
                            aria-hidden
                          />
                        </motion.span>
                      </button>
                    </li>
                  )
                })}
              </ol>

              {/* Altura reservada, para que el carril de arriba no se mueva entre tramos. */}
              <div className="relative mt-6 min-h-44 lg:mt-8 lg:min-h-52">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.32, ease: easeOut }}
                  >
                    <p className="body-lg max-w-[52ch] text-ink-soft">{active.summary}</p>

                    <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4 lg:mt-6">
                      <p className="tnum text-ink">Desde {pesos.format(active.basePrice)}</p>
                      {/*
                        Fija el modelo antes de que empiece el scroll, así que
                        pasar por los tramos restantes de camino a la ficha no
                        puede cambiar el celular que se abre.
                      */}
                      <Button
                        to={`/telefono/${active.id}`}
                        variant="ghost"
                        className="text-sm"
                        onClick={() => setSelection(active)}
                      >
                        Ver ficha
                      </Button>
                    </div>

                    <p className="mt-4 text-sm text-ink-muted lg:mt-5">
                      {active.specs.screen} · {active.specs.chip}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <Link
                to="/catalogo?so=ios"
                className="mt-6 inline-block text-xs font-medium tracking-[0.12em] text-ink-muted uppercase transition-colors hover:text-ink lg:mt-8"
              >
                Ver los {APPLE_EN_CATALOGO} iPhone del catálogo
              </Link>
            </div>
          </div>

          {/*
            La mitad derecha se queda vacía a propósito: es donde está el
            teléfono compartido. No se renderiza nada ahí, la reserva la hace la
            pose de `useStageScene`.
          */}
          <div className="hidden lg:col-span-6 lg:block" aria-hidden />
        </div>
      </div>
    </section>
  )
}
