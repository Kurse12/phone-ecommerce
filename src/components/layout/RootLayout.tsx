import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { CartDrawer } from '@/components/CartDrawer'
import { useLenis } from '@/lib/scroll'

/**
 * El armazón compartido: cabecera, contenido, pie y el cajón del carrito.
 *
 * El cajón vive aquí y no dentro de cada página porque tiene que sobrevivir a
 * la navegación: pulsar "Añadir" en una tarjeta del catálogo y que el cajón se
 * cerrara al cambiar de ruta sería exactamente el fallo que la propia
 * confirmación intenta evitar.
 */
export function RootLayout() {
  const { pathname } = useLocation()
  const lenis = useLenis()

  /*
    El navegador conserva la posición de scroll entre rutas en una aplicación de
    una sola página, así que ir de la mitad del catálogo a una ficha te deja a
    media ficha. La búsqueda es la excepción: el catálogo reescribe su propia
    query string al filtrar y saltar arriba en cada clic haría el panel
    inservible, por eso esto sólo escucha `pathname`.

    Con scroll suavizado el salto tiene que pasar por Lenis, que lleva su propia
    contabilidad de dónde está la página. Un `window.scrollTo` a secas mueve el
    documento por debajo de él y le deja creyendo que sigue a media página: la
    primera muesca de rueda en la ruta nueva devolvía el scroll de golpe a donde
    estaba en la anterior.

    Instantáneo en los dos caminos. Un desplazamiento suave de dos mil píxeles
    hasta arriba mientras llega la ruta nueva no es una transición, es la página
    vieja pasando a toda velocidad.
  */
  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, lenis])

  return (
    <>
      {/*
        El fondo de puntos; ver `dot-field`. Va fuera de `main` para quedar por
        debajo de él —y por tanto por debajo del lienzo 3D, que se monta dentro—
        y aflorar sólo donde la portada es transparente: la cabecera, el picado
        de cámara y la gama. Las secciones de producto de la propia portada lo
        tapan con `page-surface`.

        Sólo en la raíz, y por la misma razón por la que el escenario 3D sólo se
        monta ahí (ver `HomePage`): el patrón es la atmósfera de ese escenario,
        no el papel de la tienda. En el catálogo y en las fichas no hay nada
        detrás a lo que dar aire, y una trama bajo una rejilla de cincuenta
        modelos es ruido compitiendo con la foto de producto.
      */}
      {pathname === '/' && <div className="dot-field" aria-hidden />}

      <SiteHeader />

      <main id="contenido" className="relative z-10 w-full max-w-full overflow-x-clip">
        <Outlet />
      </main>

      <SiteFooter />
      <CartDrawer />

      <div className="grain-overlay" aria-hidden />
    </>
  )
}
