/*
  Consultas sobre el catálogo.

  Vive aparte de `catalog.ts` para romper el ciclo de importación: los datos de
  producto necesitan los tipos y las escaleras de almacenamiento, así que este
  módulo es el que puede depender de los dos. Todo lo que la tienda pregunte al
  catálogo (filtrar, ordenar, contar facetas, buscar) se responde aquí, y las
  páginas se limitan a pintar el resultado.
*/

import {
  BRANDS,
  type Badge,
  type Form,
  type Os,
  type Phone,
  type Tier,
} from './catalog'
import { PHONES } from '@/data/phones'

export { PHONES }

export const findPhone = (id: string) => PHONES.find((phone) => phone.id === id)

/**
 * Los modelos que el escenario 3D puede representar.
 *
 * Uno por GLB servido, ni uno más. La lista salía antes de un booleano `has3d`
 * que llevaban ocho iPhone contra un único archivo, así que "La gama en 3D"
 * enseñaba el mismo teléfono ocho veces con ocho nombres distintos. Ahora la
 * marca es `model3d` y apunta a un archivo concreto: un producto sin modelo
 * propio se queda fuera de la sección en lugar de que lo suplante otro.
 *
 * El orden es el del catálogo, que va de lo más nuevo y caro hacia abajo, y es
 * el orden en el que la sección los recorre.
 */
export const STAGE_MODELS = PHONES.filter((phone) => phone.model3d)

export const phonesOfBrand = (brandId: string) => PHONES.filter((phone) => phone.brand === brandId)

const hasBadge = (phone: Phone, badge: Badge) => phone.badges.includes(badge)

/* ------------------------------------------------------- listas de portada */

/**
 * La selección de la casa. Escogida a mano y no derivada de una métrica: es
 * literalmente lo que la tienda quiere enseñar primero, y una lista curada que
 * finge ser un algoritmo es peor que una lista curada que lo admite.
 */
const FEATURED_IDS = [
  'iphone-17-pro',
  'galaxy-s25-ultra',
  'pixel-10-pro',
  'oneplus-13',
  'iphone-air',
  'xiaomi-15-ultra',
  'galaxy-z-flip7',
  'nothing-phone-3',
]

export const featuredPhones = () =>
  FEATURED_IDS.map((id) => findPhone(id)).filter((phone): phone is Phone => Boolean(phone))

export const bestSellers = (limit = 8) =>
  PHONES.filter((phone) => hasBadge(phone, 'mas-vendido'))
    .sort((a, b) => b.rating.count - a.rating.count)
    .slice(0, limit)

export const newArrivals = (limit = 6) =>
  PHONES.filter((phone) => hasBadge(phone, 'nuevo'))
    .sort((a, b) => b.year - a.year)
    .slice(0, limit)

export const deals = (limit = 8) =>
  PHONES.filter((phone) => Boolean(phone.listPrice))
    .sort((a, b) => (b.listPrice! - b.basePrice) - (a.listPrice! - a.basePrice))
    .slice(0, limit)

/**
 * Relacionados. Primero la misma marca y gama, después la misma gama de otra
 * marca. Nunca el propio teléfono, y nunca menos de cuatro: una fila de tres
 * tarjetas en una rejilla de cuatro columnas se lee como un fallo de carga.
 */
export const relatedTo = (phone: Phone, limit = 4) => {
  const rest = PHONES.filter((item) => item.id !== phone.id)
  const score = (item: Phone) =>
    (item.brand === phone.brand ? 2 : 0) +
    (item.tier === phone.tier ? 2 : 0) +
    (item.os === phone.os ? 1 : 0) +
    (Math.abs(item.basePrice - phone.basePrice) < 375_000 ? 1 : 0)
  return [...rest].sort((a, b) => score(b) - score(a)).slice(0, limit)
}

/* ------------------------------------------------------------- tramos de precio */

export type PriceBucket = {
  id: string
  label: string
  min: number
  max: number
}

/*
  Los identificadores van en miles de pesos ('450k-900k') y no en el importe
  entero: son parte de la URL del catálogo, y un `precio=450000-900000` que se
  comparte por WhatsApp se corta feo y no se lee de un vistazo.
*/
export const PRICE_BUCKETS: PriceBucket[] = [
  { id: 'hasta-450k', label: 'Hasta $450.000', min: 0, max: 450_000 },
  { id: '450k-900k', label: '$450.000 – $900.000', min: 450_000, max: 900_000 },
  { id: '900k-1350k', label: '$900.000 – $1.350.000', min: 900_000, max: 1_350_000 },
  { id: '1350k-1800k', label: '$1.350.000 – $1.800.000', min: 1_350_000, max: 1_800_000 },
  { id: 'mas-1800k', label: 'Más de $1.800.000', min: 1_800_000, max: Infinity },
]

/* ----------------------------------------------------------------- filtros */

export type SortId = 'relevancia' | 'precio-asc' | 'precio-desc' | 'nuevos' | 'valorados' | 'nombre'

