import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera, useGLTF } from '@react-three/drei'
import { useReducedMotion } from 'motion/react'
import { ACESFilmicToneMapping, Group, Vector3 } from 'three'
import { PhoneModel } from './PhoneModel'
import { useStage } from './stage'
import { DRACO_PATH, INITIAL_MODEL_3D, MODELS_3D } from '@/lib/models3d'

/** Exponential damping rate for pose handovers between sections. */
const POSE_LAMBDA = 2.6

/**
 * Cuánto retrocede el ángulo cuando entra un teléfono nuevo: una vuelta entera.
 *
 * El giro de presentación no es una animación aparte, es este empujón más el
 * amortiguado de abajo. Como el amortiguado es exponencial, la vuelta arranca
 * rápida y se va frenando hasta posarse en `pose.yaw`, que es exactamente la
 * curva que se espera de algo que gira y se detiene. Y al ser el mismo
 * mecanismo que ya resuelve los relevos entre secciones, un modelo que cambia a
 * mitad de giro no compite con nada: sigue desde donde iba.
 */
const ENTRY_TURN = Math.PI * 2

type RigProps = {
  reduceMotion: boolean
  onReady: () => void
}

function Rig({ reduceMotion, onReady }: RigProps) {
  const group = useRef<Group>(null)
  const { model, finish, getPose, drag } = useStage()

  /*
    The pose contribution is damped; drag is added on top undamped. Damping the
    whole rotation would put a lag between the finger and the phone, which is
    the one place on this page where 1:1 tracking is the entire point of the
    interaction.
  */
  const current = useRef({ yaw: 0, pitch: 0, x: 0, y: 0, zoom: 1, fx: 0, fy: 0, fz: 0 })

  /* Reutilizado cada fotograma: el bucle de dibujo no es sitio para reservar. */
  const anchor = useRef(new Vector3())

  /*
    Arma el giro de entrada. Va en un ref y no en un efecto porque el empujón
    tiene que aplicarse sobre el mismo objeto que lee el bucle de render, y en
    el mismo fotograma en el que el modelo nuevo aparece en escena.

    `null` es "todavía no se ha montado nada", y por eso el primer teléfono de
    la página también entra girando en lugar de aparecer ya colocado.
  */
  const presented = useRef<string | null>(null)

  useFrame((state, delta) => {
    if (!group.current) return

    const pose = getPose()
    const { viewport } = state
    const portrait = viewport.aspect < 1

    /*
      Poses are authored for a landscape viewport, where the phone sits beside
      the copy. In portrait there is no beside: the copy is full-bleed and the
      phone is behind all of it. So the offset collapses, the model shrinks, and
      it drops below centre to clear the top-aligned text. Sections that still
      overlap it after that carry a mobile-only scrim.

      Es un apaño con una sección en mente, y por eso `pose.portrait` puede
      sustituirlo campo a campo: una sección que ponga el teléfono arriba y el
      texto abajo necesita lo contrario de bajarlo, y con la regla única lo
      recibía igual.
    */
    const tall = pose.portrait
    const poseX = portrait ? (tall?.x ?? pose.x * 0.18) : pose.x
    const poseY = portrait ? (tall?.y ?? pose.y - 0.3) : pose.y
    const poseZoom = portrait ? (tall?.zoom ?? pose.zoom * 0.72) : pose.zoom

    const targetX = poseX * (viewport.width / 2)
    const targetY = poseY * (viewport.height / 2)
    const targetZoom = poseZoom * model.frameScale

    const step = reduceMotion ? 1 : 1 - Math.exp(-POSE_LAMBDA * delta)
    const c = current.current

    /*
      Un teléfono nuevo en escena entra girando. Bajo movimiento reducido no:
      ahí `step` vale 1 y el empujón se consumiría entero en un fotograma, que
      no es una vuelta sino un parpadeo.

      El empujón se resta del ángulo actual y no se escribe como valor absoluto.
      Restar una vuelta entera no cambia la orientación en pantalla —es el mismo
      ángulo módulo 2π—, así que nunca produce un salto, ni siquiera cuando el
      scrub de la lista cambia de modelo con el giro anterior a medias: ese caso
      simplemente añade otra vuelta al camino que quedaba.
    */
    if (presented.current !== model.id) {
      // Primer fotograma de la página: el ángulo todavía no está inicializado,
      // así que se parte de la pose para que la vuelta sea exactamente una.
      if (presented.current === null) c.yaw = pose.yaw
      presented.current = model.id
      if (!reduceMotion) c.yaw -= ENTRY_TURN
    }

    const focus = pose.focus

    c.yaw += (pose.yaw - c.yaw) * step
    c.pitch += (pose.pitch - c.pitch) * step
    c.x += (targetX - c.x) * step
    c.y += (targetY - c.y) * step
    c.zoom += (targetZoom - c.zoom) * step
    c.fx += ((focus ? focus[0] : 0) - c.fx) * step
    c.fy += ((focus ? focus[1] : 0) - c.fy) * step
    c.fz += ((focus ? focus[2] : 0) - c.fz) * step

    group.current.rotation.y = c.yaw + drag.rotY.get()
    group.current.rotation.x = c.pitch + drag.rotX.get()
    group.current.scale.setScalar(c.zoom)

    /*
      La pose coloca un punto del teléfono, no el teléfono entero, y ese punto
      es `focus`. Un hijo del grupo acaba en `posición + R·S·p`, así que para
      dejar `p` clavado en el destino hay que restar por dónde cae ya: se le
      aplica el mismo giro que acaba de escribirse arriba —el del propio grupo,
      leído tal cual, para que incluya el arrastre— y el mismo aumento.

      Con `focus` en el centro esto vale cero y el encuadre es el de siempre.
      Con `focus` en el módulo de cámara, el teléfono se desplaza para dejarlo
      quieto en el sitio mientras crece, que es lo que convierte un aumento en
      un acercamiento *a* algo.
    */
    const offset = anchor.current
      .set(c.fx, c.fy, c.fz)
      .applyEuler(group.current.rotation)
      .multiplyScalar(c.zoom)

    group.current.position.set(c.x - offset.x, c.y - offset.y, 0)
  })

  return (
    <group ref={group}>
      <PhoneModel
        model3d={model.model3d ?? '17-pro'}
        finish={finish}
        screenTint={model.screenTint}
        onReady={onReady}
      />
    </group>
  )
}

