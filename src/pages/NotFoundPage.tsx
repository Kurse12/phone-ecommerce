import { Button } from '@/components/ui/Button'
import { ProductGrid } from '@/components/shop/ProductGrid'
import { bestSellers } from '@/lib/shop'

/**
 * El 404.
 *
 * Devuelve producto y no sólo una disculpa: quien llega aquí desde un enlace
 * roto o un modelo discontinuado sigue buscando un celular, y una rejilla con
 * los cuatro más vendidos es una salida mejor que un botón a la portada.
 */
export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
      <p className="tnum text-xs font-medium tracking-[0.18em] text-accent uppercase">Error 404</p>
      <h1 className="display-lg mt-4 max-w-[18ch]">Esta página no existe</h1>
      <p className="body-lg mt-5 text-ink-soft">
        O el enlace está mal, o el modelo ya no está en catálogo. Las dos cosas se arreglan igual:
        volviendo al catálogo, que tiene cuarenta y ocho celulares disponibles ahora mismo.
      </p>

      <div className="mt-9 flex flex-wrap gap-3">
        <Button to="/catalogo" withArrow>
          Ver el catálogo
        </Button>
        <Button to="/" variant="ghost">
          Volver a la portada
        </Button>
      </div>

      <section className="mt-24 border-t border-hairline pt-14">
        <h2 className="display-md">Mientras tanto, lo que más se vende</h2>
        <div className="mt-10">
          <ProductGrid phones={bestSellers(4)} />
        </div>
      </section>
    </div>
  )
}
