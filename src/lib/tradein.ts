/*
  Tasación del plan canje.

  Dos reglas gobiernan este módulo.

  La primera es que el cálculo se muestra entero. La tasación no sale de una
  caja negra: cada respuesta produce una línea con su importe y las líneas suman
  exactamente el total. Por eso los factores se aplican en cadena y se redondean
  uno a uno —cada delta a mil pesos— en lugar de multiplicarlo todo y redondear
  al final: así el desglose que se lee en pantalla es el mismo número que se
  paga, sin un peso de diferencia que obligue a inventar una línea de "ajuste".

  La segunda es que hay equipos que no se toman, y no a cambio de menos dinero:
  no se toman. Un terminal con el bloqueo de activación puesto no se puede
  reactivar ni reponer a fábrica, así que no vale nada para nadie salvo para
  quien conoce la cuenta. Un IMEI denunciado, además, convierte la operación en
  receptación. `quoteTradeIn` devuelve un rechazo con motivo y no un importe
  castigado, porque un número al lado de "no lo podemos tomar" es una invitación
  a negociarlo.
*/

import { findTradeInModel, type TradeInModel } from '@/data/tradeIn'
import { pesos, type Os } from './catalog'
import { readStored, writeStored } from './storage'

/* ------------------------------------------------------------- respuestas */

export type ScreenState = 'perfecta' | 'rayada' | 'rota'
export type ChassisState = 'impecable' | 'muy-bueno' | 'con-marcas' | 'dañado'
export type BatteryState = 'alta' | 'media' | 'baja' | 'critica'
export type FaultId = 'camara' | 'biometria' | 'carga' | 'sonido' | 'humedad'
export type ExtraId = 'caja' | 'accesorios' | 'factura'
export type BlockerId = 'activacion' | 'imei' | 'financiado'

/*
  Las respuestas de estado admiten `null`, y eso no es un detalle de tipos.

  Antes arrancaban en el mejor caso —pantalla perfecta, chasis impecable,
  batería alta— porque el formulario se veía entero y nadie iba a confundir un
  valor de partida con una respuesta suya. En un asistente paso a paso sí:
  con una opción ya marcada, "Siguiente" se pulsa sin leer y la tasación sale
  inflada con respuestas que el cliente nunca dio. Sin marcar, el botón no
  aparece hasta que hay una elección de verdad.

  Lo que todavía no se contestó no descuenta: `quoteTradeIn` trata el `null`
  como factor 1, así que el importe provisorio va bajando a medida que se
  reconocen los defectos en lugar de subir desde cero.
*/
export type TradeInAnswers = {
  modelId: string | null
  storageId: string
  screen: ScreenState | null
  chassis: ChassisState | null
  battery: BatteryState | null
  faults: FaultId[]
  extras: ExtraId[]
  blockers: BlockerId[]
}

export const EMPTY_ANSWERS: TradeInAnswers = {
  modelId: null,
  storageId: '',
  screen: null,
  chassis: null,
  battery: null,
  faults: [],
  extras: [],
  blockers: [],
}

/* --------------------------------------------------------------- baremos */

type Option<T extends string> = {
  id: T
  label: string
  detail: string
  /** Multiplica el valor acumulado. 1 es "no descuenta nada". */
  factor: number
}

/*
  La pantalla pesa más que ninguna otra cosa porque el cambio de panel es la
  reparación más cara del taller, y en un plegable directamente decide si el
  equipo se revende o se despieza.
*/
export const SCREEN_OPTIONS: Option<ScreenState>[] = [
  { id: 'perfecta', label: 'Sin una marca', detail: 'Vidrio limpio, sin rayas visibles a contraluz.', factor: 1 },
  { id: 'rayada', label: 'Rayas o micro golpes', detail: 'Se ven con la pantalla apagada, no molestan al usarla.', factor: 0.92 },
  { id: 'rota', label: 'Rota o con manchas', detail: 'Vidrio partido, líneas, píxeles quemados o táctil que falla.', factor: 0.55 },
]