/**
 * Warms the models the lineup will need, once the browser is idle.
 *
 * The lineup swaps the GLB under a `<Suspense>` that has no fallback, so a model
 * that is not in the loader cache when its turn comes leaves the canvas empty
 * for as long as the download takes - in the middle of a pinned scroll, which is
 * the worst possible moment for the phone to vanish. Fetching them up front
 * instead would push a megabyte in front of the hero's first paint.
 *
 * `requestIdleCallback` is the compromise: nothing competes with the first
 * paint, and by the time anyone has scrolled to the lineup the cache is warm.
 */
function useIdlePreload() {
  useEffect(() => {
    const warm = () => {
      for (const asset of Object.values(MODELS_3D)) {
        if (asset.url !== MODELS_3D[INITIAL_MODEL_3D].url) useGLTF.preload(asset.url, DRACO_PATH)
      }
    }
    // Safari shipped requestIdleCallback only in 18.4; the timeout is the floor.
    if (typeof requestIdleCallback === 'function') {
      const handle = requestIdleCallback(warm, { timeout: 4000 })
      return () => cancelIdleCallback(handle)
    }
    const handle = setTimeout(warm, 2500)
    return () => clearTimeout(handle)
  }, [])
}

/**
 * The page's one WebGL surface: a fixed, non-interactive layer that every
 * section shares.
 *
 * It replaces the two independent canvases the single-product page used. A
 * catalogue that mounted a viewer per model would mean six canvases, six cloned
 * material graphs and six render loops competing for the same frame budget. One
 * canvas that sections *direct* costs the same as the old hero alone, and it
 * buys the thing the split viewers could never do: the phone stays the same
 * object across the whole scroll instead of being re-summoned per section.
 *
 * `pointer-events-none` is load-bearing. The canvas covers the viewport at all
 * times, so anything but transparent-to-input would swallow every click on the
 * page. The hero re-arms input on its own drag layer only.
 */
