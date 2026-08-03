/*
  Registro de los GLB que el escenario 3D puede servir.

  Hasta ahora el proyecto servía exactamente un modelo —el chasis del 17 Pro— y
  toda la gama de Apple se pintaba encima de él cambiando el color. Se notaba:
  ocho entradas en "La gama en 3D" y un único teléfono girando detrás de todas.

  Cada GLB viene de un autor distinto, así que ninguno de los tres supuestos que
  el código daba por hechos se sostiene entre archivos:

    - Los nombres de material no se parecen en nada. Uno usa "Material.004",
      otro "Aluminum_-_Anodized_Glossy_Blue" y otro un único "phone16pro" para
      el teléfono entero.
    - No todos miran para el mismo lado con la misma rotación.
    - No todos son recolorables: los que traen el color cocido en la textura
      no se pueden repintar sin ensuciar también la pantalla y las lentes.

  Este módulo es donde vive esa diferencia, para que `PhoneModel` no tenga que
  saber de qué archivo viene lo que está pintando. Es data pura y a propósito no
  importa nada de `three`: lo lee tanto el catálogo como el canvas.
*/

export type Model3dId = '17-pro-max' | '17-pro' | 'air' | '16-pro' | '15-pro' | '13-pro-max'

export type Model3dAsset = {
  url: string
  /**
   * Materiales del chasis trasero. Reciben `finish.body`.
   *
   * Vacío significa que el modelo no se puede repintar; ver `bakedFinish`.
   */
  body: string[]
  /** Marco, botones y meseta de cámara. Reciben `finish.rail`. */
  rail: string[]
  /** Materiales de la pantalla apagada. Reciben `screenTint`. */
  screen: string[]
  /**
   * Brillo medio del mapa de color base, donde un material recolorable lleva
   * textura. El color del material multiplica al mapa en vez de sustituirlo, así
   * que pintar el color objetivo tal cual se queda corto y arrastra el tinte del
   * mapa; dividir por esta media devuelve el resultado al color pedido.
   *
   * Sólo hace falta en los modelos cuyos materiales recolorables tienen mapa.
   */
  mapAlbedo?: number
  /**
   * El GLB trae varios teléfonos en la misma escena (una lámina de producto con
   * el frente y el dorso). Sólo se conserva este nodo raíz.
   */
  isolate?: string
  /**
   * Giro extra, en radianes, para que todos los modelos enseñen la espalda con
   * la misma pose. Las poses de `stage.tsx` están escritas contra el 17 Pro; sin
   * esto, un modelo exportado mirando al revés enseñaría la pantalla justo donde
   * los demás enseñan la cámara.
   *
   * Es siempre relativo al 17 Pro, que es la referencia y por eso no lleva. Los
   * valores están medidos, no estimados: renderizando los seis GLB con la misma
   * normalización y el mismo ángulo, el Air y el 16 Pro caen ya alineados, y el
   * 15 Pro, el 13 Pro Max y el 17 Pro Max se exportaron justo del revés.
   */
  yawOffset?: number
  /**
   * El color va cocido en la textura y no se puede repintar. El selector de
   * acabados se apaga mientras uno de estos está en el escenario, en lugar de
   * ofrecer tres colores que no hacen nada.
   */
  bakedFinish?: boolean
  /**
   * El centro del módulo de cámara, para que el escenario pueda acercarse a él
   * en lugar de al centro del teléfono.
   *
   * Va en las coordenadas del grupo: el teléfono ya normalizado —4,2 unidades
   * por su lado largo— y ya con el `yawOffset` aplicado, que es exactamente el
   * espacio en el que el rig compone la pose. Los valores están medidos sobre
   * el GLB servido, no estimados; el 17 Pro y el 17 Pro Max caen en el mismo
   * punto porque son el mismo diseño, y eso es lo que confirma que el giro del
   * Pro Max está bien puesto.
   *
   * Sólo lo llevan los modelos a los que alguna sección se acerca. Sin él, el
   * acercamiento se hace contra el centro del chasis, que es el comportamiento
   * de siempre.
   */
  cameraFocus?: [x: number, y: number, z: number]
}

/**
 * El modelo con el que abre la página, y el único que se precarga antes de la
 * primera pintura.
 *
 * Es el del primer producto de `STAGE_MODELS`, o sea el que la portada monta en
 * el hero. Vive aquí y no en el catálogo para que `PhoneModel` pueda pedirlo sin
 * arrastrar los datos de producto al módulo del canvas.
 */
export const INITIAL_MODEL_3D: Model3dId = '17-pro-max'

