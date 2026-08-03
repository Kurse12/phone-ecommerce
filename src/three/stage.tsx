import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import type { Finish, Phone } from '@/lib/catalog'
import { STAGE_MODELS } from '@/lib/shop'
import { useMomentumRotation } from './useMomentumRotation'

/**
 * Where the shared phone sits while a given section owns the viewport.
 *
 * Coordinates are normalised, not world units: `x: 0.3` means "three tenths of
 * the way from centre to the right edge" at any viewport size. The rig converts
 * them against the camera frustum every frame, so a pose written once holds on
 * a 13" laptop and on an ultrawide.
 */
export type StagePose = {
  /** Base yaw in radians, before drag is added. */
  yaw: number
  pitch: number
  /**
   * Inclinación en el plano de la pantalla, en radianes. Opcional, y `0` en
   * todas las secciones menos la portada.
   *
   * No es un tercer eje del objeto sino del encuadre: el rig lo aplica en un
   * grupo por fuera del que lleva `yaw` y `pitch`, así que ladea el teléfono ya
   * girado —como se ladea una cámara— en lugar de mezclarse con la pose. Por
   * eso puede convivir con el arrastre sin pelearse: el dedo sigue moviendo los
   * dos ejes de dentro y esto se queda quieto por fuera.
   *
   * La portada lo usa porque un teléfono perfectamente a plomo, sangrado por
   * abajo, se lee como un recorte pegado; ladeado unos grados vuelve a leerse
   * como un objeto que alguien sostiene.
   */
  roll?: number
  /** -1 = left edge, 0 = centre, 1 = right edge. */
  x: number
  /** -1 = bottom, 0 = centre, 1 = top. */
  y: number
  /** Multiplier on the active model's own `frameScale`. */
  zoom: number
  /**
   * Qué punto del teléfono se coloca en `x`/`y`. En coordenadas del modelo, o
   * sea que gira y se acerca con él.
   *
   * Sin él, el encuadre siempre se hace contra el centro del chasis, que es lo
   * que quiere cualquier pose que enseñe el teléfono entero. Deja de valer en
   * cuanto una sección se acerca a una pieza concreta: a `zoom` 14 el centro
   * del teléfono sigue clavado en el sitio y la cámara —lo que se está mirando—
   * se ha ido dos pantallas fuera del encuadre. Apuntando aquí el módulo de
   * cámara, el acercamiento pasa a ser hacia él en lugar de hacia el centro.
   *
   * `undefined` es el centro del chasis, que es el comportamiento de siempre.
   */
  focus?: [x: number, y: number, z: number]
  /**
   * El encuadre cuando el viewport es más alto que ancho, donde la pose de
   * arriba no vale.
   *
   * Las poses están escritas para una pantalla apaisada, con el teléfono al lado
   * del texto. En vertical no hay lado: el texto es a sangre y el teléfono está
   * detrás de todo, así que el rig aparta el modelo y lo encoge por su cuenta.
   *
   * Ese apaño automático está medido contra el hero —texto arriba, teléfono
   * abajo— y es exactamente el contrario de lo que necesita una sección que
   * ponga el teléfono arriba. Lo que se declare aquí sustituye al automático,
   * campo a campo; lo que no, lo sigue resolviendo el rig.
   */
  portrait?: { x?: number; y?: number; zoom?: number }
}

/**
 * El ángulo en el que se presentan todos los teléfonos: cuarenta y cinco grados
 * desde la espalda, o sea `Math.PI` —trasera plana a cámara— menos un octavo de
 * vuelta.
 *
 * Es un único valor y no una pose por sección a propósito. Lo que diferencia un
 * modelo del siguiente vive en la trasera: el módulo de cámara, el canto del
 * marco y el acabado. A cuarenta y cinco grados se ven los tres a la vez y con
 * profundidad, mientras que de frente el catálogo entero es el mismo rectángulo
 * negro y de canto es una astilla. Presentarlos todos igual convierte el scroll
 * en una comparación entre teléfonos en lugar de una entre ángulos.
 */