export const SORTS: { id: SortId; label: string }[] = [
  { id: 'relevancia', label: 'Más relevantes' },
  { id: 'precio-asc', label: 'Precio: de menor a mayor' },
  { id: 'precio-desc', label: 'Precio: de mayor a menor' },
  { id: 'nuevos', label: 'Más nuevos' },
  { id: 'valorados', label: 'Mejor valorados' },
  { id: 'nombre', label: 'Nombre A-Z' },
]

export type Filters = {
  q: string
  brands: string[]
  os: Os[]
  tiers: Tier[]
  forms: Form[]
  price: string[]
  inStock: boolean
  onSale: boolean
  sort: SortId
}

export const EMPTY_FILTERS: Filters = {
  q: '',
  brands: [],
  os: [],
  tiers: [],
  forms: [],
  price: [],
  inStock: false,
  onSale: false,
  sort: 'relevancia',
}

/** Cuenta cuántas facetas hay activas. Alimenta el "Limpiar (3)" del panel. */
export const activeFilterCount = (filters: Filters) =>
  filters.brands.length +
  filters.os.length +
  filters.tiers.length +
  filters.forms.length +
  filters.price.length +
  (filters.inStock ? 1 : 0) +
  (filters.onSale ? 1 : 0) +
  (filters.q ? 1 : 0)

/* ------------------------------------------------------------- URL <-> estado */

const readList = (params: URLSearchParams, key: string) => {
  const raw = params.get(key)
  return raw ? raw.split(',').filter(Boolean) : []
}

/**
 * La URL es la única fuente de verdad del catálogo.
 *
 * No hay estado de filtros duplicado en React: el panel escribe en la query
 * string y la página lee de ella. Eso hace que compartir un enlace, recargar y
 * el botón "atrás" del navegador funcionen sin escribir una línea extra.
 */
export function filtersFromParams(params: URLSearchParams): Filters {
  const sort = params.get('orden') as SortId | null
  return {
    q: params.get('q') ?? '',
    brands: readList(params, 'marca'),
    os: readList(params, 'so') as Os[],
    tiers: readList(params, 'gama') as Tier[],
    forms: readList(params, 'formato') as Form[],
    price: readList(params, 'precio'),
    inStock: params.get('stock') === '1',
    onSale: params.get('oferta') === '1',
    sort: SORTS.some((option) => option.id === sort) ? (sort as SortId) : 'relevancia',
  }
}

export function paramsFromFilters(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()
  const write = (key: string, values: string[]) => {
    if (values.length) params.set(key, values.join(','))
  }
  if (filters.q) params.set('q', filters.q)
  write('marca', filters.brands)
  write('so', filters.os)
  write('gama', filters.tiers)
  write('formato', filters.forms)
  write('precio', filters.price)
  if (filters.inStock) params.set('stock', '1')
  if (filters.onSale) params.set('oferta', '1')
  if (filters.sort !== 'relevancia') params.set('orden', filters.sort)
  return params
}

/* --------------------------------------------------------------- búsqueda */

/**
 * Búsqueda por nombre, marca, resumen y ficha técnica.
 *
 * Sin índice y sin fuzzy a propósito: cuarenta y ocho productos caben de sobra
 * en un `filter` por fotograma, y un algoritmo tolerante a erratas sobre un
 * catálogo tan pequeño devuelve más ruido que aciertos.
 */
export function matchesQuery(phone: Phone, query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const brand = BRANDS.find((item) => item.id === phone.brand)?.name ?? ''
  const haystack = [
    phone.name,
    brand,
    phone.tagline,
    phone.summary,
    phone.specs.chip,
    phone.specs.camera,
    ...phone.highlights,
  ]
    .join(' ')
    .toLowerCase()
  return needle.split(/\s+/).every((token) => haystack.includes(token))
}

/* --------------------------------------------------------- filtrado y orden */

function inPriceBuckets(phone: Phone, bucketIds: string[]) {
  if (!bucketIds.length) return true
  return bucketIds.some((id) => {
    const bucket = PRICE_BUCKETS.find((item) => item.id === id)
    if (!bucket) return false
    return phone.basePrice >= bucket.min && phone.basePrice < bucket.max
  })
}

export function applyFilters(phones: Phone[], filters: Filters) {
  return phones.filter(
    (phone) =>
      matchesQuery(phone, filters.q) &&
      (!filters.brands.length || filters.brands.includes(phone.brand)) &&
      (!filters.os.length || filters.os.includes(phone.os)) &&
      (!filters.tiers.length || filters.tiers.includes(phone.tier)) &&
      (!filters.forms.length || filters.forms.includes(phone.form)) &&
      inPriceBuckets(phone, filters.price) &&
      (!filters.inStock || phone.stock > 0) &&
      (!filters.onSale || Boolean(phone.listPrice)),
  )
}

const TIER_WEIGHT: Record<Tier, number> = { insignia: 0, alta: 1, media: 2, entrada: 3 }

