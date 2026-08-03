import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import {
  Box3,
  Color,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type Texture,
} from 'three'
import type { Finish } from '@/lib/catalog'
import {
  DRACO_PATH,
  INITIAL_MODEL_3D,
  MODELS_3D,
  type Model3dAsset,
  type Model3dId,
} from '@/lib/models3d'

/** La respuesta de superficie declarada para una pieza concreta, si la hay. */
type SurfaceOverride = NonNullable<Model3dAsset['surface']>[string]

/** Target height in world units, so framing does not depend on the GLB's authored scale. */
const TARGET_HEIGHT = 4.2

/**
 * How much the environment map contributes, over three.js's default of 1.
 *
 * This is the single biggest lever on whether the phone reads as metal or as
 * painted plastic, and it was the main thing wrong with the old render: at 1 the
 * body integrated so little of the environment that the whole back panel came
 * out one flat value, with the finish colour doing all the work. Pushed here,
 * the narrow lightformers in `GlobalStage` actually show up as speculars.
 */
const ENV_INTENSITY = 2

/**
 * Ceramic Shield is a sheet of glass sitting over the coloured chassis, and a
 * plain `MeshStandardMaterial` has no way to express that: one lobe has to serve
 * as both the glass highlight and the metal underneath, so it ends up doing
 * neither. A clearcoat adds the second, sharper specular lobe on top of the
 * body's own, which is exactly the "wet" edge a phone has in a shop window.
 */
const CLEARCOAT = 1
const CLEARCOAT_ROUGHNESS = 0.06

type PhoneModelProps = {
  model3d: Model3dId
  finish: Finish
  /** Multiplies the authored wallpaper down to a dim neutral for this model. */
  screenTint: string
  /**
   * Fires once the glTF has resolved. This is the reliable readiness signal:
   * `useProgress` never fires at all when the asset is already in the loader
   * cache.
   */
  onReady?: () => void
}

/**
 * Promotes a standard material to a physical one, preserving what the GLB
 * authored.
 *
 * `MeshPhysicalMaterial.copy()` cannot be used for this. It extends
 * `MeshStandardMaterial`, so it type-checks, but its `copy` reads physical-only
 * fields off the source and a standard material has none of them - every one
 * lands as `undefined` and the material renders black. Hence the explicit list.
 */
function toPhysical(source: MeshStandardMaterial, surface?: SurfaceOverride) {
  const physical = new MeshPhysicalMaterial()
  physical.name = source.name
  // Cloned, not aliased: these are the cached glTF's own objects, and writing a
  // finish through them would repaint every future consumer of the same URL.
  physical.color = source.color.clone()
  physical.normalScale = source.normalScale.clone()
  physical.map = source.map
  physical.normalMap = source.normalMap
  physical.roughnessMap = source.roughnessMap
  physical.metalnessMap = source.metalnessMap
  physical.aoMap = source.aoMap
  physical.aoMapIntensity = source.aoMapIntensity
  physical.metalness = source.metalness
  physical.roughness = source.roughness
  physical.transparent = source.transparent
  physical.opacity = source.opacity
  physical.side = source.side
  /*
    El barniz es lo primero que una pieza puede querer no tener: anodizado y
    cristal se distinguen tanto por la capa de encima como por la rugosidad de
    debajo. Va aquí y no en el efecto que pinta porque, a diferencia de la
    metalicidad y la rugosidad, el acabado nunca lo toca: se escribe una vez y
    sobrevive a los cambios de color.
  */
  physical.clearcoat = surface?.clearcoat ?? CLEARCOAT
  physical.clearcoatRoughness = CLEARCOAT_ROUGHNESS
  return physical
}

