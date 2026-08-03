/*
  Tipos, marcas y selectores del catálogo.

  Los datos de producto viven en `src/data/phones.ts`; este módulo es la
  superficie pública: tipos, marcas, formato de precio, búsqueda, filtrado,
  orden y facetas. Todo lo que consulte la tienda pasa por aquí.

  NOTA DE REVISIÓN: precios, capacidades, valoraciones y stock son copy de
  demostración modelado sobre las gamas reales de cada fabricante. Sustituir por
  el feed del distribuidor antes de que esto vea un cliente.
*/

import type { Model3dId } from './models3d'

export type Os = 'ios' | 'android'

/** Gama comercial. Ordena el catálogo y alimenta el filtro de "gama". */
export type Tier = 'insignia' | 'alta' | 'media' | 'entrada'

export type Badge = 'nuevo' | 'oferta' | 'mas-vendido' | 'ultimas-unidades'

/**
 * Cómo se dibuja el módulo de cámara en `DeviceShot`.
 *
 * No es decoración: el módulo trasero es lo único que distingue de un vistazo
 * un Pixel de un Galaxy en una rejilla de cuarenta y ocho rectángulos
 * redondeados. Cada valor corresponde a una familia de diseño real.
 */
export type CameraLayout =
  | 'plateau' // barra horizontal a lo ancho (iPhone 17 Pro)
  | 'isla-2x2' // isla cuadrada con dos filas (iPhone 17 / 16)
  | 'pastilla' // píldora vertical de dos lentes (iPhone 16e, Nothing)
  | 'visor' // visera de lado a lado (Pixel)
  | 'sueltas' // lentes separadas sin isla (Galaxy S)
  | 'circulo' // isla circular grande (Xiaomi, Honor, OnePlus)
  | 'cuadrado' // isla cuadrada redondeada (Motorola, gama media)
  | 'plegable' // bisagra vertical marcada

/** Silueta del chasis. Cambia la proporción de la rejilla, no solo el color. */
export type Form = 'barra' | 'plegable-libro' | 'plegable-concha'

export type Finish = {
  id: string
  name: string
  /** Chasis trasero. En los modelos con GLB va al material "Material.004". */
  body: string
  /** Marco y meseta de cámara. Va a "Material.002" y "Rim_Buttons". */
  rail: string
  metalness: number
  roughness: number
}

export type Variant = {
  id: string
  storage: string
  ram: string
  /** Sobre `basePrice`. Mantiene una sola fuente de precio por modelo. */
  surcharge: number
}

export type Specs = {
  screen: string
  chip: string
  camera: string
  battery: string
  charge: string
  weight: string
  material: string
  water: string
}

export type Phone = {
  /** Slug. Es la URL: /telefono/<id>. */
  id: string
  brand: string
  name: string
  os: Os
  tier: Tier
  form: Form
  year: number
  /** Una línea. Va bajo el nombre en la ficha. */
  tagline: string
  /** Una frase. Es lo que se lee en la tarjeta y en los metadatos. */
  summary: string
  /** Dos o tres frases. La ficha es una decisión de compra, no un datasheet. */
  description: string
  /** Cuatro como máximo. Se pintan como chips bajo el resumen. */
  highlights: string[]
  specs: Specs
  screenInches: number
  /** Precio de la variante de entrada, en ARS. */
  basePrice: number
  /** Precio anterior tachado. Sólo si el modelo lleva la insignia "oferta". */
  listPrice?: number
  finishes: Finish[]
  variants: Variant[]
  rating: { score: number; count: number }
  stock: number
  badges: Badge[]
  camera: CameraLayout
  /**
   * Tamaño relativo en la rejilla y en el escenario 3D. La gama va de un Pro
   * Max a un compacto, y pintarlos todos iguales borra la única diferencia
   * física que el cliente puede ver.
   */
  frameScale: number
  /** Tinte de la pantalla apagada. Desplaza el reflejo con el acabado. */
  screenTint: string
  /**
   * El GLB con el que este producto se representa en el escenario 3D, si tiene
   * uno propio.
   *
   * Antes era un booleano y toda la gama de Apple lo llevaba puesto, porque sólo
   * había un modelo y los demás se pintaban encima cambiándole el color. Ahora
   * apunta a un archivo concreto de `models3d.ts`, y sólo lo lleva el producto
   * cuyo teléfono está realmente modelado: un cliente que abre "La gama en 3D"
   * para ver un 16e y se encuentra un 17 Pro naranja aprende que la sección
   * miente, y a partir de ahí no sirve para nada.
   *
   * El resto del catálogo se dibuja con `DeviceShot`, que no necesita ningún
   * asset.
   */
  model3d?: Model3dId
}

