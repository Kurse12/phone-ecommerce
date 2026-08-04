import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { RootLayout } from './components/layout/RootLayout'
import { CartProvider } from './lib/cart'
import { WishlistProvider } from './lib/wishlist'
import { SmoothScrollProvider } from './lib/scroll'
import { StageProvider } from './three/stage'
import HomePage from './pages/HomePage'

/*
  Sólo la portada va en el paquete de entrada. Es la única ruta que se abre en
  frío desde fuera del sitio, y es también la que arrastra el escenario 3D; el
  resto de la tienda se descarga al navegar, que es exactamente cuando importa
  y no antes.
*/
const CatalogPage = lazy(() => import('./pages/CatalogPage'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const BrandsPage = lazy(() => import('./pages/BrandsPage'))
const TradeInPage = lazy(() => import('./pages/TradeInPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const OrderPage = lazy(() => import('./pages/OrderPage'))
const WishlistPage = lazy(() => import('./pages/WishlistPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const TrackOrderPage = lazy(() => import('./pages/TrackOrderPage'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

/*
  Reserva la altura de una pantalla mientras llega el trozo de la ruta. Sin
  ella el pie sube hasta debajo de la cabecera y vuelve a bajar de golpe, que
  es la forma más visible de que una navegación instantánea parezca un fallo.
*/
const PageFallback = () => <div className="min-h-[70vh]" aria-hidden />

export default function App() {
  return (
    /*
      El scroll suavizado va por fuera de todo: lo consumen el armazón —que
      reposiciona en cada navegación—, los paneles modales que tienen que
      congelarlo y la gama, que le cede el gobierno del scroll a GSAP.
    */
    <SmoothScrollProvider>
      <CartProvider>
        <WishlistProvider>
          <StageProvider>
            <Routes>
              <Route element={<RootLayout />}>
                <Route index element={<HomePage />} />
                <Route
                  path="catalogo"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <CatalogPage />
                    </Suspense>
                  }
                />
                <Route
                  path="telefono/:slug"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <ProductPage />
                    </Suspense>
                  }
                />
                <Route
                  path="marcas"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <BrandsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="plan-canje"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <TradeInPage />
                    </Suspense>
                  }
                />
                <Route
                  path="carrito"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <CartPage />
                    </Suspense>
                  }
                />
                <Route
                  path="checkout"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <CheckoutPage />
                    </Suspense>
                  }
                />
                <Route
                  path="pedido/:code"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <OrderPage />
                    </Suspense>
                  }
                />
                <Route
                  path="favoritos"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <WishlistPage />
                    </Suspense>
                  }
                />
                <Route
                  path="cuenta"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <AccountPage />
                    </Suspense>
                  }
                />
                <Route
                  path="seguimiento"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <TrackOrderPage />
                    </Suspense>
                  }
                />
                {/*
                  Las páginas de contenido comparten plantilla y se distinguen por
                  el slug. Se enumeran una a una en lugar de usar un `:topic` en
                  la raíz: un comodín ahí se tragaría cualquier URL desconocida y
                  la ruta 404 no llegaría a evaluarse nunca.
                */}
                {['ayuda/:topic', 'nosotros', 'guia', 'contacto'].map((path) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <InfoPage />
                      </Suspense>
                    }
                  />
                ))}
                <Route
                  path="*"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <NotFoundPage />
                    </Suspense>
                  }
                />
              </Route>
            </Routes>
          </StageProvider>
        </WishlistProvider>
      </CartProvider>
    </SmoothScrollProvider>
  )
}