/**
 * Sube el filtrado anisotrópico de los mapas de un material al máximo que
 * permita la tarjeta.
 *
 * El filtro trilineal por defecto muestrea un cuadrado, y en cuanto una
 * superficie se ve muy escorada el píxel ya no cubre un cuadrado en la textura
 * sino una tira larga y fina. Muestrear un cuadrado ahí es promediar de más en
 * un eje y de menos en el otro: los mapas de normales y de rugosidad se
 * emborronan justo donde el chasis se va de canto, que en una pose de tres
 * cuartos es media espalda del teléfono. El resultado es un aluminio que se
 * apaga hacia el borde en vez de estirar el reflejo.
 *
 * Las texturas vienen de la caché del cargador y aquí sí se escriben en el
 * original, no en una copia: a diferencia del color de un acabado, esto no es
 * una decisión de esta instancia sino un ajuste de calidad idéntico para
 * cualquiera que abra el mismo archivo. Duplicar la textura para cambiarlo
 * costaría otra subida a la GPU a cambio de exactamente el mismo píxel.
 */
function sharpen(material: MeshStandardMaterial, anisotropy: number) {
  const maps: (Texture | null)[] = [
    material.map,
    material.normalMap,
    material.roughnessMap,
    material.metalnessMap,
    material.aoMap,
    material.emissiveMap,
  ]
  for (const map of maps) {
    if (!map || map.anisotropy >= anisotropy) continue
    map.anisotropy = anisotropy
    map.needsUpdate = true
  }
}

/**
 * Trims the scene down to the one phone a multi-phone GLB is supposed to
 * contribute.
 *
 * Some sources are product sheets rather than models: a single GLB holding two
 * phones, one from the back and one from the front, sitting side by side. Only
 * the named node survives, and it is re-parented to the root so the discarded
 * sibling's transform cannot drag it off-centre.
 */
function isolate(scene: Object3D, name: string) {
  const keep = scene.getObjectByName(name)
  if (!keep) {
    // A rename in the asset pipeline is the likely cause, and silently showing
    // two phones is worse than showing the whole scene and saying why.
    console.warn(`models3d: no existe el nodo "${name}"; se usa la escena completa`)
    return scene
  }
  keep.removeFromParent()
  const root = new Object3D()
  root.add(keep)
  return root
}

/**
 * The one phone on the page.
 *
 * The material work is driven entirely by the asset's entry in `MODELS_3D`,
 * because the six GLBs come from six authors and agree on nothing: material
 * names, facing and whether the finish is paintable at all differ per file. The
 * clone is not about keeping canvases from repainting each other - there is only
 * one - it is about not mutating `useGLTF`'s globally cached materials, which
 * would leak the last finish into any future consumer of the same URL.
 */
