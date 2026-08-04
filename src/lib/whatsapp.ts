/*
  El WhatsApp del mostrador.

  Vive en su propio módulo y no dentro del plan canje porque el número no es del
  cotizador: es el de la tienda, y en cuanto el catálogo o el seguimiento quieran
  ofrecer lo mismo tienen que escribir contra esta constante y no contra una
  copia. Aquí sólo está el canal; el texto de cada mensaje lo compone quien tiene
  los datos —`quoteMessage` en el caso de la tasación—, que es lo que evita que
  este archivo termine sabiendo de tasaciones, pedidos y carritos a la vez.
*/

/**
 * El número al que escribe la tienda: el 11 6473-3773.
 *
 * Va en el formato que pide `wa.me` y no en el que se lee —código de país, el 9
 * que Argentina intercala en los móviles, y ni un espacio, guion o `+` más—,
 * porque es el formato en el que se usa. Escribirlo bonito y limpiarlo al vuelo
 * añade una función para arreglar un problema que sólo existe si el número se
 * escribe mal a propósito.
 *
 * Constante y no variable de entorno. Esto no es un secreto ni un ajuste de
 * despliegue: es el mismo número que la tienda publica en su página de contacto,
 * cambia una vez cada varios años y tiene que estar en el repositorio para que
 * un clon recién bajado funcione entero sin configurar nada.
 */
export const WHATSAPP_NUMBER = '5491164733773'

/**
 * El enlace para abrir una conversación con el mensaje ya escrito.
 *
 * `wa.me` y no `api.whatsapp.com`: es el mismo destino, pero es el enlace que
 * WhatsApp documenta como estable y el que resuelve solo entre la aplicación
 * instalada y la versión web según el aparato desde el que se abra.
 *
 * El texto va por `encodeURIComponent` entero, saltos de línea incluidos: sin
 * eso, el primer `#` o `&` del mensaje —y un desglose lleva ampersands con
 * facilidad— corta la URL por la mitad y llega media cotización.
 */
export const whatsappLink = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
