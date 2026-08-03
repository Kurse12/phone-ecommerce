import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, Heart, Minus, Plus, SealCheck, ShieldCheck, Truck } from '@phosphor-icons/react'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { DeviceShot } from '@/components/shop/DeviceShot'
import { ProductGrid } from '@/components/shop/ProductGrid'
import { Stars } from '@/components/ui/Stars'
import { BadgeTag, Tag } from '@/components/ui/Tag'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { findPhone, relatedTo } from '@/lib/shop'
import {
  FORM_LABEL,
  OS_LABEL,
  TIER_LABEL,
  brandName,
  discountOf,
  pesos,
  pesosConCentavos,
  findBrand,
  monthlyOf,
  priceOf,
} from '@/lib/catalog'
import { useCart } from '@/lib/cart'
import { useWishlist } from '@/lib/wishlist'
import { easeOut, springMove } from '@/lib/motion'

/** Umbral a partir del cual la ficha avisa de que quedan pocas unidades. */
const LOW_STOCK = 10

export default function ProductPage() {
  const { slug } = useParams()
  const reduceMotion = useReducedMotion()
  const phone = slug ? findPhone(slug) : undefined

  const { add } = useCart()
  const wishlist = useWishlist()

  const [finishId, setFinishId] = useState<string | null>(null)
  const [variantId, setVariantId] = useState<string | null>(null)
  const [face, setFace] = useState<'back' | 'front'>('back')
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  /*
    La selección se reinicia al cambiar de producto. Sin esto, ir de un iPhone
    con acabado "naranja cósmico" a un Galaxy dejaría un identificador de
    acabado que ese modelo no tiene, y la ficha caería al primero sin avisar de
    que la elección se perdió.
  */
  useEffect(() => {
    setFinishId(null)
    setVariantId(null)
    setQuantity(1)
    setFace('back')
  }, [slug])

  /* La confirmación de "agregado" se apaga sola. */
  useEffect(() => {
    if (!added) return
    const timer = window.setTimeout(() => setAdded(false), 2200)
    return () => window.clearTimeout(timer)
  }, [added])

  const finish = useMemo(
    () => phone?.finishes.find((item) => item.id === finishId) ?? phone?.finishes[0],
    [phone, finishId],
  )
  const variant = useMemo(
    () => phone?.variants.find((item) => item.id === variantId) ?? phone?.variants[0],
    [phone, variantId],
  )

  /* Una ruta de producto que no existe es un 404, no una ficha en blanco. */
  if (!phone || !finish || !variant) return <Navigate to="/404" replace />

  const brand = findBrand(phone.brand)
  const total = priceOf(phone, variant)
  const discount = discountOf(phone)
  const saved = wishlist.has(phone.id)

  const addToCart = () => {
    add(
      {
        key: `${phone.id}-${finish.id}-${variant.id}`,
        phoneId: phone.id,
        name: phone.name,
        brandName: brandName(phone.brand),
        finishName: finish.name,
        finishBody: finish.body,
        storage: variant.storage,
        ram: variant.ram,
        unitPrice: total,
      },
      quantity,
    )
    setAdded(true)
  }

  const specRows = [
    ['Pantalla', phone.specs.screen],
    ['Procesador', phone.specs.chip],
    ['Cámara', phone.specs.camera],
    ['Batería', phone.specs.battery],
    ['Carga', phone.specs.charge],
    ['Peso', phone.specs.weight],
    ['Materiales', phone.specs.material],
    ['Resistencia', phone.specs.water],
    ['Memoria', `${variant.ram} de RAM · ${variant.storage}`],
    ['Formato', FORM_LABEL[phone.form]],
    ['Sistema', OS_LABEL[phone.os]],
    ['Año', String(phone.year)],
  ]

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <Breadcrumbs
        items={[
          { label: 'Inicio', to: '/' },
          { label: 'Catálogo', to: '/catalogo' },
          { label: brand?.name ?? phone.brand, to: `/catalogo?marca=${phone.brand}` },
          { label: phone.name },
        ]}
      />

      <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-16">
        {/* ------------------------------------------------------- visual */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-[var(--radius-shell)] border border-hairline bg-surface">
            <div
              className="absolute inset-0 opacity-45 transition-[background] duration-500 ease-[var(--ease-out)]"
              style={{
                background: `radial-gradient(110% 80% at 50% 10%, ${finish.body}55 0%, transparent 70%)`,
              }}
              aria-hidden
            />

            {phone.badges.length > 0 && (
              <div className="absolute top-5 left-5 z-10 flex flex-col items-start gap-1.5">
                {phone.badges.map((badge) => (
                  <BadgeTag key={badge} badge={badge} />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => wishlist.toggle(phone.id)}
              aria-pressed={saved}
              className="absolute top-4 right-4 z-10 flex size-10 items-center justify-center rounded-full text-ink-soft transition-colors duration-200 hover:bg-white/8 hover:text-ink"
            >
              <Heart size={18} weight={saved ? 'fill' : 'regular'} className={saved ? 'text-accent' : ''} aria-hidden />
              <span className="sr-only">{saved ? 'Quitar de favoritos' : 'Guardar en favoritos'}</span>
            </button>

            {/*
              El cambio de cara y de acabado se cruza con blur en lugar de
              cortarse: son el mismo objeto girando, no dos imágenes distintas.
            */}
            <div className="relative flex aspect-square items-center justify-center p-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${finish.id}-${face}`}
                  className="flex size-full items-center justify-center"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.97, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02, filter: 'blur(6px)' }}
                  transition={{ duration: 0.28, ease: easeOut }}
                >
                  <DeviceShot phone={phone} finish={finish} face={face} className="size-full" />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="relative flex justify-center gap-2 pb-6">
              {(['back', 'front'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFace(option)}
                  aria-pressed={face === option}
                  className={[
                    'rounded-full border px-4 py-1.5 text-xs tracking-[0.08em] uppercase transition-colors duration-200',
                    face === option
                      ? 'border-hairline-strong bg-surface-2 text-ink'
                      : 'border-hairline text-ink-muted hover:text-ink-soft',
                  ].join(' ')}
                >
                  {option === 'back' ? 'Trasera' : 'Frontal'}
                </button>
              ))}
            </div>
          </div>

          {/* Nota honesta sobre la ilustración. Un cliente que gasta un millón y medio
              merece saber que lo que ve es un esquema y no una fotografía. */}
          <p className="mt-3 text-xs text-ink-muted">
            Ilustración esquemática generada a partir de la ficha técnica. Las proporciones y los
            acabados son los reales; el equipo que se envía es el original sellado.
          </p>
        </div>

        {/* ------------------------------------------------------- compra */}
        <div className="lg:col-span-6">
          <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase">
            {brandName(phone.brand)} · {TIER_LABEL[phone.tier]}
          </p>

          <h1 className="display-lg mt-3">{phone.name}</h1>
          <p className="mt-2 text-ink-soft">{phone.tagline}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Stars score={phone.rating.score} count={phone.rating.count} size={14} />
            <span className="text-sm text-ink-muted">
              {OS_LABEL[phone.os]} · {phone.year}
            </span>
          </div>

          <p className="body-lg mt-6 text-ink-soft">{phone.summary}</p>

          <ul className="mt-6 flex flex-wrap gap-2">
            {phone.highlights.map((item) => (
              <li key={item}>
                <Tag tone="outline">{item}</Tag>
              </li>
            ))}
          </ul>

          {/* ------------------------------------------------------ acabado */}
          <fieldset className="mt-10 border-t border-hairline pt-8">
            <legend className="text-sm text-ink-soft">
              Acabado: <span className="text-ink">{finish.name}</span>
            </legend>

            <div role="radiogroup" aria-label="Acabado" className="mt-4 flex flex-wrap gap-1">
              {phone.finishes.map((option) => {
                const active = option.id === finish.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={option.name}
                    onClick={() => setFinishId(option.id)}
                    // 44 px de área táctil aunque la muestra visible sea menor.
                    className="relative flex size-11 items-center justify-center rounded-full transition-transform duration-200 ease-[var(--ease-out)] active:scale-[0.94]"
                  >
                    {active && (
                      <motion.span
                        layoutId="product-finish-ring"
                        className="absolute inset-0 rounded-full border border-hairline-strong bg-white/6"
                        transition={reduceMotion ? { duration: 0 } : springMove}
                      />
                    )}
                    <span
                      aria-hidden
                      className="relative size-6 rounded-full shadow-[inset_0_1px_1px_rgb(255_255_255/0.35),inset_0_-1px_2px_rgb(0_0_0/0.45)]"
                      style={{ background: `linear-gradient(145deg, ${option.rail}, ${option.body})` }}
                    />
                  </button>
                )
              })}
            </div>
          </fieldset>

          {/* -------------------------------------------------- almacenamiento */}
          <fieldset className="mt-8 border-t border-hairline pt-8">
            <legend className="text-sm text-ink-soft">Memoria y almacenamiento</legend>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {phone.variants.map((option) => {
                const active = option.id === variant.id
                return (
                  <label
                    key={option.id}
                    className={[
                      'relative flex cursor-pointer flex-col gap-1 rounded-[var(--radius-control)] border p-4',
                      'transition-[border-color,background-color] duration-200 ease-[var(--ease-out)]',
                      active ? 'border-hairline-strong bg-surface-2' : 'border-hairline hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="variante"
                      value={option.id}
                      checked={active}
                      onChange={() => setVariantId(option.id)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between">
                      <span className="font-medium">{option.storage}</span>
                      {/* El estado lo lleva un icono, nunca sólo el color. */}
                      {active && (
                        <motion.span
                          layoutId="product-variant-check"
                          transition={reduceMotion ? { duration: 0 } : springMove}
                          className="flex size-5 items-center justify-center rounded-full bg-accent text-accent-ink"
                        >
                          <Check size={12} weight="bold" aria-hidden />
                        </motion.span>
                      )}
                    </span>
                    <span className="text-xs text-ink-muted">{option.ram} de RAM</span>
                    <span className="tnum mt-1 text-sm">{pesos.format(priceOf(phone, option))}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          {/* -------------------------------------------------------- precio */}
          <div className="mt-8 border-t border-hairline pt-8">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              {/*
                Cifras tabulares más una altura reservada: sin las dos cosas, el
                precio recoloca la fila entera cada vez que cambia la variante.
              */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={`${finish.id}-${variant.id}`}
                  className="display-md tnum"
                  initial={reduceMotion ? false : { opacity: 0, y: 8, filter: 'blur(3px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, filter: 'blur(3px)' }}
                  transition={{ duration: 0.22, ease: easeOut }}
                >
                  {pesos.format(total)}
                </motion.span>
              </AnimatePresence>

              {phone.listPrice && (
                <>
                  <s className="tnum text-ink-muted">{pesos.format(phone.listPrice + (total - phone.basePrice))}</s>
                  <Tag tone="accent">-{discount} %</Tag>
                </>
              )}
            </div>

            <p className="tnum mt-1 text-sm text-ink-muted">
              o {pesosConCentavos.format(monthlyOf(total))} por mes en 24 cuotas sin interés
            </p>

            <p className="mt-3 text-sm">
              {phone.stock === 0 ? (
                <span className="text-ink-muted">Sin stock ahora mismo</span>
              ) : phone.stock <= LOW_STOCK ? (
                <span className="text-accent">Quedan {phone.stock} unidades</span>
              ) : (
                <span className="text-ink-soft">En stock · sale hoy del depósito</span>
              )}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-full border border-hairline p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="Quitar una unidad"
                  className="flex size-9 items-center justify-center rounded-full transition-colors duration-200 hover:bg-white/6"
                >
                  <Minus size={13} weight="bold" aria-hidden />
                </button>
                <span className="tnum w-7 text-center text-sm">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.min(10, value + 1))}
                  aria-label="Agregar una unidad"
                  className="flex size-9 items-center justify-center rounded-full transition-colors duration-200 hover:bg-white/6"
                >
                  <Plus size={13} weight="bold" aria-hidden />
                </button>
              </div>

              <button
                type="button"
                onClick={addToCart}
                disabled={phone.stock === 0}
                className="flex flex-1 items-center justify-center rounded-full bg-accent px-6 py-3.5 font-medium text-accent-ink transition-[background-color,transform] duration-200 ease-[var(--ease-out)] hover:bg-[#f06a3b] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45"
              >
                {phone.stock === 0 ? 'Sin stock' : 'Agregar al carrito'}
              </button>
            </div>

            {/* `role="status"`: la confirmación tiene que anunciarse sola porque
                el foco se queda en el botón. */}
            <p role="status" className="mt-3 min-h-5 text-sm text-accent">
              {added && `Agregado: ${phone.name}, ${finish.name}, ${variant.storage}.`}
            </p>
          </div>

          <ul className="mt-6 flex flex-col gap-3 border-t border-hairline pt-6 text-sm text-ink-soft">
            <li className="flex items-center gap-3">
              <Truck size={17} className="shrink-0 text-ink-muted" aria-hidden />
              Envío gratis desde $450.000 · 24 a 48 h con envío express
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck size={17} className="shrink-0 text-ink-muted" aria-hidden />
              3 años de garantía con repuestos y mano de obra incluidos
            </li>
            <li className="flex items-center gap-3">
              <SealCheck size={17} className="shrink-0 text-ink-muted" aria-hidden />
              Sellado de fábrica, con factura y garantía oficial en el país
            </li>
          </ul>
        </div>
      </div>

      {/* ------------------------------------------------ ficha y descripción */}
      <section className="mt-24 grid gap-12 border-t border-hairline pt-16 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <h2 className="display-md">Sobre este celular</h2>
          <p className="body-lg mt-5 text-ink-soft">{phone.description}</p>

          {brand && (
            <div className="mt-10 rounded-[var(--radius-shell)] border border-hairline bg-surface p-6">
              <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase">
                Sobre {brand.name}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{brand.blurb}</p>
              <p className="mt-4 text-sm text-ink-muted">Origen: {brand.country}</p>
              <Link
                to={`/catalogo?marca=${brand.id}`}
                className="mt-4 inline-block text-xs font-medium tracking-[0.12em] text-accent uppercase"
              >
                Ver todo de {brand.name}
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <h2 className="display-md">Ficha técnica</h2>
          {/*
            Una tabla de definiciones y no una `<table>`: son pares de
            etiqueta y valor, no datos tabulados en dos ejes, y `<dl>` es lo que
            un lector de pantalla anuncia correctamente para eso.
          */}
          <dl className="mt-5 divide-y divide-hairline text-sm">
            {specRows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3">
                <dt className="shrink-0 text-ink-muted">{label}</dt>
                <dd className="text-right text-ink-soft">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------ relacionados */}
      <section className="mt-24 border-t border-hairline pt-16">
        <SectionHeading
          eyebrow="Te puede encajar"
          title="Celulares relacionados"
          action={{ to: '/catalogo', label: 'Ver catálogo' }}
        />
        <div className="mt-12">
          <ProductGrid phones={relatedTo(phone)} />
        </div>
      </section>
    </div>
  )
}
