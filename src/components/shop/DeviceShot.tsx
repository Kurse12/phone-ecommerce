import { useId } from 'react'
import type { CameraLayout, Finish, Phone } from '@/lib/catalog'

/**
 * El teléfono, dibujado.
 *
 * RESTRICCIÓN, dicha en voz alta: la tienda no tiene fotografía de producto.
 * Un catálogo de cuarenta y ocho referencias con marcadores de posición grises
 * no es una tienda, y una foto por modelo son cuarenta y ocho licencias que no
 * tenemos. Así que el producto se dibuja: cada aparato se compone en SVG a
 * partir de los datos que ya están en el catálogo —color del chasis, color del
 * marco, tinte de pantalla, silueta y módulo de cámara—, de modo que un acabado
 * nuevo aparece en la rejilla en cuanto se añade al `catalog.ts`, sin pasar por
 * un fotógrafo.
 *
 * Lo que esto NO es: un render fiel. Es una silueta honesta y consistente. En
 * cuanto entren fotos reales del distribuidor, este componente se sustituye por
 * un `<img>` y nada más de la tienda tiene que cambiar.
 *
 * Los módulos de cámara sí están dibujados con intención: es lo único que
 * distingue de un vistazo un Pixel de un Galaxy en una rejilla de rectángulos
 * redondeados, y por eso cada familia de diseño tiene su propio trazado.
 */

type Face = 'back' | 'front'

type DeviceShotProps = {
  phone: Phone
  /** Por defecto, el primer acabado del modelo. */
  finish?: Finish
  face?: Face
  className?: string
  /** Añade la sombra de contacto. Se apaga en las miniaturas. */
  shadow?: boolean
}

/* ------------------------------------------------------------------ color */

const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)))

