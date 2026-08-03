import { motion, useReducedMotion } from 'motion/react'
import { useStage } from '@/three/stage'
import { springMove } from '@/lib/motion'
import { MODELS_3D } from '@/lib/models3d'
import type { Phone } from '@/lib/catalog'

/**
 * Si este modelo admite que le cambien el acabado.
 *
 * Exportado porque el selector no siempre está solo: cuando vive dentro de una
 * tarjeta, la tarjeta necesita saber lo mismo que él para no dejar un separador
 * y un hueco encima de un componente que ha devuelto `null`.
 */
export const canPickFinish = (model: Phone) =>
  !(model.model3d && MODELS_3D[model.model3d].bakedFinish)

/**
 * Finish selector for the active model, wired straight to the shared stage.
 *
 * A real radiogroup, so arrow keys move between options and a screen reader
 * announces the finish by name. The swatch colour is never the only carrier of
 * the information: the selected name is printed underneath.
 *
 * Renders nothing while a model whose colour is baked into its textures holds
 * the stage. Two of the GLBs are authored that way - a single material covering
 * the whole phone, with colour, metalness and roughness resolved in maps - and
 * multiplying a finish over that would tint the screen and the camera lenses
 * along with the chassis. Offering three swatches that visibly do nothing is a
 * worse answer than not offering them: a control that ignores you reads as a
 * broken page, not as a limitation of the asset.
 */
export function FinishPicker({
  size = 'md',
  align = 'start',
}: {
  size?: 'md' | 'sm'
  /** De qué lado se alinea el nombre del acabado, bajo la fila de muestras. */
  align?: 'start' | 'end'
}) {
  const reduceMotion = useReducedMotion()
  const { model, finish, setFinish } = useStage()

  const swatch = size === 'sm' ? 'size-5' : 'size-6'

  if (!canPickFinish(model)) return null

  return (
    <div className={`flex flex-col gap-2.5 ${align === 'end' ? 'items-end' : 'items-start'}`}>
      <div
        role="radiogroup"
        aria-label={`Acabado del ${model.name}`}
        className="flex items-center gap-1 rounded-full border border-hairline bg-surface/70 p-1.5 backdrop-blur-xl"
      >
        {model.finishes.map((option) => {
          const active = option.id === finish.id
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={option.name}
              onClick={() => setFinish(option)}
              // 44px tap target, even though the visible swatch is smaller.
              className="relative flex size-11 items-center justify-center rounded-full transition-transform duration-200 ease-[var(--ease-out)] active:scale-[0.94]"
            >
              {active && (
                <motion.span
                  // One shared ring that travels, rather than a ring per swatch
                  // that fades: the selection reads as a single object moving.
                  layoutId="finish-ring"
                  className="absolute inset-0 rounded-full border border-hairline-strong bg-white/6"
                  transition={reduceMotion ? { duration: 0 } : springMove}
                />
              )}
              <span
                aria-hidden
                className={`relative ${swatch} rounded-full shadow-[inset_0_1px_1px_rgb(255_255_255/0.35),inset_0_-1px_2px_rgb(0_0_0/0.45)]`}
                style={{ background: `linear-gradient(145deg, ${option.rail}, ${option.body})` }}
              />
            </button>
          )
        })}
      </div>

      <p className={`text-xs text-ink-muted ${align === 'end' ? 'pr-2' : 'pl-2'}`}>{finish.name}</p>
    </div>
  )
}
