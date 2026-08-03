import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import {
  LINEUP_FINISH,
  LINEUP_POSE,
  PORTRAIT_SHRINK,
  PRESENT_YAW,
  useStage,
  useStageScene,
  type StagePose,
} from '@/three/stage'
import type { Finish } from '@/lib/catalog'
import { INITIAL_MODEL_3D, MODELS_3D } from '@/lib/models3d'
import { STAGE_MODELS } from '@/lib/shop'

/**
 * El teléfono de espaldas y plano a cámara. Un octavo de vuelta más que la pose
 * de presentación: el acercamiento va a un objeto pequeño y redondo, y a tres
 * cuartos las lentes se leen como elipses y el módulo entero se escora.
 */
const FLAT_BACK = Math.PI

/** Aumento al final del acercamiento, con el módulo de cámara ya encuadrado. */
const NEAR_ZOOM = 3.4

/**
 * Aumento al final del buceo.
 *
 * A 9 las lentes ya llenan el alto del encuadre; de ahí para arriba lo que se
 * ve es el interior del cristal, que es negro, y es exactamente lo que hace que
 * el corte al otro lado no se note. Pasar de aquí no aporta nada: ya no hay
 * nada nuevo que enseñar, sólo más negro.
 */
const INSIDE_ZOOM = 17

/** El teléfono no se acerca a nada mientras no haya un punto al que acercarse. */
const CENTRE: [number, number, number] = [0, 0, 0]

/**
 * Qué parte de la cola de la sección tarda el telón en levantarse.
 *
 * La cola es la pantalla que la sección tarda en salir del encuadre una vez
 * terminado el buceo. Como el telón va fijo y no tiene canto que delate su
 * geometría, esto es puro criterio de ritmo: es el tiempo que tarda el teléfono
 * en aparecer del negro, y es lo único que separa "sale por el otro lado" de
 * "se enciende la luz".
 *
 * A la mitad de la cola el fundido dura tanto como la propia entrada de la
 * gama, así que las dos cosas —el teléfono apareciendo y la ficha subiendo— van
 * al mismo paso en vez de pisarse. Y de paso le regala al rig media pantalla más
 * de amortiguado para posarse en la pose de la gama.
 */
const LIFT = 0.5

/**
 * Dónde el telón negro llega a opaco del todo.
 *
 * Estaba escrito a mano dentro de `paint`, y ahora no es sólo suyo: el relevo de
 * acabado se mide contra él, así que en cuanto los dos números dejaran de ser el
 * mismo, el cambio de color se saldría del negro por un lado o por el otro.
 */
const BLACKOUT_FULL = 0.82

/**
 * Dónde el teléfono cambia de color.
 *
 * El Pro Max abre la página en plata y abre la gama en azul —ver `LINEUP_FINISH`
 * en `stage.tsx`—, así que en algún punto tiene que cambiar de color. Antes lo
 * hacía la propia gama al tomar el escenario, o sea con el telón ya subiendo: el
 * teléfono cambiaba de color a la vista, en un fotograma, y eso no se lee como
 * una puesta en escena sino como una textura que llega tarde.
 *
 * Aquí es el único punto del recorrido donde el cambio no se puede ver. Entre
 * `BLACKOUT_FULL` y el final de la sección la pantalla es negro plano, sin
 * gradiente ni canto, y lo que hay detrás da igual: es la misma ventana en la
 * que ya ocurre el deshacer del aumento, de diecisiete a uno.
 *
 * No va pegado a `BLACKOUT_FULL` sino un poco dentro. Los eventos de scroll son
 * discretos y en el borde exacto el telón todavía puede estar en 0,99; unas
 * centésimas más adentro, cualquier evento que cruce el umbral encuentra el
 * negro ya cerrado. Sobra sitio: el tramo opaco llega hasta el final.
 */
const HANDOVER = 0.88

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const span = (value: number, from: number, to: number) => clamp01((value - from) / (to - from))
const smooth = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Interpolación geométrica, para el aumento.
 *
 * Un acercamiento se percibe en factores y no en unidades: de 1 a 2 y de 8 a 16
 * son el mismo salto para el ojo, aunque uno mida 1 y el otro 8. Interpolado en
 * línea recta, el mismo scroll que al principio dobla el tamaño al final apenas
 * lo mueve, y el buceo parece frenar justo cuando debería acelerar.
 */
const zoomMix = (a: number, b: number, t: number) => a * (b / a) ** t

/**
 * La pose del escenario en cada punto del recorrido, como función pura.
 *
 * Que sea una función y no un efecto es lo que mantiene sincronizados los dos
 * caminos por los que se escribe: el scroll, que escribe en el ref por
 * fotograma, y el render, que reconstruye el literal cuando algo ajeno le hace
 * volver a pintar. Los dos preguntan lo mismo y reciben lo mismo.
 */
