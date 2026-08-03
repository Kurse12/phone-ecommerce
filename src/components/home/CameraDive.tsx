import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { LINEUP_POSE, PRESENT_YAW, useStage, useStageScene, type StagePose } from '@/three/stage'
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
  const exit = smooth(span(progress, 0.88, 1))

  /*
    El punto de mira entra con el acercamiento y se retira con la salida. Es lo
    que convierte el aumento en un acercamiento *a la cámara*: sin él el
    encuadre sigue centrado en el chasis y a estos aumentos el módulo se va dos
    pantallas fuera.
  */
  const aim = approach * (1 - exit)

  return {
    yaw: mix(mix(PRESENT_YAW, FLAT_BACK, approach), LINEUP_POSE.yaw, exit),
    pitch: mix(0, LINEUP_POSE.pitch, exit),
    x: mix(0, LINEUP_POSE.x, exit),
    y: mix(0, LINEUP_POSE.y, exit),
    zoom: mix(
      zoomMix(zoomMix(1, NEAR_ZOOM, approach), INSIDE_ZOOM, dive),
      LINEUP_POSE.zoom,
      exit,
    ),
    focus: [focus[0] * aim, focus[1] * aim, focus[2] * aim],
    /*
      Centrado, en contra del apaño que el rig aplica en vertical: bajar el
      modelo un 15% de la pantalla tiene sentido cuando hay texto arriba, y aquí
      lo único que hay en pantalla es la lente a la que se entra. Al final del
      recorrido pasa a la altura de la gama, para que el relevo detrás del telón
      no tenga nada que corregir.
    */
    portrait: { y: mix(0, LINEUP_POSE.portrait?.y ?? 0, exit) },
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
  const { model, setModel } = useStage()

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

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    progress.current = value
    Object.assign(pose.current, poseAt(value, focus))
    copy.set(1 - smooth(span(value, 0, 0.24)))
    iris.set(smooth(span(value, 0.44, 0.8)))
    blackout.set(smooth(span(value, 0.72, 0.9)))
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

        <motion.div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_0%,transparent_16%,var(--color-canvas)_74%)]"
          style={{ opacity: iris }}
          aria-hidden
        />
        <motion.div
          className="pointer-events-none absolute inset-0 bg-canvas"
          style={{ opacity: blackout }}
          aria-hidden
        />
      </div>
    </section>
  )
}
