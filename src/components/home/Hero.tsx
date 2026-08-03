import { useEffect, useRef } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { ArrowsLeftRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { FinishPicker } from '@/components/FinishPicker'
import { PRESENT_YAW, useStage, useStageScene } from '@/three/stage'
import { easeOut } from '@/lib/motion'
import { PHONES, STAGE_MODELS } from '@/lib/shop'
import { BRANDS } from '@/lib/catalog'

/**
 * Cuánto gira el teléfono del hero mientras el hero se va: tres cuartos de
 * vuelta.
 *
 * Es lo que hace falta para que el gesto que propone el titular —"giralo"— ya
 * esté ocurriendo antes de que nadie lo pruebe: se abre de espaldas, y al
 * primer scroll el teléfono empieza a abrirse hacia el canto y la pantalla. Una
 * vuelta entera acabaría donde empezó y el recorrido no contaría nada; con tres
 * cuartos, cada altura de la portada es un ángulo distinto.
 */
const HERO_TURN = Math.PI * 1.5

/**
 * La portada. El teléfono no está *dentro* del hero: está detrás de la página
 * entera, y el hero es simplemente la primera sección que le dice dónde
 * colocarse —tres cuartos de espalda, a la derecha del texto y encuadrado lo
 * bastante grande como para sangrar—.
 */
export function Hero() {
  const reduceMotion = useReducedMotion()
  const { model, drag, setModel } = useStage()

  /*
    El giro que lleva acumulado del scroll. En un ref y no en estado: lo escribe
    el scroll y lo lee el bucle de dibujo, así que un render por fotograma sería
    trabajo para nadie. El literal de abajo lo lee igualmente para que un render
    ajeno —elegir un acabado a media portada— reconstruya la pose con el ángulo
    donde está y no con el de partida.
  */
  const spin = useRef(0)

  const { ref, isActive, pose } = useStageScene<HTMLElement>({
    // Cuarenta y cinco grados de espalda, como toda la página. El acabado vive
    // en el chasis y en los marcos, así que abrir por la pantalla escondería lo
    // único que cambia el selector que hay justo debajo. A partir de ahí manda
    // el scroll.
    yaw: PRESENT_YAW + spin.current,
    pitch: 0,
    x: 0.34,
    y: 0,
    // Dimensionado para caber dentro del viewport en lugar de sangrar. Recortado
    // por arriba y por abajo el teléfono deja de leerse como objeto y pasa a
    // leerse como textura.
    zoom: 0.96,
    /*
      En vertical el teléfono se va debajo del texto y de los dos botones, que
      es donde queda pantalla limpia. Es la misma dirección que el apaño
      automático del rig —esta es la sección contra la que se midió—, pero un
      poco más abajo y más chico: con el texto ya recortado a una frase, la
      llamada a la acción termina más arriba y el chasis puede bajar a ocupar
      todo lo que queda hasta el selector de acabados.
    */
    portrait: { y: -0.5, zoom: 0.56 },
  })

  /*
    El hero reclama su modelo al recuperar el escenario.

    Sin esto, volver arriba después de recorrer "La gama en 3D" deja en la
    portada el último teléfono por el que pasó el scroll, y si ese teléfono es
    uno de los dos que llevan el acabado cocido en la textura el selector de
    colores desaparece: el hero se abre entonces sin su control principal y con
    un producto que no es el que anuncia.
  */
  useEffect(() => {
    if (isActive) setModel(STAGE_MODELS[0])
  }, [isActive, setModel])

  /*
    El teléfono gira con el scroll de la portada.

    El recorrido va de "arriba del todo" a "el hero acaba de salir por arriba",
    que es exactamente el tramo en el que se le ve. El amortiguado del rig hace
    el resto: el ángulo persigue al scroll con unas décimas de retraso, así que
    el teléfono sigue girando un instante después de soltar la rueda en lugar de
    clavarse con ella.
  */
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    if (reduceMotion) return
    spin.current = progress * HERO_TURN
    pose.current.yaw = PRESENT_YAW + spin.current
  })

  const enter = (delay: number) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, ease: easeOut, delay: reduceMotion ? 0 : delay },
  })

  return (
    <section
      ref={ref}
      id="top"
      className="relative flex min-h-[calc(100dvh-6.5rem)] items-start px-5 pt-10 pb-32 md:px-8 lg:items-center lg:py-20"
    >
      {/*
        Hasta `lg`, que es donde el texto se va a sus cinco columnas y deja al
        teléfono las otras siete. Por debajo de ese ancho el texto es a sangre y
        cae sobre el chasis, y un cuerpo plateado detrás de texto gris incumple
        contraste sin discusión. El degradado está anclado arriba, así que apoya
        al texto sin apagar el teléfono que hay debajo.

        Antes era `md:hidden`, y entre 768 y 1024 el texto ya iba a sangre pero
        el velo ya no estaba: justo el ancho de una tableta en vertical.
      */}
      <div className="stage-scrim lg:hidden" aria-hidden />

      {/*
        La superficie de agarre del teléfono del fondo. Cubre el hero entero en
        lugar de calcar su silueta, para que el gesto esté disponible donde ya
        está la mano en vez de haber que apuntarlo.

        `touch-pan-y` y no `touch-none`: el hero es lo primero que ve alguien en
        un móvil, y un elemento a sangre que se traga los gestos verticales es
        una página que no se puede desplazar. El navegador se queda el eje
        vertical y nosotros el horizontal, que es el que gira el teléfono.
      */}
      <div
        className="absolute inset-0 z-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
        role="img"
        aria-label={`Vista tridimensional del ${model.name}. Arrastrá o usá las flechas del teclado para girarlo.`}
        tabIndex={0}
        {...drag.handlers}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 lg:grid-cols-12">
        {/* El texto se queda en 5 de 12 columnas. El teléfono se lleva el resto. */}
        <div className="pointer-events-none lg:col-span-5">
          <motion.p
            className="text-xs font-medium tracking-[0.18em] text-accent uppercase"
            {...enter(0)}
          >
            {BRANDS.length} marcas · {PHONES.length} modelos en stock
          </motion.p>

          {/*
            Dos líneas en cualquier ancho que tome la columna de texto. Un
            titular que envuelve a tres es un error de escala tipográfica, no de
            longitud del texto.
          */}
          <motion.h1 className="display-xl mt-6 max-w-[14ch]" {...enter(0.05)}>
            Giralo antes de comprarlo.
          </motion.h1>

          {/*
            Una frase, no un párrafo. Aquí había tres líneas que terminaban
            explicando el gesto —"arrastrá el iPhone para verlo desde cualquier
            ángulo"—, y una instrucción escrita en medio del argumento de venta
            es la señal de que la interfaz no la está dando ella sola: ahora esa
            mitad es la pista de abajo, pegada al teléfono, y lo que queda aquí
            es lo único que no puede decir la propia página funcionando.
          */}
          <motion.p className="body-lg mt-6 text-ink-soft" {...enter(0.14)}>
            Somos distribuidor, no una marca: las doce a la vez, con el precio delante y el stock
            real.
          </motion.p>

          <motion.div className="pointer-events-auto mt-9 flex flex-wrap items-center gap-3" {...enter(0.22)}>
            <Button to="/catalogo" withArrow>
              Ver el catálogo
            </Button>
            <Button href="#gama" variant="ghost">
              La gama Apple
            </Button>
          </motion.div>
        </div>
      </div>

      {/*
        Los controles del teléfono, al pie de la sección y no dentro de la
        columna de texto.

        El selector de acabados no es un párrafo más: es el único control de la
        portada cuyo efecto ocurre fuera de la columna donde estaba: apilado bajo
        la llamada a la acción quedaba a media pantalla del objeto que repinta.
        Aquí abajo la pista de arrastre queda a la izquierda y el selector a la
        derecha, debajo del teléfono, así que el control y su efecto están a la
        vista a la vez.
      */}
      <motion.div
        className="pointer-events-auto absolute inset-x-5 bottom-8 z-10 flex items-end justify-between gap-4 md:inset-x-8 lg:bottom-12"
        {...enter(0.3)}
      >
        <p className="flex items-center gap-2 text-xs tracking-[0.08em] text-ink-muted uppercase">
          <ArrowsLeftRight size={14} weight="bold" aria-hidden />
          Arrastrá para girar
        </p>

        <FinishPicker align="end" />
      </motion.div>
    </section>
  )
}