export type Brand = {
  id: string
  name: string
  country: string
  /** Dos frases para la página de marcas y para la ficha de producto. */
  blurb: string
  /** Se usa como acento de la tarjeta de marca. */
  accent: string
}

/* ------------------------------------------------------------------ marcas */

export const BRANDS: Brand[] = [
  {
    id: 'apple',
    name: 'Apple',
    country: 'Estados Unidos',
    blurb:
      'Integración total entre chip, sistema y cámara, y el soporte de software más largo del sector. Es la marca con mejor valor de reventa a tres años, con diferencia.',
    accent: '#c25a28',
  },
  {
    id: 'samsung',
    name: 'Samsung',
    country: 'Corea del Sur',
    blurb:
      'El catálogo más ancho del mercado: del plegable de tres millones al equipo de trescientos mil. Fabrica sus propios paneles, y se nota apenas ponés uno al sol.',
    accent: '#5b8dc9',
  },
  {
    id: 'google',
    name: 'Google',
    country: 'Estados Unidos',
    blurb:
      'Android tal y como lo diseña quien lo escribe, con siete años de actualizaciones garantizadas. La cámara sigue ganando por procesado, no por sensor.',
    accent: '#7fa8a2',
  },
  {
    id: 'xiaomi',
    name: 'Xiaomi',
    country: 'China',
    blurb:
      'La relación potencia-precio más agresiva que existe, sostenida durante una década. La línea Ultra, con óptica Leica, ya no compite en precio sino de igual a igual.',
    accent: '#d9772f',
  },
  {
    id: 'honor',
    name: 'Honor',
    country: 'China',
    blurb:
      'Independiente de Huawei desde 2020 y con acceso completo a los servicios de Google. Especialistas en baterías de silicio-carbono y en plegables muy finos.',
    accent: '#6f8fd0',
  },
  {
    id: 'motorola',
    name: 'Motorola',
    country: 'Estados Unidos',
    blurb:
      'Android limpio, casi sin capa, y el mejor plegable de concha del mercado. La gama media hace lo que promete sin pedir perdón por el precio.',
    accent: '#4f7fa8',
  },
  {
    id: 'oneplus',
    name: 'OnePlus',
    country: 'China',
    blurb:
      'Potencia bruta y carga rápida de verdad, sin los adornos que encarecen a la competencia. El terminal que compra quien ya sabe lo que quiere.',
    accent: '#c0483f',
  },
  {
    id: 'nothing',
    name: 'Nothing',
    country: 'Reino Unido',
    blurb:
      'La única marca joven que ha construido un lenguaje visual propio en lugar de copiar uno. Carcasa transparente, interfaz monocroma y cero bloatware.',
    accent: '#b8bcc0',
  },
  {
    id: 'oppo',
    name: 'Oppo',
    country: 'China',
    blurb:
      'Óptica Hasselblad y una obsesión por el grosor que ha dado los plegables más delgados que se pueden comprar. Acabados por encima de su precio.',
    accent: '#4a9d7e',
  },
  {
    id: 'vivo',
    name: 'vivo',
    country: 'China',
    blurb:
      'Colaboración con Zeiss y el mejor teleobjetivo de retrato del mercado Android. Poco conocida en Europa y bastante mejor de lo que su cuota sugiere.',
    accent: '#5f6fc4',
  },
  {
    id: 'realme',
    name: 'realme',
    country: 'China',
    blurb:
      'Especialistas en meter el procesador de gama alta del año en un cuerpo de gama media. Carga a 120 W en modelos que cuestan menos de ochocientos mil pesos.',
    accent: '#d4b23f',
  },
  {
    id: 'asus',
    name: 'Asus',
    country: 'Taiwán',
    blurb:
      'La marca que fabrica el teléfono de juego serio: refrigeración activa, gatillos y pantallas a 185 Hz. Nicho, caro y sin rival directo.',
    accent: '#8b6fd0',
  },
]