export function PhoneModel({ model3d, finish, screenTint, onReady }: PhoneModelProps) {
  const asset: Model3dAsset = MODELS_3D[model3d]
  const { scene } = useGLTF(asset.url, DRACO_PATH)
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())

  const { model, body, rails, screens } = useMemo(() => {
    const model = asset.isolate ? isolate(scene.clone(true), asset.isolate) : scene.clone(true)
    const body: MeshStandardMaterial[] = []
    const rails: MeshStandardMaterial[] = []
    const screens: MeshStandardMaterial[] = []

    model.traverse((child) => {
      if (!(child instanceof Mesh)) return

      const source = Array.isArray(child.material) ? child.material : [child.material]
      const cloned = source.map((mat: MeshStandardMaterial) => {
        const isBody = asset.body.includes(mat.name)
        const isRail = asset.rail.includes(mat.name)

        /*
          Only the painted pieces get promoted. Camera glass, the USB grille and
          the screws are already doing the right thing, and a clearcoat on all
          sixteen materials would be pure cost for no visible change.
        */
        const copy =
          isBody || isRail
            ? toPhysical(mat, asset.surface?.[mat.name])
            : (mat.clone() as MeshStandardMaterial)
        copy.envMapIntensity = ENV_INTENSITY
        sharpen(copy, anisotropy)

        if (isBody) body.push(copy)
        if (isRail) rails.push(copy)
        if (asset.screen.includes(copy.name)) screens.push(copy)
        return copy
      })
      child.material = Array.isArray(child.material) ? cloned : cloned[0]
    })

    // Normalise: centre on the origin and scale to a predictable height.
    const box = new Box3().setFromObject(model)
    const size = box.getSize(new Vector3())
    const centre = box.getCenter(new Vector3())
    /*
      Against the longest side rather than against Y. Every one of these GLBs
      stands upright once its node transforms are applied, so in practice the
      longest side *is* the height - but two of them are authored lying down and
      carry the rotation on a parent node, and reading Y off a source that ever
      loses that transform would scale a 7 mm thickness up to 4.2 units and fill
      the viewport with the inside of a phone.
    */
    const longest = Math.max(size.x, size.y, size.z) || 1
    const scale = TARGET_HEIGHT / longest

    model.position.set(-centre.x * scale, -centre.y * scale, -centre.z * scale)
    model.scale.setScalar(scale)

    /*
      Facing correction, applied on a wrapper rather than on the model itself.
      The poses in `stage.tsx` are written once against the 17 Pro; a GLB
      exported facing the other way would otherwise show its screen at every
      angle where the rest of the lineup shows its cameras.

      It has to be a wrapper because the centring above is a translation, and a
      local matrix composes as T * R * S - putting the yaw on the same object
      would rotate the centring offset with it and swing the phone off the
      origin by twice its own centre.
    */
    const root = new Object3D()
    root.add(model)
    root.rotation.y = asset.yawOffset ?? 0

    return { model: root, body, rails, screens }
  }, [scene, asset, anisotropy])

  /*
    Colour is written straight onto the material rather than swapping materials,
    so the GPU never re-uploads geometry when the finish changes.
  */
  useEffect(() => {
    const paint = (materials: MeshStandardMaterial[], hex: string) => {
      for (const material of materials) {
        const colour = new Color(hex)
        /*
          Where a base-colour map exists the material colour multiplies it, so
          painting the raw target lands short and picks up the map's cast.
          Dividing by the map's average brightness puts the rendered result back
          on the intended colour.
        */
        if (material.map && asset.mapAlbedo) colour.multiplyScalar(1 / asset.mapAlbedo)
        material.color = colour
        /*
          El acabado pone la superficie salvo donde el modelo diga otra cosa.
          El color sí es siempre del acabado —el tinte del anodizado y el del
          cristal que lleva encima son el mismo— y lo que cambia es cómo
          responde cada pieza a la luz; ver `surface` en `models3d.ts`.
        */
        const surface = asset.surface?.[material.name]
        material.metalness = surface?.metalness ?? finish.metalness
        material.roughness = surface?.roughness ?? finish.roughness
        material.needsUpdate = true
      }
    }
    paint(body, finish.body)
    paint(rails, finish.rail)
  }, [body, rails, finish, asset])

  useEffect(() => {
    for (const screen of screens) {
      screen.color = new Color(screenTint)
      screen.needsUpdate = true
    }
  }, [screens, screenTint])

  // Materials are cloned per instance, so this instance owns their disposal.
  useEffect(() => {
    const owned = [...body, ...rails, ...screens]
    return () => {
      for (const material of owned) material.dispose()
    }
  }, [body, rails, screens])

  // Runs only after Suspense has resolved the glTF, cached or not.
  useEffect(() => {
    onReady?.()
  }, [onReady])

  return <primitive object={model} />
}

/*
  Only the first model is preloaded. The other five are well over a megabyte
  between them and none of them can appear until the lineup is scrolled to, so
  paying for them during the hero's first paint would be spending the page's
  opening budget on something nobody has asked to see yet; `GlobalStage` warms
  them on idle.
*/
useGLTF.preload(MODELS_3D[INITIAL_MODEL_3D].url, DRACO_PATH)