function poseAt(progress: number, focus: [number, number, number]): StagePose {
  /*
    Tres tramos que se solapan a propósito, para que ninguno arranque desde
    parado:

      acercamiento  gira el teléfono de espaldas y encuadra la cámara,
      buceo         se mete dentro de la lente,
      salida        deshace todo detrás del telón, ya en la pose de la gama.
  */
  const approach = smooth(span(progress, 0, 0.5))
  const dive = smooth(span(progress, 0.42, 0.86))
  /*
    La salida termina en 0,95 y no en 1 a propósito: el rig persigue la pose con
    un amortiguado exponencial, así que acabar de escribirla no es acabar de
    moverse. Rematándola antes del final de la sección, al teléfono le queda ese
    último tramo —más el que tarda el telón en levantarse— para posarse, y todo
    ello sigue ocurriendo detrás de negro opaco.
  */
  const exit = smooth(span(progress, 0.82, 0.95))

  /*
    El punto de mira entra con el acercamiento y se retira con la salida. Es lo
    que convierte el aumento en un acercamiento *a la cámara*: sin él el
    encuadre sigue centrado en el chasis y a estos aumentos el módulo se va dos
    pantallas fuera.
  */
  const aim = approach * (1 - exit)

  const zoom = mix(
    zoomMix(zoomMix(1, NEAR_ZOOM, approach), INSIDE_ZOOM, dive),
    LINEUP_POSE.zoom,
    exit,
  )

  return {
    yaw: mix(mix(PRESENT_YAW, FLAT_BACK, approach), LINEUP_POSE.yaw, exit),
    pitch: mix(0, LINEUP_POSE.pitch, exit),
    x: mix(0, LINEUP_POSE.x, exit),
    y: mix(0, LINEUP_POSE.y, exit),
    zoom,
    focus: [focus[0] * aim, focus[1] * aim, focus[2] * aim],
    /*
      Centrado, en contra del apaño que el rig aplica en vertical: bajar el
      modelo un 15% de la pantalla tiene sentido cuando hay texto arriba, y aquí
      lo único que hay en pantalla es la lente a la que se entra. Al final del
      recorrido pasa a la altura de la gama, para que el relevo detrás del telón
      no tenga nada que corregir.

      Y el aumento hay que declararlo por la misma razón, aunque durante el
      buceo no cambie nada: sin él, el rig resuelve el vertical por su cuenta
      —el 72% de siempre— y la salida aterriza en 0,66 mientras la gama pide
      0,50. El relevo se comía la diferencia de golpe y el teléfono encogía un
      cuarto en el fotograma en el que la gama tomaba el escenario, que es
      justamente lo que `LINEUP_POSE` existe para evitar.
    */
    portrait: {
      y: mix(0, LINEUP_POSE.portrait?.y ?? 0, exit),
      zoom: mix(zoom * PORTRAIT_SHRINK, LINEUP_POSE.portrait?.zoom ?? zoom, exit),
    },
  }
}

/**
 * El paso de la selección de la casa a "La gama en 3D".
 *
 * Las dos secciones que rodean a esta son opacas y llenas de texto, y entre
 * ellas el teléfono compartido desaparecía: se iba detrás de una rejilla de
 * ocho tarjetas y volvía a aparecer, sin explicación, ya montado en la gama.
 * Esto es el trayecto que faltaba, y lo hace con el propio objeto en lugar de
 * con una cortina: el teléfono se pone de espaldas, se acerca hasta que el
 * módulo de cámara llena la pantalla y se mete por la lente. Al otro lado está
 * la gama.
 *
 * El corte va escondido dentro del negro de la propia lente, que es la razón de
 * que el destino del buceo sea la cámara y no cualquier otra pieza: es el único
 * sitio del teléfono donde meterse deja la pantalla en negro sin que haga falta
 * fundir a negro. Y la salida —deshacer el aumento y devolver el teléfono a la
 * pose de la gama— ocurre entera detrás del telón ya opaco, así que el relevo
 * entre esta sección y la siguiente no mueve nada: cuando la gama toma el
 * escenario, el teléfono ya está donde ella lo quiere.
 *
 * El alto de la sección es scroll y nada más. Es caro —dos pantallas largas sin
 * contenido que leer— y por eso sólo hay una transición así en toda la tienda,
 * justo en el punto donde la portada deja de vender celulares de catálogo y
 * pasa a enseñar uno.
 */
