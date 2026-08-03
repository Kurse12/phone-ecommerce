import { useLocation, useParams } from 'react-router-dom'
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'
import NotFoundPage from './NotFoundPage'

type Block = { heading: string; body: string }

type Topic = {
  eyebrow: string
  title: string
  intro: string
  blocks: Block[]
  /** Migas intermedias. Las de ayuda cuelgan de una sección que no es la raíz. */
  parent?: Crumb
}

/*
  Las seis páginas de contenido comparten plantilla porque comparten forma:
  un título, una entradilla y una lista de bloques. Escribir seis componentes
  para eso significa seis sitios donde el espaciado se puede desalinear.
*/
const TOPICS: Record<string, Topic> = {
  envios: {
    eyebrow: 'Ayuda',
    title: 'Envíos y entregas',
    intro:
      'Trabajamos con depósito propio en CABA. Lo que ves en stock está físicamente acá, no en el depósito de un proveedor a tres días de distancia.',
    parent: { label: 'Ayuda', to: '/ayuda/faq' },
    blocks: [
      {
        heading: 'Envío estándar · 3 a 7 días hábiles',
        body: 'Gratis a partir de $450.000, y $8.900 por debajo. Sale del depósito el mismo día si el pedido entra antes de las seis de la tarde. Va por Correo Argentino a todo el país.',
      },
      {
        heading: 'Envío express · 24 a 48 horas',
        body: '$18.900 por Andreani a CABA, AMBA y capitales de provincia. Seguimiento en tiempo real y franja horaria a elegir.',
      },
      {
        heading: 'Retiro en sucursal · gratis',
        body: 'Av. Corrientes 1424, CABA. Te avisamos por WhatsApp cuando el pedido esté listo, normalmente en menos de 24 horas.',
      },
      {
        heading: 'Patagonia, NOA y NEA',
        body: 'Llegamos a todo el país, incluidas Tierra del Fuego y las localidades sin sucursal. Fuera de las capitales el estándar suma dos o tres días hábiles y el express no siempre cotiza; si no cotiza, te lo decimos antes de cobrar, no después.',
      },
      {
        heading: 'Qué llega en la caja',
        body: 'El celular sellado de fábrica con su packaging original, la factura a tu nombre y el certificado de garantía. No abrimos las cajas ni sacamos accesorios.',
      },
    ],
  },
  devoluciones: {
    eyebrow: 'Ayuda',
    title: 'Cambios y devoluciones',
    intro:
      'Treinta días corridos desde que recibís el pedido, sin tener que explicar por qué. El plazo legal son diez; nosotros ponemos el triple.',
    parent: { label: 'Ayuda', to: '/ayuda/faq' },
    blocks: [
      {
        heading: 'Cómo se devuelve',
        body: 'Escribís a devoluciones@meridiano.example con el código del pedido y te mandamos una etiqueta paga. No adelantás el flete.',
      },
      {
        heading: 'En qué estado',
        body: 'Con todos los accesorios y el packaging. Que lo hayas usado no es un problema: un celular se prueba usándolo. Si llega con daños de uso descontamos la depreciación y te lo decimos antes de gestionar nada.',
      },
      {
        heading: 'Cuándo se devuelve la plata',
        body: 'En un plazo máximo de 72 horas desde que el paquete entra al depósito, por el mismo medio con el que pagaste.',
      },
      {
        heading: 'Garantía de 3 años',
        body: 'Cubre repuestos y mano de obra. Las reparaciones se hacen en nuestro taller y no se mandan afuera, así que el plazo promedio es de siete días y no de un mes.',
      },
      {
        heading: 'Qué no cubre',
        body: 'Roturas de pantalla por caída, daños por líquidos por encima de la certificación del equipo y desgaste normal de batería por debajo del 80 % después del segundo año.',
      },
    ],
  },
  faq: {
    eyebrow: 'Ayuda',
    title: 'Preguntas frecuentes',
    intro: 'Lo que más nos preguntan por teléfono, contestado igual que lo contestaríamos ahí.',
    blocks: [
      {
        heading: '¿Los celulares son originales y nuevos?',
        body: 'Sí. Importación directa, sellados de fábrica y con garantía oficial en el país. No vendemos reacondicionados ni unidades de exhibición; si algún día lo hacemos, va a estar marcado como tal en la ficha.',
      },
      {
        heading: '¿Vienen liberados?',
        body: 'Todos. No hay bloqueo de compañía ni aplicaciones agregadas por nosotros.',
      },
      {
        heading: '¿Puedo financiar la compra?',
        body: 'Sí, en 24 cuotas sin interés y sin anticipo, sujeto a aprobación. La cuota aparece calculada en cada ficha.',
      },
      {
        heading: '¿Toman mi celular actual como parte de pago?',
        body: 'Sí. Lo tasamos en el momento con el precio a la vista y el importe se descuenta del total antes de pagar, no después en forma de crédito.',
      },
      {
        heading: '¿Qué pasa si baja de precio después de comprarlo?',
        body: 'Si baja dentro de los 15 días siguientes a tu compra, te devolvemos la diferencia. Alcanza con escribirnos con el código del pedido.',
      },
      {
        heading: '¿Hacen factura A para empresas?',
        body: 'Sí. Poné el CUIT y la razón social en el campo de dirección y la emitimos automáticamente.',
      },
    ],
  },
  nosotros: {
    eyebrow: 'La casa',
    title: 'Quiénes somos',
    intro:
      'Meridiano es un distribuidor multimarca de telefonía con depósito propio en CABA. Doce fabricantes, cuarenta y ocho referencias y ninguna marca a la que defender.',
    blocks: [
      {
        heading: 'Por qué multimarca',
        body: 'Una tienda oficial tiene que decirte que su celular es el mejor. Nosotros no: si el Pixel saca mejores fotos que el iPhone a ese precio, lo dice la ficha del iPhone. Es la única ventaja real de no pertenecer a nadie.',
      },
      {
        heading: 'Qué vendemos y qué no',
        body: 'Sólo equipos nuevos, sellados y con garantía oficial en el país. No vendemos reacondicionados, ni importaciones grises, ni unidades de exhibición.',
      },
      {
        heading: 'El taller',
        body: 'Las reparaciones en garantía se hacen acá, con técnicos propios y repuestos originales. Es lo que permite prometer siete días promedio en lugar del mes largo que tarda un envío al servicio del fabricante.',
      },
      {
        heading: 'El local',
        body: 'Av. Corrientes 1424, CABA. De lunes a sábado, de diez a nueve. Podés retirar un pedido, tasar un celular usado o simplemente agarrar tres modelos y compararlos en la mano.',
      },
    ],
  },
  guia: {
    eyebrow: 'Guía',
    title: 'Cómo elegir celular',
    intro:
      'Cinco preguntas, por orden de importancia. Contestadas las cinco, el catálogo se reduce a tres o cuatro modelos y la decisión deja de dar fiaca.',
    blocks: [
      {
        heading: '1. ¿Venís de iPhone o de Android?',
        body: 'Es la pregunta que más pesa y la que menos se hace. Cambiar de sistema significa mover mensajes, contraseñas y suscripciones, y perder lo que hayas comprado en la otra tienda de aplicaciones. Si no tenés un motivo concreto, quedate donde estás.',
      },
      {
        heading: '2. ¿Cuánto tiempo lo vas a tener?',
        body: 'Si son dos años, casi cualquier gama media sirve. Si son cuatro o cinco, el criterio que manda es cuántos años de actualizaciones promete el fabricante: Apple da cinco o seis, Google y Samsung siete, y el resto se mueve entre dos y cinco.',
      },
      {
        heading: '3. ¿Sacás fotos o sacás fotos en serio?',
        body: 'Casi todos los celulares por encima de los cuatrocientos cincuenta mil sacan buenas fotos con buena luz. La diferencia aparece de noche y con zoom. Si el zoom te importa, buscá "teleobjetivo" o "periscopio" en la ficha; si sólo dice "digital", no cuenta.',
      },
      {
        heading: '4. ¿Te llega la batería al final del día?',
        body: 'Por debajo de 4.500 mAh vas justo si usás el celular todo el día para mapas o video. Por encima de 5.500 mAh casi cualquiera llega a dos días. La carga rápida importa más que la capacidad si tenés enchufe a mano: 90 W son veinte minutos.',
      },
      {
        heading: '5. ¿Cuánto pesa en el bolsillo?',
        body: 'Doscientos treinta gramos y seis pulgadas y nueve se notan, sobre todo de noche en la cama y en un bolsillo de pantalón. Si venís de un celular chico, pasá por el local y agarralo antes de decidir.',
      },
    ],
  },
  contacto: {
    eyebrow: 'Contacto',
    title: 'Hablar con alguien',
    intro:
      'Contesta una persona, no un formulario que se pierde. El horario es el del local: de lunes a sábado, de diez a nueve.',
    blocks: [
      {
        heading: 'Teléfono',
        body: '011 4000-0000. Es el número del mostrador; si hay cola tarda, pero atiende quien te va a vender.',
      },
      {
        heading: 'Mail',
        body: 'hola@meridiano.example para consultas de compra y devoluciones@meridiano.example para devoluciones y garantías. Respondemos en menos de 24 horas hábiles.',
      },
      {
        heading: 'Local',
        body: 'Av. Corrientes 1424, CABA. Estacionamiento en la puerta y todos los modelos del catálogo prendidos y sin cables antirrobo.',
      },
      {
        heading: 'Empresas y cantidades grandes',
        body: 'Para pedidos de más de diez unidades escribí a empresas@meridiano.example con el modelo y la cantidad y te pasamos precio en el día.',
      },
    ],
  },
}