export const CHASSIS_OPTIONS: Option<ChassisState>[] = [
  { id: 'impecable', label: 'Como nuevo', detail: 'Sin marcas de uso. Parece recién sacado de la caja.', factor: 1 },
  { id: 'muy-bueno', label: 'Muy bueno', detail: 'Micro rayas en el marco, nada que se note de frente.', factor: 0.94 },
  { id: 'con-marcas', label: 'Con marcas de uso', detail: 'Golpes en las esquinas o rayas visibles en la tapa.', factor: 0.85 },
  { id: 'dañado', label: 'Dañado', detail: 'Tapa rajada, marco doblado o carcasa separada.', factor: 0.68 },
]

/*
  Los tramos son los que informa el propio sistema —Ajustes → Batería → Salud de
  la batería en iOS, y la app de diagnóstico del fabricante en Android—, no una
  apreciación. Por debajo del 80 % hay que cambiarla antes de revender, y ese es
  el escalón que se paga.
*/
export const BATTERY_OPTIONS: Option<BatteryState>[] = [
  { id: 'alta', label: '90 % o más', detail: 'Aguanta el día entero sin pensarlo.', factor: 1 },
  { id: 'media', label: 'Entre 85 % y 89 %', detail: 'El desgaste normal de dos años de uso.', factor: 0.96 },
  { id: 'baja', label: 'Entre 80 % y 84 %', detail: 'Todavía sirve, pero pide enchufe por la tarde.', factor: 0.9 },
  { id: 'critica', label: 'Menos del 80 % o ya cambiada', detail: 'Hay que reemplazarla antes de revenderlo.', factor: 0.82 },
]

/*
  Etiquetas de una línea a 390px, y por eso tan cortas.

  Son cinco opciones en el mismo paso: con los rótulos largos que tenían, cada
  una envolvía a dos líneas y el paso pedía scroll en un teléfono, que es
  precisamente lo que el recorrido por pasos viene a evitar. El matiz que se
  quitó del rótulo está en el detalle de debajo, donde no cuesta alto.

  De paso se leen mejor en el desglose de la tasación, que las usa tal cual.
*/
export const FAULT_OPTIONS: Option<FaultId>[] = [
  { id: 'camara', label: 'La cámara falla o está rota', detail: 'Manchas fijas o lente partida.', factor: 0.88 },
  { id: 'biometria', label: 'Face ID o la huella no andan', detail: 'Suele venir de un cambio de pantalla.', factor: 0.9 },
  { id: 'carga', label: 'Carga mal o el puerto baila', detail: 'Hay que mover el cable para que cargue.', factor: 0.85 },
  { id: 'sonido', label: 'Falla el altavoz o el micrófono', detail: 'Se escucha bajo o distorsionado.', factor: 0.93 },
  { id: 'humedad', label: 'Estuvo mojado', detail: 'O marcó el testigo de humedad.', factor: 0.8 },
]

/*
  Los extras suman de verdad, no son un gesto. La caja con el IMEI impreso y la
  factura son lo que permite revender el equipo como trazable en lugar de como
  usado a secas, y esa diferencia se cobra en el mostrador de al lado.
*/
export const EXTRA_OPTIONS: { id: ExtraId; label: string; detail: string; bonus: number }[] = [
  { id: 'caja', label: 'Caja original', detail: 'Con el IMEI impreso y legible.', bonus: 0.03 },
  { id: 'accesorios', label: 'Cable y cargador originales', detail: 'Los de la caja, no genéricos.', bonus: 0.015 },
  { id: 'factura', label: 'Factura de compra', detail: 'A tu nombre, de comercio argentino.', bonus: 0.025 },
]

/* ------------------------------------------------------------- bloqueos */

export type Blocker = {
  id: BlockerId
  /** Depende del sistema: en iOS es iCloud y en Android la cuenta de Google. */
  label: (os: Os) => string
  /** Por qué el equipo no vale nada así. Va en la tarjeta de rechazo. */
  reason: (os: Os) => string
  /** Qué hacer para poder volver a cotizarlo. */
  fix: (os: Os) => string
}