export const MODELS_3D: Record<Model3dId, Model3dAsset> = {
  /*
    El que abre la página. Dieciséis materiales sin textura en todas las piezas
    grandes, que es el caso cómodo, y con nombres que sí dicen algo: los tres
    `color*` son las piezas pintables y el resto es cristal, lentes y logo.

    El reparto no es el mismo que en el 17 Pro porque el teléfono tampoco lo es.
    Aquí el chasis es unibody: `17ProMax_color` es a la vez la trasera y los
    cantos —el 47% de su superficie mira al dorso y el 45% de lado—, y
    `17ProMax_color2` es la ventana inferior de la espalda. Los dos van al color
    del cuerpo, que es lo que hace que la pieza se lea como una sola. El marco
    se queda con `17ProMax_color3`, que es el filete lateral: un 83% de su
    superficie mira de canto, y es justo la banda que el acabado aclara un punto.

    `17ProMax_Screen` sí lleva mapa —el fondo de pantalla—, así que el tinte lo
    multiplica en vez de sustituirlo, igual que en el 13 Pro Max.
  */
  '17-pro-max': {
    url: '/models/iphone_17_pro_max.glb',
    body: ['17ProMax_color', '17ProMax_color2'],
    rail: ['17ProMax_color3'],
    screen: ['17ProMax_Screen'],
    /*
      Se exportó mirando a cámara: su pantalla cae en −Z y la del 17 Pro está en
      +Z. Media vuelta lo pone de espaldas como el resto, y la prueba de que la
      media vuelta es la correcta y no un cuarto está en `cameraFocus`: girado,
      su módulo de cámara aterriza en el mismo punto que el del 17 Pro, que es
      el mismo teléfono en pequeño.
    */
    yawOffset: Math.PI,
    cameraFocus: [0.375, 1.494, -0.142],
  },

  /*
    El original. Dieciséis materiales, de los que sólo dos están sin texturizar
    y llevan un baseColorFactor recolorable; el resto es cristal de cámara,
    rejilla del USB y tornillos, y hay que dejarlos exactamente como se
    exportaron. `Rim_Buttons` sí lleva mapa —un gris azulado— y es la banda
    lateral, que en tres cuartos es la pieza que el ojo lee como "el color del
    teléfono", así que entra igual y compensa con `mapAlbedo`.
  */
  '17-pro': {
    url: '/models/iphone_17_pro.glb',
    body: ['Material.004'],
    rail: ['Material.002', 'Rim_Buttons'],
    screen: ['Screen_BG'],
    mapAlbedo: 0.9,
    cameraFocus: [0.376, 1.511, -0.002],
  },

  /*
    Materiales con nombres de biblioteca de render, ninguno texturizado en las
    piezas grandes, que es el caso cómodo: el aluminio es el cuerpo entero y los
    dos aceros son marco y botones.
  */
  air: {
    url: '/models/iphone_air.glb',
    body: ['Aluminum_-_Anodized_Glossy_Blue'],
    rail: ['Steel_-_Satin', 'Steel_-_Satin_1'],
    screen: ['Glass_-_Heavy_Color'],
    /*
      Un cuarto de vuelta, no media: es el único export cuyo eje fino es X en
      vez de Z, o sea que está tumbado de lado respecto a los otros cuatro. La
      pantalla mira a +X —`Glass_-_Heavy_Color` ocupa ese lado y la barra de
      cámara el contrario—, y girar −π/2 sobre Y es lo que lleva +X a +Z, que es
      donde el 17 Pro tiene la suya.
    */
    yawOffset: -Math.PI / 2,
  },

  /*
    Un solo material para el teléfono entero, con color, metalicidad, rugosidad y
    normales resueltos en mapas. Es el modelo mejor resuelto de los seis y el
    que menos se deja tocar: multiplicar un color encima teñiría por igual el
    chasis, la pantalla y las lentes.
  */
  '16-pro': {
    url: '/models/iphone_16_pro.glb',
    body: [],
    rail: [],
    screen: [],
    bakedFinish: true,
  },

  /*
    Treinta y siete materiales con nombres de hash de Sketchfab, así que aquí no
    hay nada que deducir del nombre: las tres piezas de abajo se identificaron
    renderizando el GLB con una a una en magenta. `oZRkkORNzkufnGD` es la tapa
    trasera, `eShKpuMNVJTRrgg` el marco con los botones y `bCgzXjHOanGdTFV` la
    meseta de la cámara.

    Las dos piezas del marco llevan mapa de color y son las dos oscuras —medias
    de 66 y 56 sobre 255—, de ahí un `mapAlbedo` mucho más bajo que el del 17
    Pro; sin él, un titanio natural sale casi negro.

    La pantalla no entra en `screen` y es a propósito: el fondo va en el canal
    emisivo, no en el color base, así que `screenTint` no tendría nada que
    multiplicar. Lo que trae el GLB ya es el fondo de titanio apagado que el
    resto de la gama imita a mano.
  */
  '15-pro': {
    url: '/models/iphone_15_pro.glb',
    body: ['oZRkkORNzkufnGD', 'yhcAXNGcJWCqtIS'],
    rail: ['eShKpuMNVJTRrgg', 'bCgzXjHOanGdTFV'],
    screen: [],
    mapAlbedo: 0.25,
    yawOffset: Math.PI,
  },

  /*
    Veinte materiales con nombres explícitos, casi todos sin textura, así que es
    el más maleable del conjunto. Se exportó mirando a cámara mientras el resto
    mira de espaldas, de ahí la media vuelta.
  */
  '13-pro-max': {
    url: '/models/apple_iphone_13_pro_max.glb',
    body: ['Body'],
    rail: ['Frame', 'Frame2', 'Camera_Frame', 'Camera_Frame.001', 'Logo'],
    screen: ['Wallpaper'],
    yawOffset: Math.PI,
  },
}

/**
 * El decodificador Draco.
 *
 * Los GLB van comprimidos con Draco, así que es obligatorio: sin él GLTFLoader
 * rechaza el archivo y el fallo aparece como un error de parseo sin relación. Se
 * sirve desde `public/draco/` en vez del CDN de gstatic para que la página no
 * tenga dependencias de terceros en tiempo de ejecución.
 *
 * Para regenerar los modelos: `npm run model:optimize`.
 */
export const DRACO_PATH = '/draco/'