export const PRESENT_YAW = Math.PI * 0.75

export const DEFAULT_POSE: StagePose = { yaw: PRESENT_YAW, pitch: 0, x: 0, y: 0, zoom: 1 }

/**
 * Cuánto encoge el rig el modelo en vertical cuando la sección no declara su
 * propio `portrait.zoom`.
 *
 * Vive aquí y no en el rig porque no sólo lo aplica el rig: una sección que
 * *sí* declara el suyo y quiere partir del automático —el buceo, mientras
 * todavía no ha empezado a entregar el escenario— tiene que multiplicar por
 * exactamente lo mismo. Con el número escrito en los dos sitios, el primer
 * retoque en uno mete un salto de tamaño en el relevo del otro.
 */
export const PORTRAIT_SHRINK = 0.72

/**
 * Dónde se planta el teléfono en "La gama en 3D".
 *
 * Vive aquí y no en la sección porque no es sólo suya: la transición que la
 * antecede tiene que aterrizar exactamente en esta pose para que el relevo entre
 * las dos no se vea. Duplicar los cinco números en los dos sitios funcionaba
 * hasta el primer retoque en uno de ellos, que es cuando aparece un salto en el
 * único fotograma en el que nadie está mirando el código.
 */
export const LINEUP_POSE: StagePose = {
  yaw: PRESENT_YAW,
  pitch: 0.05,
  x: 0.4,
  y: 0,
  zoom: 0.92,
  /*
    En vertical la sección se parte en dos: el teléfono arriba y la ficha del
    modelo abajo, sobre fondo opaco. Por eso el modelo sube en lugar de bajar
    —que es lo que hace el rig por su cuenta, pensando en el hero— y encoge algo
    más, para caber entero en la mitad de arriba en vez de asomar por detrás del
    texto.
  */
  portrait: { y: 0.38, zoom: 0.5 },
}

/**
 * El acabado con el que "La gama en 3D" presenta un modelo, cuando el suyo de
 * portada no sirve allí.
 *
 * Vive aquí por la misma razón que `LINEUP_POSE`, y no en la sección: no es sólo
 * suyo. El buceo que la antecede tiene que hacer este cambio de color *dentro*
 * de su propio telón —el único tramo del recorrido en el que la pantalla está en
 * negro opaco— o el teléfono cambia de color a la vista y se lee como un fallo
 * de carga. Para eso las dos secciones tienen que estar de acuerdo en cuál es el
 * color, y con el dato escrito en dos sitios el acuerdo dura hasta el primer
 * retoque en uno de ellos.
 *
 * `finishes[0]` no puede expresar esto, que es lo que obliga a que exista: ese
 * valor manda a la vez en la tarjeta del producto, en el hero y aquí, y lo que
 * hace falta es justamente separar el tercero de los dos primeros. El Pro Max
 * abre la página, vuelve a salir en el buceo y abre además la gama; con un único
 * acabado, el mismo colorway salía tres veces seguidas.
 *
 * Azul intenso y no naranja: el naranja es el acabado de portada del 17 Pro, que
 * es el tramo siguiente, y correr la repetición un puesto no es quitarla.
 *
 * Se resuelve a objetos al cargar el módulo y revienta si el id no existe, por
 * lo mismo que `openingWith` en los datos: un id mal escrito devolvería en
 * silencio el color repetido que esto viene a quitar, y eso no se ve leyendo el
 * código, se ve mirando la página.
 */
export const LINEUP_FINISH = new Map(
  Object.entries({ 'iphone-17-pro-max': 'azul-intenso' }).map(([phoneId, finishId]) => {
    const finish = STAGE_MODELS.find((phone) => phone.id === phoneId)?.finishes.find(
      (option) => option.id === finishId,
    )
    if (!finish) throw new Error(`la gama pide un acabado inexistente: ${phoneId}/${finishId}`)
    return [phoneId, finish] as const
  }),
)

