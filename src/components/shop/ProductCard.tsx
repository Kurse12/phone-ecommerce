import { Link } from 'react-router-dom'
import { Heart, Plus } from '@phosphor-icons/react'
import { DeviceShot } from './DeviceShot'
import { Stars } from '@/components/ui/Stars'
import { BadgeTag } from '@/components/ui/Tag'
import { Reveal } from '@/components/ui/Reveal'
import { TIER_LABEL, brandName, pesos, priceOf, type Phone } from '@/lib/catalog'
import { useCart } from '@/lib/cart'
import { useWishlist } from '@/lib/wishlist'

type ProductCardProps = {
  phone: Phone
  /** Posición en la secuencia de entrada. */
  index?: number
}

/**
 * La tarjeta de producto. Se usa igual en la portada, en el catálogo, en
 * favoritos y en los relacionados de la ficha, para que una fila de productos
 * signifique lo mismo esté donde esté.
 *
 * El nombre lleva un enlace estirado (`after:absolute after:inset-0`) que hace
 * clicable la tarjeta entera manteniendo un solo enlace en el árbol de
 * accesibilidad. Los dos botones que viven dentro —favorito y agregar— se
 * levantan por encima de esa capa; si no, quedarían tapados por el enlace y la
 * tarjeta tendría dos controles imposibles de pulsar.
 */
export function ProductCard({ phone, index = 0 }: ProductCardProps) {
  const { add } = useCart()
  const wishlist = useWishlist()
  const finish = phone.finishes[0]
  const variant = phone.variants[0]
  const saved = wishlist.has(phone.id)

  const quickAdd = () =>
    add({
      key: `${phone.id}-${finish.id}-${variant.id}`,
      phoneId: phone.id,
      name: phone.name,
      brandName: brandName(phone.brand),
      finishName: finish.name,
      finishBody: finish.body,
      storage: variant.storage,
      ram: variant.ram,
      unitPrice: priceOf(phone, variant),
    })

  return (
    <Reveal as="article" index={index} className="group relative flex flex-col">
      <div className="relative aspect-4/5 overflow-hidden rounded-[var(--radius-shell)] border border-hairline bg-surface transition-colors duration-300 ease-[var(--ease-out)] group-hover:border-hairline-strong">
        {/*
          El fondo toma el color del acabado a muy baja opacidad. Es lo que
          impide que una rejilla de cuarenta y ocho siluetas sobre el mismo gris
          se lea como una hoja de contactos.
        */}
        <div
          className="absolute inset-0 opacity-30 transition-opacity duration-500 ease-[var(--ease-out)] group-hover:opacity-45"
          style={{
            background: `radial-gradient(120% 90% at 50% 8%, ${finish.body}55 0%, transparent 68%)`,
          }}
          aria-hidden
        />

        <DeviceShot
          phone={phone}
          finish={finish}
          className="absolute inset-0 size-full p-9 transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.05]"
        />

        {phone.badges.length > 0 && (
          <div className="absolute top-4 left-4 flex flex-col items-start gap-1.5">
            {phone.badges.slice(0, 2).map((badge) => (
              <BadgeTag key={badge} badge={badge} />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => wishlist.toggle(phone.id)}
          aria-pressed={saved}
          aria-label={saved ? `Quitar ${phone.name} de favoritos` : `Guardar ${phone.name} en favoritos`}
          className="absolute top-3 right-3 z-20 flex size-9 items-center justify-center rounded-full text-ink-soft transition-colors duration-200 ease-[var(--ease-out)] hover:bg-white/8 hover:text-ink"
        >
          <Heart size={17} weight={saved ? 'fill' : 'regular'} className={saved ? 'text-accent' : ''} aria-hidden />
        </button>

        {/*
          Agregado rápido. Aparece al pasar el puntero en escritorio y está
          siempre visible en táctil, donde no hay hover que revelar nada.
        */}
        <button
          type="button"
          onClick={quickAdd}
          className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-center gap-2 rounded-full bg-canvas/85 py-2.5 text-xs font-medium tracking-[0.1em] uppercase backdrop-blur-md transition-[opacity,transform] duration-300 ease-[var(--ease-out)] group-hover:translate-y-0 group-hover:opacity-100 md:translate-y-2 md:opacity-0"
        >
          <Plus size={12} weight="bold" aria-hidden />
          Agregar
          <span className="sr-only">
            {phone.name} en {finish.name} y {variant.storage} al carrito
          </span>
        </button>
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
          {brandName(phone.brand)} · {TIER_LABEL[phone.tier]}
        </p>

        <h3 className="mt-1.5 text-[1.0625rem] font-medium tracking-tight">
          <Link to={`/telefono/${phone.id}`} className="after:absolute after:inset-0 after:content-['']">
            {phone.name}
          </Link>
        </h3>

        {/*
          Las pulgadas salen de `screenInches` y no de recortar `specs.screen`.
          Esa cadena lleva coma decimal —«6,9" AMOLED 120 Hz»—, así que
          partirla por la coma devolvía un «6» suelto en media rejilla.
        */}
        <p className="mt-1 text-sm text-ink-muted">
          {phone.screenInches.toLocaleString('es-AR')}" · {variant.storage}
        </p>

        <Stars score={phone.rating.score} count={phone.rating.count} className="mt-2.5" />

        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-xs text-ink-muted">desde</span>
          <span className="tnum text-[1.0625rem] font-medium">{pesos.format(phone.basePrice)}</span>
          {phone.listPrice && (
            <s className="tnum text-sm text-ink-muted decoration-ink-muted/60">
              {pesos.format(phone.listPrice)}
            </s>
          )}
        </div>
      </div>
    </Reveal>
  )
}
