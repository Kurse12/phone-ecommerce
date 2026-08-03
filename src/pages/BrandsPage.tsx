import { Link } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { DeviceShot } from '@/components/shop/DeviceShot'
import { Reveal } from '@/components/ui/Reveal'
import { BRANDS, pesos } from '@/lib/catalog'
import { phonesOfBrand } from '@/lib/shop'

export default function BrandsPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Marcas' }]} />

      <header className="mt-8 border-b border-hairline pb-10">
        <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">Marcas</p>
        <h1 className="display-lg mt-4 max-w-[18ch]">Doce fabricantes, una sola garantía</h1>
        <p className="body-lg mt-5 text-ink-soft">
          Distribuimos con garantía oficial en el país para las doce. Cada ficha lleva el origen y
          lo que esa casa hace mejor que las demás, que es lo que de verdad diferencia a una
          de otra cuando las especificaciones se parecen tanto.
        </p>
      </header>

      <ul className="mt-12 grid gap-5 md:grid-cols-2">
        {BRANDS.map((brand, index) => {
          const phones = phonesOfBrand(brand.id)
          // Sirve de portada de la tarjeta: el más caro es siempre el modelo que
          // define a la marca, y el que la gente reconoce.
          const flagship = [...phones].sort((a, b) => b.basePrice - a.basePrice)[0]
          const cheapest = Math.min(...phones.map((phone) => phone.basePrice))

          return (
            <Reveal as="li" key={brand.id} index={index % 2}>
              <Link
                to={`/catalogo?marca=${brand.id}`}
                className="group relative flex h-full gap-6 overflow-hidden rounded-[var(--radius-shell)] border border-hairline bg-surface p-6 transition-colors duration-300 ease-[var(--ease-out)] hover:border-hairline-strong"
              >
                <div
                  className="absolute inset-0 opacity-25 transition-opacity duration-500 group-hover:opacity-40"
                  style={{
                    background: `radial-gradient(70% 90% at 88% 12%, ${brand.accent}55 0%, transparent 70%)`,
                  }}
                  aria-hidden
                />

                <div className="relative min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="display-md">{brand.name}</h2>
                    <span className="tnum shrink-0 text-xs text-ink-muted">
                      {phones.length} {phones.length === 1 ? 'modelo' : 'modelos'}
                    </span>
                  </div>

                  <p className="mt-1 text-[0.6875rem] tracking-[0.14em] text-ink-muted uppercase">
                    {brand.country}
                  </p>

                  <p className="mt-4 text-sm leading-relaxed text-ink-soft">{brand.blurb}</p>

                  <p className="tnum mt-5 text-sm text-ink-soft">Desde {pesos.format(cheapest)}</p>

                  <span className="mt-4 inline-flex items-center gap-2 text-xs font-medium tracking-[0.12em] uppercase">
                    Ver la selección
                    <ArrowRight
                      size={13}
                      weight="bold"
                      aria-hidden
                      className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
                    />
                  </span>
                </div>

                {flagship && (
                  <DeviceShot
                    phone={flagship}
                    shadow={false}
                    className="relative hidden h-40 w-auto shrink-0 self-center transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-1 sm:block"
                  />
                )}
              </Link>
            </Reveal>
          )
        })}
      </ul>
    </div>
  )
}