type SceneEntry = { ratio: number; pose: RefObject<StagePose> }

type StageContextValue = {
  /** The model currently rendered on the canvas. */
  model: Phone
  finish: Finish
  /**
   * Monta un modelo en el escenario.
   *
   * El segundo argumento es para las secciones que presentan un modelo en un
   * acabado elegido en lugar del suyo de portada; ver `LINEUP_FINISH` en la
   * gama. Omitido, manda el del producto, que es lo que quiere cualquiera que
   * sólo esté cambiando de teléfono.
   */
  setModel: (model: Phone, finish?: Finish) => void
  setFinish: (finish: Finish) => void
  /**
   * What the lineup's call to action is pointing at, which is not the same
   * thing as what the canvas is showing. Scrolling the lineup sweeps the canvas
   * through every Apple model; it must not silently rewrite the product page
   * the button is about to open.
   */
  selection: Phone
  setSelection: (model: Phone) => void
  /** Drag state, shared so the hero's hit layer and the canvas rig agree. */
  drag: ReturnType<typeof useMomentumRotation>
  /**
   * La pose que el rig tiene que dibujar, resuelta en el momento de preguntar.
   *
   * Es una función y no un ref con la pose dentro por una razón concreta: la
   * sección que manda reconstruye su objeto de pose en cada render, y guardar
   * *el objeto* del ganador deja al rig leyendo el de antes en cuanto esa
   * sección vuelve a pintarse —cosa que ocurre justo al ganar el escenario, que
   * es cuando cambia `activeScene`—. El síntoma es una sección que mueve el
   * teléfono con el scroll y se queda congelada en su primer fotograma, y no se
   * nota siempre: cualquier cruce de umbral del observador vuelve a resolver y
   * lo arregla solo, así que aparece y desaparece según cuánto mida la sección.
   *
   * Preguntando por la pose cada fotograma no hay nada que se quede viejo.
   */
  getPose: () => StagePose
  registry: RefObject<Map<string, SceneEntry>>
  /** Id of the scene that currently owns the stage. */
  activeScene: string | null
  resolve: () => void
}

const StageContext = createContext<StageContextValue | null>(null)