export default function InfoPage() {
  const { topic } = useParams()
  const { pathname } = useLocation()

  /*
    El slug llega de dos sitios: `/ayuda/:topic` lo trae como parámetro y
    `/nosotros`, `/guia` y `/contacto` lo llevan en la propia ruta. Resolverlo
    aquí evita duplicar la tabla de contenidos en dos componentes.
  */
  const key = topic ?? pathname.replace(/^\//, '')
  const content = TOPICS[key]

  if (!content) return <NotFoundPage />

  const crumbs: Crumb[] = [{ label: 'Inicio', to: '/' }]
  if (content.parent) crumbs.push(content.parent)
  crumbs.push({ label: content.title })

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-8">
      <Breadcrumbs items={crumbs} />

      <header className="mt-8 border-b border-hairline pb-10">
        <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">{content.eyebrow}</p>
        <h1 className="display-lg mt-4">{content.title}</h1>
        <p className="body-lg mt-5 text-ink-soft">{content.intro}</p>
      </header>

      <div className="divide-y divide-hairline">
        {content.blocks.map((block, index) => (
          <Reveal key={block.heading} index={index % 3} className="py-8">
            <h2 className="text-lg font-medium tracking-tight">{block.heading}</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">{block.body}</p>
          </Reveal>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button to="/catalogo" withArrow>
          Ver el catálogo
        </Button>
        <Button to="/contacto" variant="ghost">
          Hablar con alguien
        </Button>
      </div>
    </div>
  )
}
