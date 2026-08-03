import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { CartDrawer } from '@/components/CartDrawer'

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

  /*
    El navegador conserva la posición de scroll entre rutas en una aplicación de
    una sola página, así que ir de la mitad del catálogo a una ficha te deja a
    media ficha. La búsqueda es la excepción: el catálogo reescribe su propia
    query string al filtrar y saltar arriba en cada clic haría el panel
    inservible, por eso esto sólo escucha `pathname`.
  */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <>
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