export function sortPhones(phones: Phone[], sort: SortId) {
  const list = [...phones]
  switch (sort) {
    case 'precio-asc':
      return list.sort((a, b) => a.basePrice - b.basePrice)
    case 'precio-desc':
      return list.sort((a, b) => b.basePrice - a.basePrice)
    case 'nuevos':
      return list.sort((a, b) => b.year - a.year || b.rating.count - a.rating.count)
    case 'valorados':
      return list.sort((a, b) => b.rating.score - a.rating.score || b.rating.count - a.rating.count)
    case 'nombre':
      return list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    case 'relevancia':
    default:
      /*
        "Relevancia" es una mezcla explícita: primero la gama, después cuánta
        gente lo ha valorado. Sin el segundo criterio el orden por defecto sería
        el del array de datos, que es curado pero no dice nada al cliente.
      */
      return list.sort(
        (a, b) => TIER_WEIGHT[a.tier] - TIER_WEIGHT[b.tier] || b.rating.count - a.rating.count,
      )
  }
}

/* ----------------------------------------------------------------- facetas */

export type FacetOption<T extends string = string> = {
  value: T
  label: string
  count: number
}

/**
 * Cuenta cada opción **como si esa dimensión no estuviera filtrada**.
 *
 * Es la diferencia entre un panel de filtros que se puede usar y uno que se
 * cierra sobre sí mismo: si al marcar "Apple" el contador de las demás marcas
 * cae a cero, marcar dos marcas a la vez se vuelve imposible.
 */
export function buildFacets(all: Phone[], filters: Filters) {
  const countBy = <T extends string>(
    key: keyof Filters,
    pick: (phone: Phone) => T,
    options: { value: T; label: string }[],
  ): FacetOption<T>[] => {
    const selected = filters[key] as string[]
    const pool = applyFilters(all, { ...filters, [key]: [] } as Filters)
    return options
      .map((option) => ({
        ...option,
        count: pool.filter((phone) => pick(phone) === option.value).length,
      }))
      /*
        Las opciones vacías se ocultan, salvo si están marcadas. Ocultar una
        opción marcada la deja imposible de desmarcar: cruza "Apple" con "hasta
        $450.000", los dos se quedan a cero, los dos desaparecen del panel y la
        única salida es el "Limpiar" general.
      */
      .filter((option) => option.count > 0 || selected.includes(option.value))
  }

  const brandOptions = BRANDS.map((brand) => ({ value: brand.id, label: brand.name }))

  const pricePool = applyFilters(all, { ...filters, price: [] })

  return {
    brands: countBy('brands', (phone) => phone.brand, brandOptions),
    os: countBy<Os>('os', (phone) => phone.os, [
      { value: 'ios', label: 'iOS' },
      { value: 'android', label: 'Android' },
    ]),
    tiers: countBy<Tier>('tiers', (phone) => phone.tier, [
      { value: 'insignia', label: 'Insignia' },
      { value: 'alta', label: 'Gama alta' },
      { value: 'media', label: 'Gama media' },
      { value: 'entrada', label: 'Entrada' },
    ]),
    forms: countBy<Form>('forms', (phone) => phone.form, [
      { value: 'barra', label: 'Barra' },
      { value: 'plegable-libro', label: 'Plegable libro' },
      { value: 'plegable-concha', label: 'Plegable concha' },
    ]),
    price: PRICE_BUCKETS.map((bucket) => ({
      value: bucket.id,
      label: bucket.label,
      count: pricePool.filter(
        (phone) => phone.basePrice >= bucket.min && phone.basePrice < bucket.max,
      ).length,
    })).filter((option) => option.count > 0 || filters.price.includes(option.value)),
  }
}

/* --------------------------------------------------- accesos de la portada */

/**
 * Los seis accesos de "¿Qué estás buscando?". Cada uno es una consulta real
 * sobre el catálogo, no una categoría inventada: el destino es el propio
 * catálogo con filtros puestos, así que nada puede quedarse vacío al cambiar
 * el stock.
 */
export const USE_CASES = [
  {
    id: 'insignia',
    title: 'Lo mejor de cada marca',
    blurb: 'Los seis o siete celulares que definen el año. Sin recortes en ninguna parte.',
    to: '/catalogo?gama=insignia',
  },
  {
    id: 'camara',
    title: 'Para sacar fotos',
    blurb: 'Teleobjetivos ópticos de verdad, sensores grandes y procesado que no inventa color.',
    to: '/catalogo?gama=insignia,alta&orden=valorados',
  },
  {
    id: 'bateria',
    title: 'Batería para dos días',
    blurb: 'Cinco mil quinientos miliamperios para arriba y carga rápida que se nota.',
    to: '/catalogo?gama=alta,media&orden=valorados',
  },
  {
    id: 'plegables',
    title: 'Plegables',
    blurb: 'Libro y concha. El formato ya está maduro y por fin se nota en el precio.',
    to: '/catalogo?formato=plegable-libro,plegable-concha',
  },
  {
    id: 'compactos',
    title: 'Menos de $900.000',
    blurb: 'La franja donde más se juega: AMOLED, 120 Hz y años de actualizaciones.',
    to: '/catalogo?precio=hasta-450k,450k-900k&orden=valorados',
  },
  {
    id: 'ofertas',
    title: 'Rebajados esta semana',
    blurb: 'Precio anterior visible y stock real. Cuando se acaban, se acaban.',
    to: '/catalogo?oferta=1',
  },
]
