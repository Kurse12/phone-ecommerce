/*
  Pedidos.

  TIENDA DE DEMOSTRACIÓN: no hay pasarela de pago ni backend. Un pedido se
  confirma en el navegador y se guarda en `localStorage`, que es exactamente lo
  que hace falta para que el flujo completo —checkout, confirmación y
  seguimiento— se pueda recorrer y revisar. Está dicho también en la interfaz,
  en el pie y en la propia página de confirmación: nadie debe poder confundir
  esto con un cobro real.

  Cuando entre la pasarela, `placeOrder` es la única función que cambia.
*/

import type { CartLine } from './cart'
import { readStored, writeStored } from './storage'

export type ShippingMethodId = 'estandar' | 'express' | 'retiro'

export type ShippingMethod = {
  id: ShippingMethodId
  name: string
  detail: string
  eta: string
  price: number
}

/*
  Tres opciones y ni una más. El estándar sale por Correo Argentino, que llega a
  todo el país; el urgente por Andreani, que sólo cotiza así en AMBA y grandes
  ciudades y por eso vale el doble. Los plazos son días hábiles: en Argentina
  nadie entrega un domingo y prometerlo es la forma más barata de perder un
  cliente.
*/
export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'estandar',
    name: 'Envío estándar',
    detail: 'A domicilio por Correo Argentino, a todo el país.',
    eta: '3 a 7 días hábiles',
    price: 8_900,
  },
  {
    id: 'express',
    name: 'Envío express',
    detail: 'Andreani con seguimiento en tiempo real. AMBA y capitales de provincia.',
    eta: '24 a 48 horas hábiles',
    price: 18_900,
  },
  {
    id: 'retiro',
    name: 'Retiro en sucursal',
    detail: 'Av. Corrientes 1424, CABA. Te avisamos cuando esté listo.',
    eta: 'Disponible en 24 h',
    price: 0,
  },
]

export type PaymentMethodId = 'tarjeta' | 'transferencia' | 'financiacion'

export const PAYMENT_METHODS: { id: PaymentMethodId; name: string; detail: string }[] = [
  { id: 'tarjeta', name: 'Tarjeta', detail: 'Visa, Mastercard y American Express.' },
  { id: 'transferencia', name: 'Transferencia', detail: 'Te mandamos los datos por mail.' },
  { id: 'financiacion', name: 'Financiación en 24 meses', detail: 'Sujeto a aprobación, 0 % TAE.' },
]

export type OrderStatus = 'confirmado' | 'preparando' | 'enviado' | 'entregado'

export const ORDER_STEPS: { id: OrderStatus; label: string; detail: string }[] = [
  { id: 'confirmado', label: 'Pedido confirmado', detail: 'Recibimos el pago y reservamos el stock.' },
  { id: 'preparando', label: 'En preparación', detail: 'Chequeamos el IMEI y precintamos la caja.' },
  { id: 'enviado', label: 'Enviado', detail: 'Ya lo tiene el correo y se puede seguir.' },
  { id: 'entregado', label: 'Entregado', detail: 'Firmado en destino.' },
]

export type Customer = {
  name: string
  email: string
  phone: string
  address: string
  city: string
  zip: string
  province: string
}

export type Order = {
  code: string
  createdAt: string
  lines: CartLine[]
  subtotal: number
  shipping: number
  total: number
  customer: Customer
  shippingMethod: ShippingMethodId
  paymentMethod: PaymentMethodId
  status: OrderStatus
}

const STORAGE_KEY = 'orders'

/*
  Sin I ni O ni 0 ni 1: el código se dicta por teléfono y se teclea a mano, y
  esos cuatro caracteres son los que siempre se transcriben mal.
*/
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateCode() {
  let body = ''
  for (let i = 0; i < 6; i++) {
    body += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return `MRD-${body}`
}

export const allOrders = () => readStored<Order[]>(STORAGE_KEY, [])

export const findOrder = (code: string) =>
  allOrders().find((order) => order.code.toLowerCase() === code.trim().toLowerCase())

export function placeOrder(input: Omit<Order, 'code' | 'createdAt' | 'status'>): Order {
  const order: Order = {
    ...input,
    code: generateCode(),
    createdAt: new Date().toISOString(),
    status: 'confirmado',
  }
  // Los más recientes primero: es el orden en que se consultan.
  writeStored(STORAGE_KEY, [order, ...allOrders()])
  return order
}

export const orderDate = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
