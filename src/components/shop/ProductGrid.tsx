import { ProductCard } from './ProductCard'
import type { Phone } from '@/lib/catalog'

type ProductGridProps = {
  phones: Phone[]
  /** Columnas en el ancho máximo. El catálogo va a 3, la portada a 4. */
  columns?: 3 | 4
  /** Reinicia el escalonado de entrada. Sin esto, la fila 5 entra un segundo tarde. */
  staggerWithin?: number
}

const COLUMNS: Record<3 | 4, string> = {
  3: 'grid-cols-2 md:grid-cols-3',
  4: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
}

export function ProductGrid({ phones, columns = 4, staggerWithin = 4 }: ProductGridProps) {
  return (
    <div className={['grid gap-x-5 gap-y-10 sm:gap-x-6', COLUMNS[columns]].join(' ')}>
      {phones.map((phone, index) => (
        // El escalonado se reinicia en cada fila: acumularlo a lo largo de una
        // rejilla de cuarenta y ocho tarjetas dejaría la última entrando tres
        // segundos después de que el usuario haya llegado a ella.
        <ProductCard key={phone.id} phone={phone} index={index % staggerWithin} />
      ))}
    </div>
  )
}