export default function GlobalStage() {
  const reduceMotion = useReducedMotion() ?? false
  const [ready, setReady] = useState(false)
  const handleReady = useCallback(() => setReady(true), [])
  useIdlePreload()

  /*
    `-z-10` y no `z-0`. El lienzo se monta dentro de `main`, que es quien crea el
    contexto de apilado, y ahí un hijo posicionado en z-0 se pinta *después* de
    cualquier hijo con z negativo. Con el lienzo en z-0, el velo de las secciones
    —que va en z-index -1, por debajo del texto de su propia sección— caía
    también por debajo del lienzo: en vertical el teléfono salía por encima del
    texto en lugar de atenuado detrás, y ni el hero ni la gama se podían leer.

    En negativo el orden queda como estaba escrito: lienzo, velo, contenido.
  */
  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
      {/*
        Sits behind the phone and doubles as its key-light bloom, so the model
        never reads as cut out of the background. Present before the GLB lands,
        which is why there is no separate loading skeleton: the light arrives
        first and the phone fades into it.
      */}
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_38%,rgb(232_93_47/0.07),transparent_70%)]" />

      <Canvas
        className={`transition-opacity duration-1000 ease-[var(--ease-out)] ${ready ? 'opacity-100' : 'opacity-0'}`}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <PerspectiveCamera makeDefault fov={32} position={[0, 0, 9.6]} />

        <Suspense fallback={null}>
          <Rig reduceMotion={reduceMotion} onReady={handleReady} />

          {/*
            Built from Lightformers rather than a preset HDRI. Presets fetch a
            several-megabyte .hdr from a CDN at runtime, which is both a network
            dependency and a visible pop-in. Lightformers render into a small
            cube map once (`frames={1}`) and cost nothing after that - and an
            aluminium body is almost entirely reflection, so the environment
            *is* the lighting here.

            The rig is deliberately *contrasty*. An earlier version was four
            broad soft boxes, and broad soft boxes are exactly what makes a
            metal render read as painted plastic: every point on the back panel
            integrates roughly the same amount of light, so the panel comes out
            one flat value. What sells machined aluminium is a small number of
            very bright, very narrow sources with darkness between them - the
            phone then carries a hard specular streak that slides as it turns,
            which is the only part of the lighting the eye actually reads.

            512 rather than 256: at 256 the narrow strips below blur into the
            gaps between them and the whole point is lost. It is a one-off
            render, so the extra resolution costs nothing per frame.
          */}
          <Environment resolution={512} frames={1}>
            {/* Key: broad, warm, high and to camera-left. Sets the base gradient. */}
            <Lightformer
              form="rect"
              intensity={3.4}
              color="#fff4ec"
              position={[-3.4, 2.6, 3.4]}
              scale={[6, 8, 1]}
              target={[0, 0, 0]}
            />
            {/*
              The two speculars. Narrow and blazing: these are the streaks that
              run down the back glass and light the chamfer on the rail. They
              are the single biggest reason the phone reads as a hard object.
            */}
            <Lightformer form="rect" intensity={13} position={[3.6, 1.2, 1.6]} scale={[0.32, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={8} position={[-2.6, -0.6, 2.6]} scale={[0.2, 6, 1]} target={[0, 0, 0]} />
            {/* Rim from behind, so the silhouette separates from the page. */}
            <Lightformer
              form="rect"
              intensity={6}
              color="#ffd9c2"
              position={[4.2, 0.5, -3.2]}
              scale={[1.2, 8, 1]}
              target={[0, 0, 0]}
            />
            {/* Fill: low and cool, so the shadow side does not go dead black. */}
            <Lightformer
              form="rect"
              intensity={1.3}
              color="#9fb0c6"
              position={[2.2, -3.2, 3.6]}
              scale={[6, 4, 1]}
              target={[0, 0, 0]}
            />
            {/* Top wash, keeps the glass front from reading as a flat grey slab. */}
            <Lightformer form="ring" intensity={2.2} position={[0, 5.5, 1]} scale={[5, 5, 1]} target={[0, 0, 0]} />
          </Environment>
        </Suspense>
      </Canvas>

      {/*
        Vignette over the canvas, under the content. The phone is behind body
        copy for most of the page and unmodified WebGL highlights land at the
        same luminance as the text sitting on them.
      */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_50%,transparent_35%,var(--color-canvas)_100%)] opacity-70" />

      {!ready && <span className="sr-only">Cargando la vista tridimensional del producto</span>}
    </div>
  )
}