export function CameraDive() {
  const reduceMotion = useReducedMotion()
  const { model, setModel, finish, setFinish } = useStage()

  /* El punto exacto al que se bucea, medido sobre el GLB que esté en escena. */
  const focus = MODELS_3D[model.model3d ?? INITIAL_MODEL_3D].cameraFocus ?? CENTRE

  const progress = useRef(0)
  const { ref, isActive, pose } = useStageScene<HTMLElement>(poseAt(progress.current, focus))

  /*
    El buceo entra en el modelo con el que abre la gama, que es el mismo con el
    que abre la página. Fijarlo aquí y no dejar el que hubiera es lo que hace que
    volver a subir desde la mitad de la gama no meta al cliente por la cámara de
    un teléfono para sacarlo en otro.
  */
  useEffect(() => {
    if (isActive) setModel(STAGE_MODELS[0])
  }, [isActive, setModel])

  /*
    De "la sección llega arriba del todo" a "termina de pasar": exactamente el
    tramo en el que el hijo pegajoso ocupa la pantalla entera, o sea el único en
    el que hay algo que mirar.
  */
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })

  /*
    El recorrido del telón *después* del buceo, que el de arriba no cubre.

    `end end` es exactamente el punto en el que el hijo pegajoso deja de estar
    pegado, así que el progreso de arriba llega a 1 justo cuando el telón empieza
    a subir con el documento. Clavado en 1, la opacidad se queda en negro entero
    para siempre y lo que se ve no es un telón que se levanta sino un rectángulo
    opaco que se va por arriba: su borde inferior es una línea recta que cruza la
    pantalla y parte el teléfono por la mitad, que es exactamente el cuadrado
    negro que aparecía a la salida.

    Este segundo recorrido empieza donde acaba el otro y termina cuando la
    sección sale del encuadre, o sea la pantalla que dura ese desplazamiento. Es
    el sitio donde el telón tiene que apagarse, y hay de sobra: cuando llega a
    cero el borde todavía está por debajo del teléfono.
  */
  const { scrollYProgress: outro } = useScroll({ target: ref, offset: ['end end', 'end start'] })

  /*
    El telón, en dos capas. Primero un iris que se cierra desde los bordes, que
    es lo que hace leer el aumento como "entrar por un agujero" en vez de como
    "acercar la cámara"; después el negro plano, que se come lo que quede y tapa
    la salida. El segundo empieza antes de que el primero termine para que no
    haya un fotograma de meseta entre los dos.

    Los tres valores se escriben a mano desde el mismo sitio que la pose, en
    lugar de derivarlos del progreso con `useTransform`. Derivados, el navegador
    se lleva la opacidad a una animación nativa atada a la línea de tiempo del
    scroll —el telón se cerraba contra el recorrido del documento entero en vez
    de contra el de esta sección, y el texto seguía puesto a mitad del buceo—.
    Escritos aquí, van exactamente donde va la pose y por el mismo camino.
  */
  const copy = useMotionValue(1)
  const iris = useMotionValue(0)
  const blackout = useMotionValue(0)

  /*
    Las dos capas del telón dependen de los dos recorridos a la vez, así que se
    repintan desde un único sitio y cada oyente deja escrito el suyo antes de
    llamar. Sin esto, el que se moviera último borraría la aportación del otro.
  */
  const lift = useRef(0)
  const paint = () => {
    const value = progress.current
    const open = 1 - lift.current
    copy.set(1 - smooth(span(value, 0, 0.24)))
    iris.set(smooth(span(value, 0.44, 0.76)) * open)
    /*
      Cerrado del todo en 0,82, que es donde arranca la salida: el deshacer del
      aumento —de diecisiete a uno— tiene que ocurrir entero detrás de negro
      opaco, y con el telón todavía a medias se veía al teléfono salir volando.
    */
    blackout.set(smooth(span(value, 0.66, BLACKOUT_FULL)) * open)
  }

  /*
    El relevo del acabado, en los dos sentidos.

    `dark` no es un evento sino un estado leído del scroll, igual que la pose: a
    un lado del umbral manda el color del hero y al otro el de la gama, y da lo
    mismo cómo se haya llegado hasta ahí. Detectar cruces en vez de leer el
    estado obliga a saber en qué dirección se venía, y hay más de dos formas de
    entrar aquí —bajando, subiendo desde cualquier tramo de la gama, o de un
    salto con el botón del hero, que se salta la sección entera—.

    El acabado que se devuelve al subir es el que había puesto, no la plata por
    defecto: si el cliente eligió naranja en el selector del hero, es a naranja a
    donde tiene que volver.
  */
  const handedOver = useRef(false)

  /*
    El color al que se vuelve, anotado cuando cambia y no cuando se scrollea.

    Atado al scroll se perdía en un caso que la portada tiene a mano: el botón
    "La gama Apple" del hero baja de un salto, así que entre el clic en el
    selector y la llegada abajo no ocurre ni un evento de scroll y la elección
    nunca llegaba a anotarse. Se volvía con la plata por defecto y el color
    elegido desaparecía sin que nadie lo hubiera tocado.

    Las dos condiciones descartan las escrituras que no son del hero. `handedOver`
    descarta las de la gama recorriendo sus tramos —cada modelo trae el suyo— y
    la comparación con `lineup` descarta el azul que ponemos nosotros al cruzar,
    que si no se anotaría como color al que volver y dejaría el teléfono azul
    para siempre: exactamente el fallo que esto viene a arreglar.

    Queda un caso fuera, y es inocuo: elegir a mano en el hero el mismo azul de
    la gama no se anota, así que al subir vuelve a plata. Quien elige ese azul
    está pidiendo justo la repetición que toda esta maquinaria existe para
    quitar, y el resultado —hero en plata, gama en azul— es el que habría de
    todos modos.
  */
  const heroFinish = useRef<Finish>(finish)
  useEffect(() => {
    if (handedOver.current) return
    if (finish === LINEUP_FINISH.get(STAGE_MODELS[0].id)) return
    heroFinish.current = finish
  }, [finish])

  const relay = (value: number) => {
    /*
      Sin desvío declarado no hay relevo que hacer: la gama presentaría ese
      modelo en el mismo color que el hero y el buceo no tendría nada que
      esconder detrás del telón.
    */
    const lineup = LINEUP_FINISH.get(STAGE_MODELS[0].id)
    if (!lineup) return

    const dark = value >= HANDOVER
    if (dark === handedOver.current) return
    handedOver.current = dark
    setFinish(dark ? lineup : heroFinish.current)
  }

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    progress.current = value
    Object.assign(pose.current, poseAt(value, focus))
    paint()
    relay(value)
  })

  useMotionValueEvent(outro, 'change', (value) => {
    lift.current = smooth(span(value, 0, LIFT))
    paint()
  })

  /*
    Sin animación no hay transición que hacer: el recorrido es movimiento puro y
    dos pantallas de scroll vacío a cambio de nada. La gama se lee igual de bien
    llegando a ella directamente, que es lo que hace su propia versión estática.
  */
  if (reduceMotion) return null

  return (
    <section ref={ref} className="relative h-[220dvh]">
      <div className="sticky top-0 flex h-[100dvh] items-end overflow-hidden px-5 pb-20 md:px-8">
        {/*
          Sólo en móvil, y sólo mientras el texto está. En vertical el teléfono
          está en el centro de la pantalla y no hay columna libre a la que
          apartar el texto; en horizontal el texto cabe entero a la izquierda del
          chasis y el velo sobra.
        */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-canvas via-canvas/70 to-transparent md:hidden"
          style={{ opacity: copy }}
          aria-hidden
        />

        {/*
          Alineado con la rejilla del resto de la portada, y a la izquierda: el
          teléfono entra centrado y crece desde ahí, así que el pie de página es
          justo donde el chasis va a pasar por encima.
        */}
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <motion.div className="max-w-[22ch]" style={{ opacity: copy }}>
            <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">
              Seguí bajando
            </p>
            <p className="display-md mt-3">Entrá por la cámara.</p>
          </motion.div>
        </div>

        {/*
          Las dos capas del telón van fijas al encuadre, y no `absolute` dentro
          del hijo pegajoso como todo lo demás de aquí.

          Pegadas al hijo, el telón hereda su geometría, y ese hijo deja de estar
          pegado en cuanto la sección termina: el rectángulo negro se va hacia
          arriba con el documento y su canto inferior —una línea recta a lo ancho
          de la pantalla— cruza el encuadre entero. Con el teléfono detrás, el
          canto lo corta por la mitad y se ve el chasis a plena luz por debajo y
          apagado por encima. Bajarle la opacidad no lo arregla, sólo lo
          atenúa: mientras al rectángulo le quede algo de negro y el canto esté
          dentro del encuadre, el corte se ve.

          Fijas no hay canto que ver. El telón es siempre exactamente el
          encuadre, esté la sección donde esté, y lo único que lo hace aparecer y
          desaparecer es la opacidad. `fixed` aquí es contra el viewport de
          verdad —ni `sticky` ni `overflow-hidden` crean bloque contenedor para
          un fijo— y el orden de pintado no se mueve: siguen siendo los últimos
          hijos de la sección, o sea por encima del lienzo y por debajo de la
          barra superior.
        */}
        <motion.div
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_0%,transparent_16%,var(--color-canvas)_74%)]"
          style={{ opacity: iris }}
          aria-hidden
        />
        <motion.div
          className="pointer-events-none fixed inset-0 bg-canvas"
          style={{ opacity: blackout }}
          aria-hidden
        />
      </div>
    </section>
  )
}
