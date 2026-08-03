import { useCallback, useRef } from 'react'

import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { clamp, rubberband, VelocityTracker } from '@/lib/physics'

/** Radians of rotation per pixel dragged. */
const SENSITIVITY = 0.008
/** Movement required before a press is treated as a drag, so taps still read as taps. */
const DRAG_THRESHOLD = 6
/** Vertical tilt is bounded — a phone tumbling end over end reads as broken, not physical. */
const TILT_LIMIT = 0.38

/**
 * Drag-to-rotate with the three details that make it feel physical rather than
 * merely functional:
 *
 *  1. 1:1 tracking from the grab point, with pointer capture so the gesture
 *     survives the pointer leaving the element.
 *  2. Velocity handoff on release — the spin continues at the exact speed the
 *     finger was moving, so there is no seam between dragging and animating.
 *  3. Rubber-banding on the tilt axis instead of a hard stop at the limit.
 *
 * This is the only rotation the viewer keeps: the phone is meant to sit still at
 * its presentation angle unless someone actually grabs it, so there is no idle
 * turntable underneath adding a drift the reader never asked for.
 *
 * Rotation lives in MotionValues, never React state: state would re-render the
 * tree on every pointermove and collapse on mobile.
 */
export function useMomentumRotation() {
  const reduceMotion = useReducedMotion()

  const rotX = useMotionValue(0)
  const rotY = useMotionValue(0)

  const dragging = useRef(false)
  const committed = useRef(false)
  const origin = useRef({ x: 0, y: 0, rotX: 0, rotY: 0 })
  const trackX = useRef(new VelocityTracker())
  const trackY = useRef(new VelocityTracker())

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      // Ignore extra contacts mid-gesture; without this, switching fingers makes
      // the model jump to the new pointer's position.
      if (dragging.current) return

      event.currentTarget.setPointerCapture(event.pointerId)
      dragging.current = true
      committed.current = false

      // Grab an in-flight animation rather than waiting for it to land.
      rotX.stop()
      rotY.stop()

      origin.current = { x: event.clientX, y: event.clientY, rotX: rotX.get(), rotY: rotY.get() }
      trackX.current.reset()
      trackY.current.reset()
    },
    [rotX, rotY],
  )

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!dragging.current) return

      const dx = event.clientX - origin.current.x
      const dy = event.clientY - origin.current.y

      if (!committed.current) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        committed.current = true
      }

      const nextY = origin.current.rotY + dx * SENSITIVITY
      rotY.set(nextY)
      trackY.current.add(nextY)

      // Past the tilt limit the model keeps following, but yields less and less.
      const rawX = origin.current.rotX + dy * SENSITIVITY
      const overshoot = rawX > TILT_LIMIT ? rawX - TILT_LIMIT : rawX < -TILT_LIMIT ? rawX + TILT_LIMIT : 0
      const nextX = overshoot === 0 ? rawX : clamp(rawX, -TILT_LIMIT, TILT_LIMIT) + rubberband(overshoot, 1.6)

      rotX.set(nextX)
      trackX.current.add(nextX)
    },
    [rotX, rotY],
  )

  const onPointerUp = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!dragging.current) return
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      dragging.current = false

      if (!committed.current) return

      const velocityY = trackY.current.velocity
      const velocityX = trackX.current.velocity

      if (reduceMotion) {
        // No coasting under reduced motion, but the tilt still has to leave the
        // rubber-band zone or the model sits visibly over-rotated.
        rotX.set(clamp(rotX.get(), -TILT_LIMIT, TILT_LIMIT))
        return
      }

      // Free spin: exponential decay, the same family as scroll deceleration.
      animate(rotY, rotY.get(), {
        type: 'inertia',
        velocity: velocityY,
        power: 0.7,
        timeConstant: 620,
      })

      // Tilt springs back inside its bounds, inheriting the release velocity so
      // the hand-off has no visible seam.
      animate(rotX, clamp(rotX.get(), -TILT_LIMIT, TILT_LIMIT), {
        type: 'spring',
        bounce: 0,
        duration: 0.45,
        velocity: velocityX,
      })
    },
    [reduceMotion, rotX, rotY],
  )

  /** Arrow keys drive the same values, so the viewer is not pointer-only. */
  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      const step = 0.22
      const moves: Record<string, () => void> = {
        ArrowLeft: () => rotY.set(rotY.get() - step),
        ArrowRight: () => rotY.set(rotY.get() + step),
        ArrowUp: () => rotX.set(clamp(rotX.get() - step, -TILT_LIMIT, TILT_LIMIT)),
        ArrowDown: () => rotX.set(clamp(rotX.get() + step, -TILT_LIMIT, TILT_LIMIT)),
      }
      const move = moves[event.key]
      if (!move) return
      event.preventDefault()
      rotX.stop()
      rotY.stop()
      move()
    },
    [rotX, rotY],
  )

  return {
    rotX,
    rotY,
    /** Spread onto the DOM element that sits over the canvas. */
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onKeyDown,
    },
  }
}