export const BLOCKERS: Blocker[] = [
  {
    id: 'activacion',
    label: (os) =>
      os === 'ios'
        ? 'Tiene el bloqueo de activación puesto (Buscar mi iPhone)'
        : 'Sigue enlazado a una cuenta de Google (bloqueo FRP)',
    reason: (os) =>
      os === 'ios'
        ? 'Un iPhone con el bloqueo de activación pide la contraseña de iCloud del dueño anterior después de cada reseteo. No se puede reactivar, no se puede revender y no le sirve a nadie más que a la cuenta que lo tiene enlazado.'
        : 'Con el bloqueo FRP puesto, el teléfono pide la cuenta de Google original después de restablecerlo de fábrica. Es la misma protección antirrobo de iCloud y tiene el mismo efecto: el equipo queda inutilizable para cualquier otro.',
    fix: (os) =>
      os === 'ios'
        ? 'Entrá en Ajustes → tu nombre → Buscar → Buscar mi iPhone y desactivalo con tu contraseña. Después hacé Ajustes → General → Transferir o restablecer y borrá contenido y ajustes. Con eso hecho, volvé y cotizalo de nuevo.'
        : 'Entrá en Ajustes → Cuentas y quitá la cuenta de Google del equipo antes de restablecerlo de fábrica. Si lo reseteás sin sacarla, el bloqueo se activa igual. Con eso hecho, volvé y cotizalo de nuevo.',
  },
  {
    id: 'imei',
    label: () => 'El IMEI está denunciado o bloqueado, o el equipo no está a mi nombre',
    reason: () =>
      'Un IMEI denunciado queda fuera de las redes argentinas: el equipo no toma señal de ninguna operadora. Además, tomarlo en canje nos convierte a los dos en parte de una causa por receptación.',
    fix: () =>
      'Consultá el estado del IMEI marcando *#06# y verificándolo en el padrón del ENACOM. Si está denunciado por error —pasa cuando se recupera un equipo robado y no se da de baja la denuncia—, hay que resolverlo con la operadora antes de canjearlo.',
  },
  {
    id: 'financiado',
    label: () => 'Está financiado o con cuotas pendientes con la operadora',
    reason: () =>
      'Mientras queden cuotas, el equipo sigue siendo de la operadora y puede bloquearlo a distancia en cualquier momento. Lo que hoy nos entregás mañana es un ladrillo.',
    fix: () =>
      'Cancelá el plan o terminá de pagar las cuotas y pedí la liberación por escrito. Con la constancia en la mano lo tasamos sin problema.',
  },
]

export const findBlocker = (id: BlockerId) => BLOCKERS.find((blocker) => blocker.id === id)!

/* ------------------------------------------------------------- resultado */

export type QuoteLine = {
  label: string
  detail?: string
  /** En pesos. El primero es el valor de partida; el resto suma o resta. */
  amount: number
}

export type TradeInQuote =
  | { status: 'rechazado'; model: TradeInModel; blockers: Blocker[] }
  | {
      status: 'ok'
      model: TradeInModel
      lines: QuoteLine[]
      total: number
      /** Lo que se llevaría el mismo equipo sin una marca y con todo. */
      best: number
    }

/* Todo en múltiplos de mil: una tasación con unidades sueltas parece calculada
   con más precisión de la que cualquier tasador tiene de verdad. */
const round1k = (value: number) => Math.round(value / 1000) * 1000

/**
 * Un ajuste del desglose, con su signo delante.
 *
 * El menos es el matemático (U+2212) y no el guion del teclado, que a este
 * cuerpo se confunde con un separador, y la separación es un espacio duro para
 * que el signo no se quede solo al final de una línea. Lo usan la tabla del
 * panel y el mensaje de WhatsApp: un descuento que llega sin el menos delante se
 * lee como una suma, y esa es una diferencia de cientos de miles de pesos.
 */
export const signedPesos = (amount: number) =>
  `${amount < 0 ? '−' : '+'} ${pesos.format(Math.abs(amount))}`

/**
 * Tasa el equipo descrito en `answers`.
 *
 * Devuelve `null` si todavía no hay modelo elegido —no hay nada que calcular—,
 * un rechazo si hay algún bloqueo declarado, y el desglose completo si no.
 */
