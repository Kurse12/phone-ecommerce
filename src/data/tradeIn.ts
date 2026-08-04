/*
  Equipos que se toman en canje.

  No es el catálogo, y no puede serlo. Lo que la tienda vende son los modelos
  del año; lo que entra por canje es lo que la gente ya tiene en el bolsillo,
  que son terminales de dos a seis años. Cruzar las dos listas obligaría a
  inventar una tasación para un iPhone 17 Pro sellado —que nadie va a canjear—
  y a no tener ninguna para un iPhone 11, que es el que de verdad llega al
  mostrador.

  NOTA DE REVISIÓN: los importes son de demostración, trazados sobre la curva
  de reventa del mercado argentino. Sustituir por la tabla del tasador antes de
  que esto vea a un cliente.
*/

import type { Os } from '@/lib/catalog'

export type TradeInStorage = {
  id: string
  label: string
  /** Sobre `base`. Misma convención que las variantes del catálogo. */
  bonus: number
}

export type TradeInModel = {
  id: string
  /** Coincide con el id de `BRANDS`: la tasación reusa el nombre de marca. */
  brand: string
  name: string
  year: number
  os: Os
  /**
   * Tasación máxima: equipo impecable, con la capacidad de entrada, batería
   * por encima del 90 % y sin nada que declarar. Todo lo demás resta de aquí.
   */
  base: number
  storages: TradeInStorage[]
}

/* --------------------------------------------------- escaleras de capacidad */

/*
  Los saltos de capacidad valen bastante menos en canje que en la góndola: al
  revender, la memoria de más se recupera sólo en parte. Un 512 GB nuevo cuesta
  $525.000 más que el 128 y en canje suma $90.000, y esa distancia es real, no
  un error de tabla.
*/

const S_64: TradeInStorage[] = [
  { id: '64', label: '64 GB', bonus: 0 },
  { id: '128', label: '128 GB', bonus: 22_000 },
  { id: '256', label: '256 GB', bonus: 50_000 },
]

const S_128: TradeInStorage[] = [
  { id: '128', label: '128 GB', bonus: 0 },
  { id: '256', label: '256 GB', bonus: 35_000 },
  { id: '512', label: '512 GB', bonus: 90_000 },
]

const S_256: TradeInStorage[] = [
  { id: '256', label: '256 GB', bonus: 0 },
  { id: '512', label: '512 GB', bonus: 55_000 },
  { id: '1tb', label: '1 TB', bonus: 130_000 },
]

/* ------------------------------------------------------------------ modelos */

