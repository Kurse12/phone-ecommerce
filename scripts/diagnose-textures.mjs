import { NodeIO } from '@gltf-transform/core'
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions'
import sharp from 'sharp'

const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS)
const doc = await io.read(process.argv[2])
const root = doc.getRoot()
const textures = root.listTextures()

// Which slot each texture feeds, so colour maps can be told from data maps.
const slots = new Map()
for (const material of root.listMaterials()) {
  const pairs = [
    ['baseColor', material.getBaseColorTexture?.()],
    ['metallicRoughness', material.getMetallicRoughnessTexture?.()],
    ['normal', material.getNormalTexture?.()],
    ['occlusion', material.getOcclusionTexture?.()],
    ['emissive', material.getEmissiveTexture?.()],
  ]
  for (const [slot, tex] of pairs) {
    if (!tex) continue
    const key = textures.indexOf(tex)
    slots.set(key, `${(slots.get(key) ?? '')}${material.getName()}:${slot} `)
  }
}

for (let i = 0; i < textures.length; i++) {
  const image = textures[i].getImage()
  if (!image) continue
  const s = sharp(Buffer.from(image), { unlimited: true })
  const meta = await s.metadata()
  const stats = await s.stats().catch(() => null)
  const means = stats ? stats.channels.map((c) => c.mean.toFixed(1)).join(',') : 'n/a'
  console.log(
    `#${String(i).padStart(2)} ${meta.format} ${meta.width}x${meta.height} ` +
      `space=${meta.space} ch=${meta.channels} depth=${meta.depth} alpha=${meta.hasAlpha} ` +
      `means=[${means}]  <- ${slots.get(i) ?? '(unused)'}`,
  )
}
