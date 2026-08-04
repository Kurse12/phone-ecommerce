import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react'
import { ArrowDown, ArrowsClockwise, ArrowsLeftRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { FinishPicker, canPickFinish } from '@/components/FinishPicker'
import { PRESENT_YAW, useStage, useStageScene } from '@/three/stage'
import { easeOut } from '@/lib/motion'
import { STAGE_MODELS } from '@/lib/shop'
import { pesos } from '@/lib/catalog'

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
 * Lo que se ladea el chasis en el plano de la pantalla: unos ocho grados.
 *
 * Es lo que separa un teléfono de un recorte. Sangrado por abajo y a plomo, el
 * chasis comparte verticales con la columna de texto, con el borde del viewport
 * y con el propio marco del navegador, y el ojo lo lee como un elemento más de
 * la maquetación. Ladeado, deja de alinearse con nada y vuelve a leerse como un
 * objeto apoyado en el sitio.
 *
 * Negativo: cae hacia la izquierda por arriba, que es de donde viene la luz
 * principal del escenario. Al revés el reflejo largo de la espalda apuntaría en
 * contra de la inclinación y las dos diagonales se pelearían.
 */
const HERO_ROLL = -0.14

/** Grados que gira el glifo del titular a lo largo de la portada; ver abajo. */
const GLYPH_TURN = 270

/**
 * La portada. El teléfono no está *dentro* del hero: está detrás de la página
 * entera, y el hero es simplemente la primera sección que le dice dónde
 * colocarse —tres cuartos de espalda, sangrando por abajo y ladeado—.
 *
 * La composición es de cartel: el titular arriba y a sangre, el argumento y la
 * llamada a la acción abajo a la izquierda, la ficha de lo que se está mirando
 * abajo a la derecha y los controles del escenario en una barra flotante al
 * pie. Nada de eso se apila en una columna al lado del producto, que es la
 * disposición que convierte cualquier portada en una diapositiva: aquí el
 * teléfono ocupa el centro y el texto vive en los bordes que le sobran.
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
    // único que cambia el selector que hay en la ficha. A partir de ahí manda
    // el scroll.
    yaw: PRESENT_YAW + spin.current,
    pitch: 0.02,
    roll: HERO_ROLL,
    /*
      Justo a la derecha del centro, y bajado hasta que el chasis se corta por
      el borde inferior. Es el cambio de encuadre que trae esta portada: antes
      el teléfono cabía entero dentro del viewport, que es lo prudente y también
      lo que lo dejaba del tamaño de una miniatura grande. Sangrado, el objeto
      no cabe en la página y por eso se lee como un objeto y no como una imagen
      de un objeto; lo que se pierde por abajo es la mitad inferior de una
      trasera lisa, que es la parte que no cuenta nada.
    */
    x: 0.13,
    y: -0.56,
    zoom: 0.9,
    /*
      En vertical no hay "al lado": el texto es a sangre y ocupa la mitad de
      arriba, así que el teléfono baja a la mitad de abajo y sangra igual. Más
      abajo y más chico que en apaisado, porque debajo del titular quedan
      todavía el argumento, la llamada a la acción y la barra flotante.
    */
    portrait: { x: 0.02, y: -0.6, zoom: 0.78 },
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

  /*
    El glifo del titular gira lo mismo que el teléfono y con el mismo scroll:
    270 grados son los tres cuartos de vuelta de `HERO_TURN` en grados.

    Es la única licencia decorativa de la portada y se la gana por eso. Un
    símbolo suelto entre dos palabras es adorno; un símbolo que hace exactamente
    lo que el titular pide que hagas —y a la vez que el objeto del que habla—
    es la instrucción escrita dos veces, una con palabras y otra sin ellas.
  */
  const glyphSpin = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : GLYPH_TURN])

  const enter = (delay: number) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, ease: easeOut, delay: reduceMotion ? 0 : delay },
  })

  return (
    <section
      ref={ref}
      id="top"
      /*
        Hasta `lg` la portada es una columna que se lee de arriba abajo y el
        teléfono ocupa lo que sobre por debajo; a partir de ahí el titular se va
        al techo y el resto al zócalo, con el producto en medio. De ahí que el
        `justify-between` y el `gap` se intercambien en ese punto: son las dos
        mitades de la misma decisión.

        El relleno inferior deja libre la banda donde flota la barra de
        controles, que está posicionada contra la sección y no dentro del flujo.
      */
      /*
        A sangre y sin la caja de 80rem del resto de la tienda: el titular
        arranca contra el margen del viewport y la ficha termina contra el
        opuesto. Es la única sección que se lo puede permitir —el resto son
        rejillas de producto, que sin una medida máxima se estiran hasta hacer
        ilegible cualquier línea de texto— y es lo que la separa de la página
        que viene detrás: una portada, no la primera fila del catálogo.
      */
      /* Los 4rem son la altura de la barra pegajosa, que es todo lo que hay
         ahora por encima de la portada. */
      className="relative flex min-h-[calc(100dvh-4rem)] flex-col gap-8 px-5 pt-8 pb-28 sm:gap-12 md:px-8 lg:justify-between lg:gap-0 lg:pt-14 lg:pb-32 xl:px-14"
    >
      {/*
        Hasta `lg`, que es donde el texto deja de caer sobre el chasis. Por
        debajo de ese ancho el texto es a sangre, y un cuerpo plateado detrás de
        texto gris incumple contraste sin discusión. El degradado está anclado
        arriba, así que apoya al texto sin apagar el teléfono que hay debajo.
      */}
      <div className="hero-scrim lg:hidden" aria-hidden />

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

      {/* ------------------------------------------------------------ titular */}
      <div className="pointer-events-none relative z-10 w-full">
        {/*
          Dos líneas de `sm` en adelante. La medida está puesta para que la
          frase se parta por donde tiene sentido —la orden y su condición— en
          lugar de por donde caiga: un carácter más de ancho y "de" sube a la
          primera línea, que deja un "comprarlo." suelto abajo.
        */}
        <motion.h1 className="display-hero max-w-[10ch]" {...enter(0)}>
          Giralo{' '}
          <motion.span
            className="mx-[0.02em] inline-flex align-baseline text-accent"
            style={{ rotate: glyphSpin }}
            aria-hidden
          >
            <ArrowsClockwise size="0.62em" weight="bold" />
          </motion.span>{' '}
          antes de comprarlo.
        </motion.h1>
      </div>

      {/* ------------------------------------------------- argumento y ficha */}
      <div className="relative z-10 flex w-full flex-col gap-10 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        {/*
          Sin medida máxima: la que había —34ch— acotaba un párrafo que ya no
          existe, porque lo que la interfaz puede decir sola (cómo se gira el
          teléfono) lo dice la barra de abajo. Con dos botones dentro, ese ancho
          heredado los partía en dos líneas y convertía una jerarquía —uno
          principal y uno secundario— en lo que parecía una lista de opciones.
        */}
        <div className="pointer-events-none">

          {/*
            Dos llamadas a la acción y ni una más, con jerarquía explícita: el
            catálogo en sólido y el cotizador en fantasma.

            Aquí hubo una época de cuatro destinos —el mapa de marcas y el salto
            a la gama en sendos botones redondos, más una línea de microcopia—
            y se quitaron porque competían con el único que importaba, además de
            ser el tercer y cuarto sitio desde el que se llegaba a la gama, que
            ya está en la barra de abajo y en el menú.

            El canje no cae en ese saco: es la otra mitad de la operación —qué
            comprás y con qué lo pagás— y no se llega a él por ningún otro lado
            de la primera pantalla. Va en fantasma justamente para que la
            jerarquía se lea de un vistazo: quien viene a comprar tiene el
            camino en sólido, y quien viene a averiguar cuánto le dan por el
            suyo lo encuentra sin tener que bajar tres secciones.
          */}
          <motion.div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-3" {...enter(0.2)}>
            <Button to="/catalogo" withArrow>
              Ver el catálogo
            </Button>
            <Button to="/plan-canje" variant="ghost">
              Cotizar mi celular
            </Button>
          </motion.div>
        </div>

        {/*
          La ficha de lo que se está mirando.

          Es la pieza que le faltaba a la portada: el teléfono del fondo cambia
          —el hero monta el suyo, pero el acabado lo repinta y el scroll lo
          gira— y hasta ahora nada en pantalla decía qué modelo era ni cuánto
          costaba. Aquí el objeto pasa a ser comprable sin salir de la primera
          pantalla, y el selector de acabados queda por fin junto al nombre del
          teléfono al que se le están cambiando los colores.

          Se esconde por debajo de `lg` en vez de apilarse: en vertical caería
          encima del chasis, que es justo lo que la tarjeta describe.
        */}
        <motion.aside
          className="pointer-events-auto hidden w-[17.5rem] shrink-0 rounded-[var(--radius-shell)] border border-hairline bg-surface/60 p-5 backdrop-blur-2xl lg:block"
          {...enter(0.34)}
        >
          <p className="text-[0.6875rem] tracking-[0.16em] text-ink-muted uppercase">
            En el escenario
          </p>
          <p className="mt-2.5 text-lg leading-tight font-medium">{model.name}</p>
          <p className="tnum mt-1.5 text-sm text-ink-soft">
            Desde {pesos.format(model.basePrice)}
          </p>

          {canPickFinish(model) && (
            <div className="mt-4 border-t border-hairline pt-4">
              <FinishPicker size="sm" />
            </div>
          )}

          <Link
            to={`/telefono/${model.id}`}
            /* El relleno vertical es zona de pulsación, no aire: sin él el
               enlace mide 16px de alto y queda por debajo del mínimo. El margen
               negativo devuelve la separación óptica que ese relleno añade. */
            className="-mb-2 mt-2 inline-flex items-center gap-1.5 py-2 text-xs font-medium tracking-[0.12em] text-accent uppercase transition-opacity duration-200 hover:opacity-75"
          >
            Ver la ficha
            <ArrowDown size={13} weight="bold" className="-rotate-90" aria-hidden />
          </Link>
        </motion.aside>
      </div>

      {/*
        La barra de controles del escenario, flotando al pie y centrada sobre el
        teléfono.

        Va contra el borde de la sección y no dentro de la columna de texto
        porque no pertenece al argumento de venta: pertenece al objeto. Ahí
        abajo se apoya sobre el chasis sangrado, que es la forma más corta de
        decir que lo que hay en esa barra actúa sobre lo que hay detrás.
      */}
      <motion.div
        className="pointer-events-none absolute inset-x-5 bottom-6 z-20 flex justify-center md:inset-x-8 lg:bottom-9"
        {...enter(0.42)}
      >
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-hairline bg-surface/70 p-1.5 pl-4 shadow-[0_24px_70px_-24px_rgb(0_0_0/0.95)] backdrop-blur-2xl">
          <p className="flex items-center gap-2 text-xs tracking-[0.08em] text-ink-muted uppercase">
            <ArrowsLeftRight size={14} weight="bold" aria-hidden />
            {/* La etiqueta se cae antes que el icono: en 360px la píldora
                entera no cabe, y el icono solo ya sugiere el eje del gesto. */}
            <span className="hidden sm:inline">Arrastrá para girar</span>
          </p>

          <span className="h-5 w-px bg-hairline" aria-hidden />

          <Button href="#gama" size="sm">
            La gama Apple
          </Button>
        </div>
      </motion.div>
    </section>
  )
}