export function StageProvider({ children }: { children: ReactNode }) {
  const [model, setModelState] = useState<Phone>(STAGE_MODELS[0])
  const [finish, setFinish] = useState<Finish>(STAGE_MODELS[0].finishes[0])

  const drag = useMomentumRotation()

  const [selection, setSelectionState] = useState<Phone>(STAGE_MODELS[0])
  const [activeScene, setActiveScene] = useState<string | null>(null)

  const registry = useRef(new Map<string, SceneEntry>())
  /* La sección que manda, no su pose: ver `getPose` en el tipo del contexto. */
  const winner = useRef<SceneEntry | null>(null)

  /*
    Picks whichever registered section currently occupies most of the viewport.

    The winner lands in a ref rather than in state: sections cross the
    observer's thresholds continuously while scrolling, and re-rendering the
    tree on every crossing would cost a render per scroll frame for a value only
    the render loop reads. The winner's *id* does go into state, because
    sections need to know whether they are the one holding the stage, but that
    only changes at a handover rather than on every threshold.
  */
  const resolve = useCallback(() => {
    let bestId: string | null = null
    let best: SceneEntry | null = null
    for (const [id, entry] of registry.current) {
      if (entry.ratio <= 0) continue
      if (!best || entry.ratio > best.ratio) {
        best = entry
        bestId = id
      }
    }
    if (best) winner.current = best
    setActiveScene((current) => (current === bestId ? current : bestId))
  }, [])

  /*
    Sin sección en pantalla se queda la última, no la pose por defecto: entre la
    portada y la gama hay dos secciones opacas de por medio y el teléfono no se
    ve; devolverlo al centro ahí lo único que haría es gastar el amortiguado en
    un viaje que nadie mira, para tener que deshacerlo al llegar abajo.
  */
  const getPose = useCallback(() => winner.current?.pose.current ?? DEFAULT_POSE, [])

  /*
    Selecting a model has to reset the finish: finishes are per-model and a 16e
    has no "Naranja cósmico". Carrying the old finish id across would either
    crash the picker or silently paint the phone a colour you cannot buy.

    Un acabado pedido a mano se aplica aunque el modelo ya esté montado, y esa
    es justo la razón de que exista el argumento: a "La gama en 3D" se llega con
    el Pro Max ya en escena —lo pone el buceo, y antes el hero—, así que sin
    esto su tramo heredaría el color con el que venía y la petición de
    presentarlo en otro no llegaría a ejecutarse nunca.

    Sin acabado pedido y con el modelo ya montado no se toca nada, que es lo que
    mantiene vivo el selector del hero: volver a declarar el mismo teléfono
    —cosa que hacen el hero y el buceo cada vez que toman el escenario— no puede
    deshacer el color que el cliente acaba de elegir a mano.
  */
  const setModel = useCallback((next: Phone, finish?: Finish) => {
    setModelState((current) => {
      const same = current.id === next.id
      if (!same || finish) setFinish(finish ?? next.finishes[0])
      return same ? current : next
    })
  }, [])

  /* Choosing a model to buy also stages it, so the canvas agrees immediately. */
  const setSelection = useCallback(
    (next: Phone) => {
      setSelectionState(next)
      setModel(next)
    },
    [setModel],
  )

  const value = useMemo<StageContextValue>(
    () => ({
      model,
      finish,
      setModel,
      setFinish,
      selection,
      setSelection,
      drag,
      getPose,
      registry,
      activeScene,
      resolve,
    }),
    [model, finish, setModel, selection, setSelection, drag, getPose, activeScene, resolve],
  )

  return <StageContext.Provider value={value}>{children}</StageContext.Provider>
}

export function useStage() {
  const context = useContext(StageContext)
  if (!context) throw new Error('useStage debe usarse dentro de <StageProvider>')
  return context
}

/**
 * Hands a section control of the shared phone while that section is on screen.
 *
 * Returns the ref to spread onto the section's outermost element, whether this
 * section is the one currently holding the stage, and the pose itself. The pose
 * object may be rebuilt on every render without cost: it is read through a ref,
 * so the observer is never torn down and re-created just because the caller
 * inlined an object literal.
 *
 * `pose` es para las secciones que mueven el teléfono con el scroll. Escribir
 * en `pose.current` mueve el escenario sin pasar por un render, que es la única
 * forma de hacerlo por fotograma: la pose se lee desde el bucle de dibujo, no
 * desde el árbol. Quien lo haga tiene que derivar también el literal que pasa
 * aquí del mismo valor, o el siguiente render —un cambio de acabado, sin ir más
 * lejos— devolvería el teléfono a la pose de partida de golpe.
 */
export function useStageScene<T extends HTMLElement>(pose: StagePose) {
  const ref = useRef<T>(null)
  const { registry, resolve, activeScene } = useStage()
  const id = useId()

  const poseRef = useRef(pose)
  poseRef.current = pose

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const entry: SceneEntry = { ratio: 0, pose: poseRef }
    const map = registry.current
    map.set(id, entry)

    /*
      A ladder of thresholds rather than a single one: the resolver compares
      sections by how much of the viewport each holds, so it needs a usable
      ratio during the handover, not just a binary in/out.
    */
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) entry.ratio = record.intersectionRatio
        resolve()
      },
      { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] },
    )

    observer.observe(element)

    return () => {
      observer.disconnect()
      map.delete(id)
      resolve()
    }
  }, [id, registry, resolve])

  return { ref, isActive: activeScene === id, pose: poseRef }
}
