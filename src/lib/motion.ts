import type { Transition } from 'motion/react'

/*
  Apple frames springs as damping-ratio + response, not mass/stiffness/damping.
  Motion's `bounce` + `duration` maps onto that pair almost directly:
    damping 1.0 (critically damped, no overshoot) -> bounce 0
    damping ~0.8 (slight overshoot)               -> bounce ~0.2

  House rule: bounce is only spent where the gesture itself carried momentum.
  Overshoot on a menu that merely faded in feels wrong; overshoot on a card you
  flicked feels right.
*/

/** Reposition / settle. The default for anything the user did not throw. */
export const springMove: Transition = { type: 'spring', bounce: 0, duration: 0.4 }

/** Release of a drag or flick — the only place overshoot is earned. */
export const springMomentum: Transition = { type: 'spring', bounce: 0.2, duration: 0.4 }

/** Sheets and drawers: Apple ships damping 0.8 / response 0.3 here. */
export const springDrawer: Transition = { type: 'spring', bounce: 0.2, duration: 0.3 }

/** Cubic-bezier equivalents, for CSS-driven transitions that cannot use a spring. */
export const easeOut = [0.23, 1, 0.32, 1] as const
export const easeInOut = [0.77, 0, 0.175, 1] as const

/**
 * Scroll-reveal preset. Entrances use ease-out so the movement is visible on the
 * very first frame, which is the moment the eye is actually watching.
 */
export const revealTransition: Transition = { duration: 0.6, ease: easeOut }

export const revealInitial = { opacity: 0, y: 24 }
export const revealTarget = { opacity: 1, y: 0 }

/** Stagger between siblings. Long delays read as a slow interface; keep it tight. */
export const STAGGER_STEP = 0.06