export function quoteTradeIn(answers: TradeInAnswers): TradeInQuote | null {
  const model = findTradeInModel(answers.modelId)
  if (!model) return null

  /*
    El corte va antes que el cálculo, a propósito. Si el equipo no se puede
    tomar, no existe un importe que enseñar ni que dejar a medias en la
    pantalla.
  */
  if (answers.blockers.length > 0) {
    return {
      status: 'rechazado',
      model,
      blockers: BLOCKERS.filter((blocker) => answers.blockers.includes(blocker.id)),
    }
  }

  const storage = model.storages.find((item) => item.id === answers.storageId) ?? model.storages[0]

  const lines: QuoteLine[] = [
    {
      label: `${model.name} · ${storage.label}`,
      detail: 'Valor de partida para este modelo en estado impecable.',
      amount: model.base + storage.bonus,
    },
  ]

  let running = lines[0].amount

  /**
   * Añade una línea con el efecto de un factor sobre el acumulado.
   *
   * El `detail` es la respuesta elegida, y sólo lo llevan los grupos donde la
   * etiqueta no la contiene ya: "Pantalla" necesita el "rota o con manchas"
   * debajo, y "Carga mal o el puerto está flojo" no necesita nada.
   */
  const applyFactor = (label: string, factor: number, detail?: string) => {
    if (factor === 1) return
    const delta = round1k(running * (factor - 1))
    if (delta === 0) return
    lines.push({ label, detail, amount: delta })
    running += delta
  }

  const screen = SCREEN_OPTIONS.find((option) => option.id === answers.screen)
  const chassis = CHASSIS_OPTIONS.find((option) => option.id === answers.chassis)
  const battery = BATTERY_OPTIONS.find((option) => option.id === answers.battery)

  // Sin responder no descuenta: `applyFactor` ignora el factor 1 y la línea no
  // llega a existir, así que el desglose sólo enumera lo que se contestó.
  applyFactor('Pantalla', screen?.factor ?? 1, screen?.label)
  applyFactor('Chasis', chassis?.factor ?? 1, chassis?.label)
  applyFactor('Batería', battery?.factor ?? 1, battery?.label)

  for (const fault of FAULT_OPTIONS) {
    if (answers.faults.includes(fault.id)) applyFactor(fault.label, fault.factor)
  }

  for (const extra of EXTRA_OPTIONS) {
    if (!answers.extras.includes(extra.id)) continue
    const delta = round1k(running * extra.bonus)
    if (delta === 0) continue
    lines.push({ label: extra.label, amount: delta })
    running += delta
  }

  return {
    status: 'ok',
    model,
    lines,
    total: running,
    best: model.base + storage.bonus,
  }
}

/* --------------------------------------------------------- persistencia */

/*
  TIENDA DE DEMOSTRACIÓN: igual que los pedidos, la tasación guardada vive en
  `localStorage` y no sale de este navegador. Cuando haya backend, `saveQuote`
  es lo único que cambia.
*/

export type SavedQuote = {
  code: string
  createdAt: string
  modelName: string
  storageLabel: string
  total: number
}

const STORAGE_KEY = 'canjes'

