import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import Lenis from 'lenis'
import { useReducedMotion } from 'motion/react'
import 'lenis/dist/lenis.css'

/**
 * Cuánto se acerca el scroll a su destino en cada fotograma.
 *
 * Es amortiguado exponencial y no una animación con duración, que es la otra
 * forma que Lenis ofrece de hacer esto. La diferencia se nota justo donde más
 * se usa: rodando la rueda sin parar. Con duración, cada muesca abre su propia
 * animación y la siguiente reemplaza a la anterior a medias, así que el scroll
 * avanza a tirones que se pisan; con `lerp` hay una única posición perseguida
 * que las muescas van empujando más lejos, y el resultado es continuo por
 * construcción.
 *
 * Es el mismo criterio con el que persigue la pose el rig del escenario, y no
 * por casualidad: en las dos secciones que atan el teléfono al scroll, los dos
 * amortiguados corren a la vez y con la misma forma.
 *
 * 0,12 son unos cinco fotogramas hasta la mitad del recorrido. Por debajo el
 * suavizado no se percibe y sólo queda el retraso; por encima —0,05 y menos, que
 * es lo que llevan los sitios de portfolio— la página se despega del dedo y
 * buscar un producto en el catálogo se vuelve nadar.
 */
const LERP = 0.12

const LenisContext = createContext<Lenis | null>(null)

/**
 * La instancia viva, o `null` si no hay suavizado.
 *
 * `null` es un estado normal y no un fallo: con movimiento reducido no se monta
 * nada. Todo lo que consume esto tiene que traer su camino nativo para ese caso,
 * que además es el que sigue funcionando si un día se quita el proveedor.
 */
export const useLenis = () => useContext(LenisContext)

/**
 * El scroll suavizado de toda la tienda.
 *
 * Lenis intercepta la rueda y escribe él la posición del documento fotograma a
 * fotograma, persiguiendo el destino en lugar de saltar a él. Es scroll de
 * verdad —mueve `scrollY`, no traslada un contenedor—, y eso es lo que hace que
 * el resto de la tienda no se entere: `position: sticky`, los observadores de
 * intersección de los `Reveal`, el `useScroll` del buceo por la cámara y el
 * anclado de la gama siguen leyendo lo que siempre leyeron.
 *
 * Sólo la rueda. El táctil se queda nativo, que es el ajuste que separa un
 * scroll suave de uno que estorba: en el teléfono el sistema ya trae inercia,
 * rebote en los extremos y el gesto que esconde la barra de direcciones, y
 * suplantar los tres a la vez cuesta las tres cosas para no aportar ninguna.
 *
 * Con movimiento reducido no se monta. No es una preferencia decorativa que se
 * pueda atenuar: el suavizado es exactamente movimiento que el usuario no pidió,
 * y aquí desmontarlo devuelve el scroll del navegador entero.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion()
  const [lenis, setLenis] = useState<Lenis | null>(null)

  useEffect(() => {
    if (reduceMotion) return

    /*
      Un panel con scroll propio se queda con la rueda mientras el puntero esté
      encima si lleva `data-lenis-prevent` en el marcado. Lenis lo reconoce solo
      —no hace falta declararlo aquí— y va en el panel y no en una lista de
      selectores en este archivo porque quien lo necesita es quien tiene que
      decirlo, al lado del `overflow` que lo hace necesario.
    */
    const instance = new Lenis({
      lerp: LERP,
      /*
        El táctil, entero al navegador. Ver arriba.
      */
      syncTouch: false,
      /*
        Los enlaces de ancla los atiende Lenis. Sin esto, `#gama` en la portada
        salta de golpe: la hoja de estilos de Lenis apaga `scroll-behavior`
        —tiene que hacerlo, o el suavizado del navegador y el suyo se pelean por
        la misma posición— y con ella se va el desplazamiento suave que el CSS
        daba gratis a las anclas.
      */
      anchors: true,
      autoRaf: true,
    })

    setLenis(instance)

    return () => {
      instance.destroy()
      setLenis(null)
    }
  }, [reduceMotion])

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
}

/**
 * Congela el scroll de la página mientras haya un panel modal encima.
 *
 * Son dos candados porque hay dos formas de mover la página. `overflow` tapa el
 * scroll nativo —la barra de desplazamiento, las flechas, el teclado— y `stop()`
 * tapa el de Lenis, que no pasa por ninguno de esos caminos. Con sólo el
 * primero, Lenis sigue integrando rueda contra un documento que ya no se mueve y
 * al cerrar el panel la página salta a la posición fantasma que estuvo
 * acumulando; con sólo el segundo, la página de detrás se sigue desplazando con
 * la barra.
 */
export function useScrollLock(active: boolean) {
  const lenis = useLenis()

  useEffect(() => {
    if (!active) return

    lenis?.stop()
    document.body.style.overflow = 'hidden'

    return () => {
      lenis?.start()
      document.body.style.overflow = ''
    }
  }, [active, lenis])
}
