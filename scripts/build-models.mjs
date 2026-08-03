/*
  Compila `model-source/*.glb` a `public/models/`.

  Cada modelo pasa por dos etapas:

    1. `optimize-model.mjs`, que reencoda las texturas a WebP con el espacio de
       color forzado. Va aparte porque la CLI de gltf-transform no puede hacer
       esta mitad: varios PNG exportados desde Sketchfab traen un espacio de
       color que libvips rechaza ("parameter space not set"), y tanto
       `--texture-compress` como `resize` abortan antes de escribir nada.

    2. `gltf-transform optimize` con Draco para la geometría.

  Las exclusiones de la segunda etapa son necesarias y valen los kilobytes que
  cuestan. Dos son de aspecto: `prune-solid-textures` confunde el cristal de la
  cámara con un color plano y borra el detalle de las lentes, y `simplify`
  facetea la silueta redondeada, que es lo primero que el ojo lee en un teléfono.

  Las otras tres son las que hacen que el modelo siga siendo direccionable desde
  el código. `src/lib/models3d.ts` localiza las piezas recolorables por nombre de
  material y, en un GLB que trae dos teléfonos, la que hay que conservar por
  nombre de nodo. Los tres pasos por defecto destruyen justo eso:

    - `palette` funde materiales de color plano en un atlas y los renombra a
      "PaletteMaterial001". El 13 Pro Max perdía así "Body", "Frame" y "Logo",
      y con ellos toda posibilidad de repintarlo.
    - `flatten` colapsa la jerarquía, y con ella el nodo que separa el teléfono
      de espaldas del de frente en un GLB que sea lámina de producto.
    - `join` va más lejos y fusiona las mallas de los dos teléfonos en una, con
      lo que ya no hay nada que aislar.

  Lo que se paga por conservarlos son unos pocos KB por modelo. Perderlos
  costaba la función entera.

  Uso:
    node scripts/build-models.mjs          # todos
    node scripts/build-models.mjs 16-pro   # sólo uno
*/
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/*
  `texture` es el lado mayor en píxeles tras el reescalado.

  512 le basta al 17 Pro y al 15 Pro, cuyos mapas son detalles pequeños sobre un
  cuerpo que ya va coloreado por material. El 16 Pro, con el acabado cocido en la
  textura, necesita 1024: ahí el mapa no es un detalle, es todo el aspecto del
  teléfono, y a 512 el aluminio cepillado se convierte en una mancha.
*/
const MODELS = [
  {
    id: '17-pro-max',
    source: 'iphone_17_pro_max.glb',
    out: 'iphone_17_pro_max.glb',
    texture: 512,
  },
  { id: '17-pro', source: 'iphone_17_pro.source.glb', out: 'iphone_17_pro.glb', texture: 512 },
  { id: 'air', source: 'iphone_air.glb', out: 'iphone_air.glb', texture: 512 },
  { id: '16-pro', source: 'iphone_16_pro.glb', out: 'iphone_16_pro.glb', texture: 1024 },
  { id: '15-pro', source: 'iphone_15_pro.glb', out: 'iphone_15_pro.glb', texture: 512 },
  {
    id: '13-pro-max',
    source: 'apple_iphone_13_pro_max.glb',
    out: 'apple_iphone_13_pro_max.glb',
    texture: 512,
  },
]

const only = process.argv.slice(2)
const selected = only.length ? MODELS.filter((m) => only.includes(m.id)) : MODELS
if (!selected.length) {
  console.error(`sin coincidencias. ids: ${MODELS.map((m) => m.id).join(', ')}`)
  process.exit(1)
}

mkdirSync(join(root, 'public/models'), { recursive: true })

const kb = (n) => `${(n / 1024).toFixed(0)} KB`
const run = (cmd, args) =>
  execFileSync(cmd, args, { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], shell: true })

let totalOut = 0

for (const model of selected) {
  const source = join(root, 'model-source', model.source)
  const target = join(root, 'public/models', model.out)
  // Junto al destino y no en el temporal del sistema: gltf-transform resuelve
  // rutas relativas al archivo de entrada.
  const staging = join(root, 'public/models', `_staging_${model.out}`)

  console.log(`\n=== ${model.id}`)
  const before = statSync(source).size

  try {
    run('node', ['scripts/optimize-model.mjs', source, staging, String(model.texture)])
    run('npx', [
      'gltf-transform',
      'optimize',
      staging,
      target,
      '--compress',
      'draco',
      '--texture-compress',
      'false',
      '--prune-solid-textures',
      'false',
      '--simplify',
      'false',
      '--palette',
      'false',
      '--flatten',
      'false',
      '--join',
      'false',
    ])
  } finally {
    rmSync(staging, { force: true })
  }

  const after = statSync(target).size
  totalOut += after
  console.log(`${model.out}: ${kb(before)} -> ${kb(after)}`)
}

console.log(`\ntotal servido: ${kb(totalOut)}`)