function shift(hex: string, amount: number) {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.replace(/./g, (c) => c + c) : clean
  const value = Number.parseInt(full, 16)
  const r = clamp(((value >> 16) & 255) + amount)
  const g = clamp(((value >> 8) & 255) + amount)
  const b = clamp((value & 255) + amount)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

/* --------------------------------------------------------------- siluetas */

/**
 * Proporciones del lienzo por formato. El plegable de libro es ancho porque se
 * dibuja abierto: cerrado sería indistinguible de una barra, y el formato es
 * justo lo que se está comprando.
 */
const FRAMES = {
  barra: { width: 200, height: 420, radius: 30 },
  'plegable-libro': { width: 280, height: 400, radius: 22 },
  'plegable-concha': { width: 200, height: 300, radius: 26 },
} as const

/* ----------------------------------------------------------------- lentes */

type LensProps = {
  cx: number
  cy: number
  r: number
  glass: string
}

function Lens({ cx, cy, r, glass }: LensProps) {
  return (
    <g>
      {/* Aro exterior, cristal, y un único reflejo descentrado. Tres capas es
          el mínimo para que un círculo lea como una lente y no como un punto. */}
      <circle cx={cx} cy={cy} r={r} fill={shift(glass, -26)} />
      <circle cx={cx} cy={cy} r={r * 0.74} fill="#0a0a0c" />
      <circle cx={cx} cy={cy} r={r * 0.46} fill="#14141a" />
      <circle cx={cx - r * 0.26} cy={cy - r * 0.28} r={r * 0.17} fill="#ffffff" opacity="0.5" />
    </g>
  )
}

function Flash({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return <circle cx={cx} cy={cy} r={r} fill="#f3e2c0" opacity="0.75" />
}

/**
 * El módulo trasero. Cada rama corresponde a una familia de diseño real y usa
 * el mismo sistema de coordenadas que el chasis, así que escala con él.
 */
function CameraModule({
  layout,
  body,
  rail,
  width,
}: {
  layout: CameraLayout
  body: string
  rail: string
  width: number
}) {
  const plate = shift(body, -14)
  const edge = shift(rail, 10)

  switch (layout) {
    case 'plateau':
      // Meseta de lado a lado, tres lentes en línea.
      return (
        <g>
          <rect
            x={14}
            y={22}
            width={width - 28}
            height={62}
            rx={18}
            fill={plate}
            stroke={edge}
            strokeOpacity="0.35"
          />
          <Lens cx={38} cy={53} r={16} glass={plate} />
          <Lens cx={78} cy={53} r={16} glass={plate} />
          <Lens cx={118} cy={53} r={16} glass={plate} />
          <Flash cx={width - 30} cy={44} r={5} />
        </g>
      )

    case 'isla-2x2':
      // Isla cuadrada con dos lentes en diagonal.
      return (
        <g>
          <rect x={16} y={22} width={82} height={82} rx={26} fill={plate} stroke={edge} strokeOpacity="0.35" />
          <Lens cx={40} cy={46} r={16} glass={plate} />
          <Lens cx={74} cy={80} r={16} glass={plate} />
          <Flash cx={76} cy={44} r={5} />
        </g>
      )

    case 'pastilla':
      // Píldora vertical de dos lentes.
      return (
        <g>
          <rect x={18} y={22} width={44} height={80} rx={22} fill={plate} stroke={edge} strokeOpacity="0.35" />
          <Lens cx={40} cy={44} r={15} glass={plate} />
          <Lens cx={40} cy={80} r={15} glass={plate} />
          <Flash cx={72} cy={62} r={5} />
        </g>
      )

    case 'visor':
      // Visera Pixel: barra de lado a lado, ligeramente elevada.
      return (
        <g>
          <rect
            x={10}
            y={26}
            width={width - 20}
            height={46}
            rx={23}
            fill={plate}
            stroke={edge}
            strokeOpacity="0.4"
          />
          <Lens cx={52} cy={49} r={15} glass={plate} />
          <Lens cx={88} cy={49} r={15} glass={plate} />
          <ellipse cx={122} cy={49} rx={13} ry={11} fill="#0a0a0c" />
          <Flash cx={width - 30} cy={49} r={4.5} />
        </g>
      )

    case 'sueltas':
      // Sin isla: tres lentes montadas directamente sobre el chasis.
      return (
        <g>
          <Lens cx={38} cy={44} r={15} glass={body} />
          <Lens cx={38} cy={82} r={15} glass={body} />
          <Lens cx={38} cy={120} r={13} glass={body} />
          <Flash cx={70} cy={54} r={4.5} />
        </g>
      )

    case 'circulo':
      // Isla circular grande, cuatro elementos repartidos dentro.
      return (
        <g>
          <circle cx={62} cy={72} r={50} fill={plate} stroke={edge} strokeOpacity="0.35" />
          <Lens cx={44} cy={54} r={17} glass={plate} />
          <Lens cx={82} cy={54} r={14} glass={plate} />
          <Lens cx={44} cy={92} r={14} glass={plate} />
          <Flash cx={82} cy={92} r={6} />
        </g>
      )

    case 'cuadrado':
      // Isla rectangular redondeada, dos lentes apiladas.
      return (
        <g>
          <rect x={18} y={22} width={64} height={92} rx={20} fill={plate} stroke={edge} strokeOpacity="0.35" />
          <Lens cx={50} cy={48} r={17} glass={plate} />
          <Lens cx={50} cy={88} r={13} glass={plate} />
          <Flash cx={92} cy={40} r={5} />
        </g>
      )

    case 'plegable':
      // Bisagra marcada más un módulo compacto en la mitad izquierda.
      return (
        <g>
          <rect x={14} y={24} width={56} height={78} rx={18} fill={plate} stroke={edge} strokeOpacity="0.35" />
          <Lens cx={42} cy={46} r={14} glass={plate} />
          <Lens cx={42} cy={80} r={14} glass={plate} />
          <Flash cx={82} cy={38} r={5} />
        </g>
      )
  }
}

/* ------------------------------------------------------------------ pieza */

export function DeviceShot({ phone, finish, face = 'back', className, shadow = true }: DeviceShotProps) {
  const id = useId().replace(/:/g, '')
  const active = finish ?? phone.finishes[0]
  const frame = FRAMES[phone.form]

  const bodyId = `body-${id}`
  const screenId = `screen-${id}`
  const sheenId = `sheen-${id}`

  const isFold = phone.form === 'plegable-libro'
  const inset = 7

  return (
    <svg
      viewBox={`0 0 ${frame.width} ${frame.height + (shadow ? 34 : 0)}`}
      className={className}
      role="img"
      aria-label={`${phone.name} en acabado ${active.name}`}
    >
      <defs>
        {/* El degradado va de marco a chasis y de vuelta a chasis oscurecido:
            es lo que hace que un rectángulo plano lea como una superficie
            curvada bajo una luz de estudio. */}
        <linearGradient id={bodyId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shift(active.rail, 12)} />
          <stop offset="38%" stopColor={active.body} />
          <stop offset="100%" stopColor={shift(active.body, -30)} />
        </linearGradient>

        <linearGradient id={screenId} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={shift(phone.screenTint, 16)} />
          <stop offset="55%" stopColor={phone.screenTint} />
          <stop offset="100%" stopColor={shift(phone.screenTint, -18)} />
        </linearGradient>

        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Sombra de contacto. Elipse y no un `filter`: un desenfoque gaussiano
          por tarjeta en una rejilla de cuarenta y ocho cuesta más de lo que
          aporta, y una elipse a baja opacidad hace el mismo trabajo. */}
      {shadow && (
        <ellipse
          cx={frame.width / 2}
          cy={frame.height + 18}
          rx={frame.width * 0.38}
          ry={9}
          fill="#000000"
          opacity="0.4"
        />
      )}

      {/* Chasis */}
      <rect
        x={2}
        y={2}
        width={frame.width - 4}
        height={frame.height - 4}
        rx={frame.radius}
        fill={`url(#${bodyId})`}
      />
      <rect
        x={2}
        y={2}
        width={frame.width - 4}
        height={frame.height - 4}
        rx={frame.radius}
        fill="none"
        stroke={shift(active.rail, 26)}
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <rect
        x={2}
        y={2}
        width={frame.width - 4}
        height={frame.height - 4}
        rx={frame.radius}
        fill={`url(#${sheenId})`}
      />

      {face === 'back' ? (
        <>
          <CameraModule layout={phone.camera} body={active.body} rail={active.rail} width={frame.width} />
          {/* Bisagra. Sólo el plegable de libro se dibuja abierto, así que es
              el único que necesita la línea central. */}
          {isFold && (
            <line
              x1={frame.width / 2}
              y1={10}
              x2={frame.width / 2}
              y2={frame.height - 10}
              stroke={shift(active.rail, 30)}
              strokeOpacity="0.5"
              strokeWidth="2"
            />
          )}
        </>
      ) : (
        <>
          {/* Pantalla */}
          <rect
            x={inset}
            y={inset}
            width={frame.width - inset * 2}
            height={frame.height - inset * 2}
            rx={frame.radius - 5}
            fill={`url(#${screenId})`}
          />
          {/* Recorte frontal: isla en iOS, perforación centrada en Android. */}
          {phone.os === 'ios' ? (
            <rect x={frame.width / 2 - 26} y={20} width={52} height={17} rx={8.5} fill="#08080a" />
          ) : (
            <circle cx={frame.width / 2} cy={26} r={7} fill="#08080a" />
          )}
          {isFold && (
            <line
              x1={frame.width / 2}
              y1={inset}
              x2={frame.width / 2}
              y2={frame.height - inset}
              stroke="#ffffff"
              strokeOpacity="0.06"
              strokeWidth="3"
            />
          )}
        </>
      )}
    </svg>
  )
}