export const findBrand = (id: string) => BRANDS.find((brand) => brand.id === id)

/** Nunca devuelve undefined: los datos de producto ya validan la marca. */
export const brandName = (id: string) => findBrand(id)?.name ?? id

/* ---------------------------------------------------------------- etiquetas */

export const TIER_LABEL: Record<Tier, string> = {
  insignia: 'Insignia',
  alta: 'Gama alta',
  media: 'Gama media',
  entrada: 'Entrada',
}

export const OS_LABEL: Record<Os, string> = {
  ios: 'iOS',
  android: 'Android',
}

export const FORM_LABEL: Record<Form, string> = {
  barra: 'Barra',
  'plegable-libro': 'Plegable libro',
  'plegable-concha': 'Plegable concha',
}

export const BADGE_LABEL: Record<Badge, string> = {
  nuevo: 'Nuevo',
  oferta: 'Oferta',
  'mas-vendido': 'Más vendido',
  'ultimas-unidades': 'Últimas unidades',
}

/* ------------------------------------------------------- escaleras de RAM/almacenamiento */

/** Insignia: la escalera que usan Apple, Samsung Ultra y Pixel Pro. */
export const LADDER_FLAGSHIP: Variant[] = [
  { id: '256', storage: '256 GB', ram: '12 GB', surcharge: 0 },
  { id: '512', storage: '512 GB', ram: '12 GB', surcharge: 330000 },
  { id: '1tb', storage: '1 TB', ram: '16 GB', surcharge: 705000 },
]

export const LADDER_APPLE_PRO: Variant[] = [
  { id: '256', storage: '256 GB', ram: '12 GB', surcharge: 0 },
  { id: '512', storage: '512 GB', ram: '12 GB', surcharge: 375000 },
  { id: '1tb', storage: '1 TB', ram: '12 GB', surcharge: 750000 },
]

export const LADDER_APPLE_BASE: Variant[] = [
  { id: '128', storage: '128 GB', ram: '8 GB', surcharge: 0 },
  { id: '256', storage: '256 GB', ram: '8 GB', surcharge: 180000 },
  { id: '512', storage: '512 GB', ram: '8 GB', surcharge: 525000 },
]

export const LADDER_MID: Variant[] = [
  { id: '128', storage: '128 GB', ram: '8 GB', surcharge: 0 },
  { id: '256', storage: '256 GB', ram: '8 GB', surcharge: 90000 },
  { id: '512', storage: '512 GB', ram: '12 GB', surcharge: 240000 },
]

export const LADDER_ENTRY: Variant[] = [
  { id: '128', storage: '128 GB', ram: '6 GB', surcharge: 0 },
  { id: '256', storage: '256 GB', ram: '8 GB', surcharge: 75000 },
]

/* ----------------------------------------------------------------- precios */

/*
  Pesos argentinos, sin centavos.

  El importe medio del catálogo son siete cifras: los centavos ocupan sitio en
  cada tarjeta y no dicen nada a este nivel de precio. `es-AR` ya da el punto
  como separador de miles y el símbolo pegado al número ($1.993.500), que es
  como se escribe un precio en Argentina.
*/
export const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

/** Para importes chicos —envíos, cuotas— donde los centavos sí se leen. */
export const pesosConCentavos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
})

export const priceOf = (phone: Phone, variant: Variant) => phone.basePrice + variant.surcharge

/** 24 mensualidades, el plazo que se cita en toda la tienda. */
export const monthlyOf = (total: number) => total / 24

export const discountOf = (phone: Phone) =>
  phone.listPrice ? Math.round((1 - phone.basePrice / phone.listPrice) * 100) : 0

/* --------------------------------------------------------------- assets 3D */

/*
  Los GLB, sus nombres de material y el decodificador Draco viven en
  `models3d.ts`. Aquí sólo queda el enlace entre un producto y su modelo, que es
  el campo `model3d` del tipo `Phone`.
*/
