import { Suspense, lazy } from 'react'
import { Hero } from '@/components/home/Hero'
import { CameraDive } from '@/components/home/CameraDive'
import { CategorySplit } from '@/components/home/CategorySplit'
import { UseCases } from '@/components/home/UseCases'
import { TradeIn } from '@/components/home/TradeIn'
import { BrandMarquee } from '@/components/home/BrandMarquee'
import { PaymentStrip } from '@/components/PaymentStrip'
import { Service } from '@/components/Service'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ProductGrid } from '@/components/shop/ProductGrid'
import { bestSellers, deals, featuredPhones, newArrivals } from '@/lib/shop'

/*
  three + drei + los cargadores suman cerca de un megabyte antes siquiera de
  pedir el modelo. Separarlos deja que el titular y la llamada a la acción se
  pinten de inmediato en lugar de esperar detrás de un renderizador que la
  primera pintura no necesita. No hay fallback porque el escenario es una capa
  de fondo: hasta que resuelve, la página es simplemente la página, sin ningún
  hueco donde va a aterrizar.
*/
const GlobalStage = lazy(() => import('@/three/GlobalStage'))

/*
  Mantiene GSAP + ScrollTrigger fuera del paquete de entrada. La gama es la
  única sección que se ancla y está por debajo del pliegue.
*/
const AppleLineup = lazy(() =>
  import('@/components/home/AppleLineup').then((m) => ({ default: m.AppleLineup })),
)

/**
 * La portada.
 *
 * Es la única ruta que monta el escenario 3D. El resto de la tienda —catálogo,
 * fichas, checkout— es HTML y SVG: un lienzo WebGL fijo detrás de un panel de
 * filtros no aporta nada y sí cuesta batería en cada scroll.
 */
export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <GlobalStage />
      </Suspense>

      <Hero />
      <CategorySplit />

      <section className="page-surface relative px-5 py-24 md:px-8">
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Selección de la casa"
            title="Lo que estamos recomendando ahora"
            description="Ocho celulares entre las doce marcas. Elegidos a mano, no por margen: son los que le recomendaríamos a alguien que pregunta en el mostrador."
            action={{ to: '/catalogo', label: 'Ver catálogo' }}
          />
          <div className="mt-14">
            <ProductGrid phones={featuredPhones()} />
          </div>
        </div>
      </section>

      {/*
        El paso de una a otra: el teléfono compartido se acerca hasta meterse
        por la lente y sale ya montado en la gama. Va aquí y no dentro de
        `AppleLineup` porque el trayecto pertenece a las dos secciones, y porque
        montarlo aparte lo mantiene fuera del paquete de GSAP.
      */}
      <CameraDive />

      <Suspense fallback={<div className="min-h-[100dvh]" aria-hidden />}>
        <AppleLineup />
      </Suspense>

      <UseCases />

      <section className="page-surface relative px-5 py-24 md:px-8">
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Los que más se venden"
            title="Difícil equivocarse"
            description="Elegidos por miles de clientes antes que vos. No son los más raros, son los que funcionan."
            action={{ to: '/catalogo?orden=valorados', label: 'Ver todos' }}
          />
          <div className="mt-14">
            <ProductGrid phones={bestSellers(8)} />
          </div>
        </div>
      </section>

      <TradeIn />

      <section className="page-surface relative px-5 py-24 md:px-8">
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Rebajados esta semana"
            title="Con el precio anterior a la vista"
            description="Sin precios tachados inventados: el importe de arriba es el que tenía el celular en esta misma tienda hace un mes."
            action={{ to: '/catalogo?oferta=1', label: 'Ver ofertas' }}
          />
          <div className="mt-14">
            <ProductGrid phones={deals(4)} />
          </div>
        </div>
      </section>

      <section className="page-surface relative px-5 pb-24 md:px-8">
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Recién llegados"
            title="Últimos ingresos"
            action={{ to: '/catalogo?orden=nuevos', label: 'Ver novedades' }}
          />
          <div className="mt-14">
            <ProductGrid phones={newArrivals(4)} />
          </div>
        </div>
      </section>

      <BrandMarquee />
      <PaymentStrip />
      <Service />
    </>
  )
}
