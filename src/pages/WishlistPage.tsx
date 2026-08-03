import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { ProductGrid } from '@/components/shop/ProductGrid'
import { Button } from '@/components/ui/Button'
import { useWishlist } from '@/lib/wishlist'
import { findPhone } from '@/lib/shop'
import type { Phone } from '@/lib/catalog'

export default function WishlistPage() {
  const { ids } = useWishlist()

  /*
    Se resuelven contra el catálogo en cada render en lugar de guardar el
    producto entero. Un favorito guardado hace tres meses tiene que enseñar el
    precio de hoy, no el de entonces.
  */
  const phones = ids
    .map((id) => findPhone(id))
    .filter((phone): phone is Phone => Boolean(phone))

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Favoritos' }]} />

      <h1 className="display-lg mt-8">Favoritos</h1>
      <p className="mt-3 text-sm text-ink-soft">
        {phones.length === 0
          ? 'Todavía no guardaste ninguno.'
          : `${phones.length} ${phones.length === 1 ? 'celular guardado' : 'celulares guardados'} en este navegador.`}
      </p>

      {phones.length === 0 ? (
        <div className="mt-10 flex flex-col items-start gap-5 rounded-[var(--radius-shell)] border border-hairline bg-surface px-8 py-14">
          <p className="body-lg text-ink-soft">
            El corazón de cada tarjeta guarda el celular acá para compararlo con calma. Se queda en
            este navegador, sin cuenta y sin mail.
          </p>
          <Button to="/catalogo" withArrow>
            Ver el catálogo
          </Button>
        </div>
      ) : (
        <div className="mt-12">
          <ProductGrid phones={phones} />
        </div>
      )}
    </div>
  )
}
