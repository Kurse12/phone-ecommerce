import { Link } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react'
import { DeviceShot } from '@/components/shop/DeviceShot'
import { Reveal } from '@/components/ui/Reveal'
import { findPhone } from '@/lib/shop'
import type { Phone } from '@/lib/catalog'

const CATEGORIES = [
  {
    id: 'ios',
    eyebrow: 'Un fabricante, ocho modelos',
    title: 'iPhone',
    blurb:
      'Del 16e al 17 Pro Max, con todos los acabados y las tres escaleras de almacenamiento. Cinco años largos de actualizaciones y el mejor valor de reventa del mercado.',
    to: '/catalogo?so=ios',
    hero: 'iphone-17-pro',
    tint: '#c25a28',
  },
  {
    id: 'android',
    eyebrow: 'Once fabricantes, cuarenta modelos',
    title: 'Android',
    blurb:
      'Samsung, Google, Xiaomi, Honor, OnePlus, Nothing y cinco marcas más. Es donde están los plegables, los periscopios de 200 megapíxeles y la carga de 120 vatios.',
    to: '/catalogo?so=android',
    hero: 'galaxy-s25-ultra',
    tint: '#5b8dc9',
  },
]

/**
 * La bifurcación de la portada.
 *
 * Es la primera pregunta real de cualquier compra de celular y la única que
 * divide el catálogo por la mitad limpiamente. Ponerla arriba ahorra el paso
 * por el filtro a la mayoría de la gente, que llega sabiendo ya de qué lado
 * está.
 */
export function CategorySplit() {
  return (
    <section className="page-surface relative px-5 py-20 md:px-8">
      <div className="relative mx-auto grid max-w-7xl gap-5 md:grid-cols-2">
        {CATEGORIES.map((category, index) => {
          const phone = findPhone(category.hero) as Phone
          return (
            <Reveal key={category.id} index={index}>
              <Link
                to={category.to}
                className="group relative flex h-full min-h-[22rem] flex-col justify-end overflow-hidden rounded-[var(--radius-shell)] border border-hairline bg-surface p-8 transition-colors duration-300 ease-[var(--ease-out)] hover:border-hairline-strong"
              >
                <div
                  className="absolute inset-0 opacity-40 transition-opacity duration-500 ease-[var(--ease-out)] group-hover:opacity-60"
                  style={{
                    background: `radial-gradient(90% 70% at 78% 22%, ${category.tint}55 0%, transparent 70%)`,
                  }}
                  aria-hidden
                />

                {/*
                  El aparato se sale por arriba a propósito: recortado lee como
                  una imagen de fondo y no como una ficha de producto, que es lo
                  que corresponde a una tarjeta de categoría.
                */}
                <DeviceShot
                  phone={phone}
                  shadow={false}
                  className="pointer-events-none absolute -top-14 right-4 h-72 w-auto rotate-12 opacity-90 transition-transform duration-700 ease-[var(--ease-out)] group-hover:-translate-y-2 group-hover:rotate-6 sm:right-10 sm:h-80"
                />

                <div className="relative max-w-[26ch]">
                  <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink-muted uppercase">
                    {category.eyebrow}
                  </p>
                  <h3 className="display-lg mt-3">{category.title}</h3>
                  <p className="mt-4 text-sm leading-relaxed text-ink-soft">{category.blurb}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-xs font-medium tracking-[0.12em] uppercase">
                    Ver la selección
                    <ArrowRight
                      size={13}
                      weight="bold"
                      aria-hidden
                      className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
                    />
                  </span>
                </div>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}