export const TRADE_IN_MODELS: TradeInModel[] = [
  /* Apple */
  { id: 'iphone-17-pro-max', brand: 'apple', name: 'iPhone 17 Pro Max', year: 2025, os: 'ios', base: 1_290_000, storages: S_256 },
  { id: 'iphone-17-pro', brand: 'apple', name: 'iPhone 17 Pro', year: 2025, os: 'ios', base: 1_150_000, storages: S_256 },
  { id: 'iphone-air', brand: 'apple', name: 'iPhone Air', year: 2025, os: 'ios', base: 980_000, storages: S_256 },
  { id: 'iphone-17', brand: 'apple', name: 'iPhone 17', year: 2025, os: 'ios', base: 860_000, storages: S_128 },
  { id: 'iphone-16e', brand: 'apple', name: 'iPhone 16e', year: 2025, os: 'ios', base: 520_000, storages: S_128 },
  { id: 'iphone-16-pro-max', brand: 'apple', name: 'iPhone 16 Pro Max', year: 2024, os: 'ios', base: 980_000, storages: S_256 },
  { id: 'iphone-16-pro', brand: 'apple', name: 'iPhone 16 Pro', year: 2024, os: 'ios', base: 870_000, storages: S_128 },
  { id: 'iphone-16', brand: 'apple', name: 'iPhone 16', year: 2024, os: 'ios', base: 660_000, storages: S_128 },
  { id: 'iphone-15-pro-max', brand: 'apple', name: 'iPhone 15 Pro Max', year: 2023, os: 'ios', base: 760_000, storages: S_256 },
  { id: 'iphone-15-pro', brand: 'apple', name: 'iPhone 15 Pro', year: 2023, os: 'ios', base: 670_000, storages: S_128 },
  { id: 'iphone-15', brand: 'apple', name: 'iPhone 15', year: 2023, os: 'ios', base: 540_000, storages: S_128 },
  { id: 'iphone-14-pro', brand: 'apple', name: 'iPhone 14 Pro', year: 2022, os: 'ios', base: 520_000, storages: S_128 },
  { id: 'iphone-14', brand: 'apple', name: 'iPhone 14', year: 2022, os: 'ios', base: 420_000, storages: S_128 },
  { id: 'iphone-13', brand: 'apple', name: 'iPhone 13', year: 2021, os: 'ios', base: 330_000, storages: S_128 },
  { id: 'iphone-12', brand: 'apple', name: 'iPhone 12', year: 2020, os: 'ios', base: 240_000, storages: S_64 },
  { id: 'iphone-11', brand: 'apple', name: 'iPhone 11', year: 2019, os: 'ios', base: 175_000, storages: S_64 },
  { id: 'iphone-se-2022', brand: 'apple', name: 'iPhone SE (2022)', year: 2022, os: 'ios', base: 165_000, storages: S_64 },

  /* Samsung */
  { id: 'galaxy-s25-ultra', brand: 'samsung', name: 'Galaxy S25 Ultra', year: 2025, os: 'android', base: 1_020_000, storages: S_256 },
  { id: 'galaxy-s25-plus', brand: 'samsung', name: 'Galaxy S25+', year: 2025, os: 'android', base: 780_000, storages: S_256 },
  { id: 'galaxy-s25', brand: 'samsung', name: 'Galaxy S25', year: 2025, os: 'android', base: 640_000, storages: S_128 },
  { id: 'galaxy-z-fold6', brand: 'samsung', name: 'Galaxy Z Fold6', year: 2024, os: 'android', base: 980_000, storages: S_256 },
  { id: 'galaxy-z-flip6', brand: 'samsung', name: 'Galaxy Z Flip6', year: 2024, os: 'android', base: 560_000, storages: S_256 },
  { id: 'galaxy-s24-ultra', brand: 'samsung', name: 'Galaxy S24 Ultra', year: 2024, os: 'android', base: 780_000, storages: S_256 },
  { id: 'galaxy-s24', brand: 'samsung', name: 'Galaxy S24', year: 2024, os: 'android', base: 500_000, storages: S_128 },
  { id: 'galaxy-s23-ultra', brand: 'samsung', name: 'Galaxy S23 Ultra', year: 2023, os: 'android', base: 570_000, storages: S_256 },
  { id: 'galaxy-s23', brand: 'samsung', name: 'Galaxy S23', year: 2023, os: 'android', base: 380_000, storages: S_128 },
  { id: 'galaxy-s22', brand: 'samsung', name: 'Galaxy S22', year: 2022, os: 'android', base: 265_000, storages: S_128 },
  { id: 'galaxy-s21', brand: 'samsung', name: 'Galaxy S21', year: 2021, os: 'android', base: 190_000, storages: S_128 },
  { id: 'galaxy-a55', brand: 'samsung', name: 'Galaxy A55', year: 2024, os: 'android', base: 235_000, storages: S_128 },
  { id: 'galaxy-a35', brand: 'samsung', name: 'Galaxy A35', year: 2024, os: 'android', base: 175_000, storages: S_128 },

  /* Google */
  { id: 'pixel-10-pro', brand: 'google', name: 'Pixel 10 Pro', year: 2025, os: 'android', base: 800_000, storages: S_128 },
  { id: 'pixel-10', brand: 'google', name: 'Pixel 10', year: 2025, os: 'android', base: 590_000, storages: S_128 },
  { id: 'pixel-9-pro', brand: 'google', name: 'Pixel 9 Pro', year: 2024, os: 'android', base: 620_000, storages: S_128 },
  { id: 'pixel-9', brand: 'google', name: 'Pixel 9', year: 2024, os: 'android', base: 460_000, storages: S_128 },
  { id: 'pixel-8', brand: 'google', name: 'Pixel 8', year: 2023, os: 'android', base: 330_000, storages: S_128 },
  { id: 'pixel-7', brand: 'google', name: 'Pixel 7', year: 2022, os: 'android', base: 220_000, storages: S_128 },

  /* Xiaomi */
  { id: 'xiaomi-14-ultra', brand: 'xiaomi', name: 'Xiaomi 14 Ultra', year: 2024, os: 'android', base: 620_000, storages: S_256 },
  { id: 'xiaomi-14', brand: 'xiaomi', name: 'Xiaomi 14', year: 2024, os: 'android', base: 430_000, storages: S_256 },
  { id: 'redmi-note-14-pro', brand: 'xiaomi', name: 'Redmi Note 14 Pro', year: 2025, os: 'android', base: 210_000, storages: S_128 },
  { id: 'poco-x6-pro', brand: 'xiaomi', name: 'Poco X6 Pro', year: 2024, os: 'android', base: 175_000, storages: S_256 },
  { id: 'redmi-note-13', brand: 'xiaomi', name: 'Redmi Note 13', year: 2024, os: 'android', base: 140_000, storages: S_128 },

  /* Resto */
  { id: 'motorola-razr-50-ultra', brand: 'motorola', name: 'Motorola Razr 50 Ultra', year: 2024, os: 'android', base: 470_000, storages: S_256 },
  { id: 'motorola-edge-50-pro', brand: 'motorola', name: 'Motorola Edge 50 Pro', year: 2024, os: 'android', base: 250_000, storages: S_256 },
  { id: 'moto-g84', brand: 'motorola', name: 'Moto G84', year: 2023, os: 'android', base: 130_000, storages: S_128 },
  { id: 'oneplus-12', brand: 'oneplus', name: 'OnePlus 12', year: 2024, os: 'android', base: 480_000, storages: S_256 },
  { id: 'oneplus-nord-4', brand: 'oneplus', name: 'OnePlus Nord 4', year: 2024, os: 'android', base: 230_000, storages: S_128 },
  { id: 'honor-magic6-pro', brand: 'honor', name: 'Honor Magic6 Pro', year: 2024, os: 'android', base: 520_000, storages: S_256 },
  { id: 'honor-200', brand: 'honor', name: 'Honor 200', year: 2024, os: 'android', base: 280_000, storages: S_256 },
  { id: 'nothing-phone-2', brand: 'nothing', name: 'Nothing Phone (2)', year: 2023, os: 'android', base: 290_000, storages: S_128 },
  { id: 'nothing-phone-2a', brand: 'nothing', name: 'Nothing Phone (2a)', year: 2024, os: 'android', base: 200_000, storages: S_128 },
  { id: 'oppo-reno12', brand: 'oppo', name: 'Oppo Reno12', year: 2024, os: 'android', base: 240_000, storages: S_256 },
  { id: 'vivo-x100-pro', brand: 'vivo', name: 'vivo X100 Pro', year: 2024, os: 'android', base: 480_000, storages: S_256 },
]

export const findTradeInModel = (id: string | null) =>
  id ? TRADE_IN_MODELS.find((model) => model.id === id) : undefined
