/*
  Model optimisation pass.

  The gltf-transform CLI cannot do the texture half of this on its own here:
  several of the Sketchfab-exported PNGs carry a colourspace libvips refuses
  ("parameter space not set"), so `--texture-compress` and `resize` both abort
  before writing anything. This script re-encodes every texture through sharp
  with the colourspace forced, which fixes the broken ones and downsizes all of
  them in the same pass.

  Run the CLI afterwards for Draco:
    gltf-transform optimize <in> <out> --compress draco --texture-compress false

  Usage: node scripts/optimize-model.mjs <input.glb> <output.glb> [maxSize]
*/
import { NodeIO } from '@gltf-transform/core'
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions'
import sharp from 'sharp'

const [input, output, sizeArg] = process.argv.slice(2)
if (!input || !output) {
  console.error('usage: node scripts/optimize-model.mjs <input.glb> <output.glb> [maxSize]')
  process.exit(1)
}
const maxSize = Number(sizeArg ?? 512)

const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS)
const document = await io.read(input)

let before = 0
let after = 0
let repaired = 0

for (const texture of document.getRoot().listTextures()) {
  const image = texture.getImage()
  if (!image) continue
  before += image.byteLength

  try {
    const pipeline = sharp(Buffer.from(image), { unlimited: true })
    const meta = await pipeline.metadata()

    const encoded = await pipeline
      // The explicit conversion is the actual repair: it gives libvips the
      // interpretation the malformed header never declared.
      .toColourspace('srgb')
      .resize({
        width: Math.min(meta.width ?? maxSize, maxSize),
        height: Math.min(meta.height ?? maxSize, maxSize),
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 88, effort: 6 })
      .toBuffer()

    texture.setImage(new Uint8Array(encoded)).setMimeType('image/webp')
    after += encoded.byteLength
    repaired += 1
  } catch (error) {
    // A texture that cannot be re-encoded is left exactly as authored rather
    // than dropped — a missing map is far worse than an oversized one.
    console.warn(`  ! kept original for texture ${texture.getName() || '(unnamed)'}: ${error.message}`)
    after += image.byteLength
  }
}

await io.write(output, document)

const kb = (n) => `${(n / 1024).toFixed(1)} KB`
console.log(`textures: ${repaired}/${document.getRoot().listTextures().length} re-encoded at <=${maxSize}px`)
console.log(`texture bytes: ${kb(before)} -> ${kb(after)}`)