/** Los mismos días que tarda en moverse el precio de referencia del usado. */
export const QUOTE_VALID_DAYS = 7

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateCode() {
  let body = ''
  for (let i = 0; i < 6; i++) {
    body += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return `CNJ-${body}`
}

export const allQuotes = () => readStored<SavedQuote[]>(STORAGE_KEY, [])

export const lastQuote = (): SavedQuote | undefined => allQuotes()[0]

export function saveQuote(input: Omit<SavedQuote, 'code' | 'createdAt'>): SavedQuote {
  const quote: SavedQuote = { ...input, code: generateCode(), createdAt: new Date().toISOString() }
  // Las más recientes primero, y sólo las últimas cinco: nadie consulta la
  // sexta tasación que hizo, y el almacenamiento del navegador no es un archivo.
  writeStored(STORAGE_KEY, [quote, ...allQuotes()].slice(0, 5))
  return quote
}

export const quoteExpiry = (createdAt: string) =>
  new Date(new Date(createdAt).getTime() + QUOTE_VALID_DAYS * 24 * 60 * 60 * 1000)

/* ------------------------------------------------------ mensaje para el local */

/*
  La tasación en texto plano, para mandarla por WhatsApp.

  El mensaje lo escribe este módulo y no el componente por la misma razón por la
  que el desglose se calcula aquí: es la única forma de que lo que se manda sea
  exactamente lo que se ve. Un texto compuesto en la vista se desincroniza a la
  primera regla que cambie, y entonces el cliente llega al mostrador con un
  importe que ya no sale de ninguna cuenta.

  Va entero en el cuerpo, sin enlaces ni códigos que haya que resolver. El
  tasador lo lee en el teléfono y sabe qué equipo viene, en qué estado y por
  cuánto, sin abrir nada; y del otro lado queda en el historial del cliente, que
  es un comprobante mejor que un número apuntado.
*/

/** Los mismos días y meses que el resto de la tienda, sin arrastrar aquí el módulo de pedidos. */
const quoteDate = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/*
  Los asteriscos son el negrita de WhatsApp, no decoración: marcan el nombre del
  equipo y el total, que son las dos líneas que el tasador busca al abrir el
  chat. El resto va en texto llano porque un mensaje con medio contenido
  resaltado no resalta nada.
*/
const heading = (text: string) => `*${text}*`

const listOr = (labels: string[], fallback: string) =>
  labels.length > 0 ? labels.join(', ') : fallback

/**
 * Compone el mensaje con la tasación entera: el equipo, todo lo que se declaró
 * —también lo que no descontó—, el desglose línea por línea y el total.
 *
 * Lo declarado va completo y no sólo lo que movió el importe. El desglose omite
 * las respuestas de factor 1, que para leer un total es lo correcto: una
 * pantalla impecable no es una línea de cero pesos. Pero para el mostrador esa
 * omisión es ambigua —¿no había pantalla que declarar, o estaba perfecta?—, y de
 * eso depende que la revisión confirme el importe o lo discuta.
 *
 * `saved` es opcional: si la tasación ya tiene código va con él y con su
 * vencimiento, y si no, el mensaje se sostiene igual porque lleva las cuentas.
 */
export function quoteMessage(
  quote: TradeInQuote,
  answers: TradeInAnswers,
  saved?: SavedQuote,
): string {
  if (quote.status === 'rechazado') {
    return [
      `Hola, coticé mi ${heading(quote.model.name)} en la web y me figura que no entra en el plan canje por esto:`,
      '',
      ...quote.blockers.map((blocker) => `• ${blocker.label(quote.model.os)}`),
      '',
      'Quería consultarlo con un tasador antes de darlo por perdido.',
    ].join('\n')
  }

  const [start, ...adjustments] = quote.lines
  const screen = SCREEN_OPTIONS.find((option) => option.id === answers.screen)
  const chassis = CHASSIS_OPTIONS.find((option) => option.id === answers.chassis)
  const battery = BATTERY_OPTIONS.find((option) => option.id === answers.battery)

  const declared = [
    screen && `• Pantalla: ${screen.label}`,
    chassis && `• Chasis y tapa: ${chassis.label}`,
    battery && `• Batería: ${battery.label}`,
    `• Fallas: ${listOr(
      FAULT_OPTIONS.filter((fault) => answers.faults.includes(fault.id)).map(
        (fault) => fault.label,
      ),
      'ninguna',
    )}`,
    `• Conservo: ${listOr(
      EXTRA_OPTIONS.filter((extra) => answers.extras.includes(extra.id)).map(
        (extra) => extra.label,
      ),
      'nada de la compra original',
    )}`,
  ].filter(Boolean) as string[]

  return [
    'Hola, coticé mi equipo en el plan canje y quiero coordinar la revisión.',
    '',
    heading(start.label),
    '',
    heading('Lo que declaré'),
    ...declared,
    '',
    heading('Desglose'),
    `• ${start.label}: ${pesos.format(start.amount)}`,
    ...adjustments.map(
      (line) =>
        `• ${line.label}${line.detail ? ` (${line.detail})` : ''}: ${signedPesos(line.amount)}`,
    ),
    '',
    heading(`Total del canje: ${pesos.format(quote.total)}`),
    ...(saved
      ? [
          '',
          `Código ${saved.code}, válida hasta el ${quoteDate.format(quoteExpiry(saved.createdAt))}.`,
        ]
      : []),
  ].join('\n')
}
