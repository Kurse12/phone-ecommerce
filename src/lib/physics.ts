/*
  Gesture physics, transcribed from Apple's "Designing Fluid Interfaces" sample
  code. These are the two functions that separate an interface that merely
  responds from one that feels physical.
*/

/**
 * Projects where a flick would come to rest, given its release velocity.
 *
 * This is the exponential-decay form Apple actually ships, not the
 * physics-textbook `v^2 / (2 * deceleration)` — the textbook version lands
 * noticeably short and the flick feels like it hit mud.
 *
 * @param velocity        release velocity in units/second
 * @param decelerationRate 0.998 for a normal scroll feel, 0.99 for snappier
 * @returns the signed distance the value will still travel
 */
export function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate)
}

/**
 * Progressive resistance past a boundary. A hard stop reads as "frozen"; a
 * value that keeps moving but yields less and less reads as "responsive, but
 * there is nothing more here".
 *
 * @param overshoot how far past the bound the pointer has travelled
 * @param dimension the size of the axis being dragged
 */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

/** Clamp helper used by the drag handlers. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Tracks a short position history so a release can hand off a real velocity
 * instead of the last single frame's delta, which is noisy on high-refresh
 * displays and reads as a random flick strength.
 */
export class VelocityTracker {
  private samples: { value: number; time: number }[] = []
  private readonly window: number

  constructor(windowMs = 100) {
    this.window = windowMs
  }

  add(value: number, time = performance.now()) {
    this.samples.push({ value, time })
    while (this.samples.length > 1 && time - this.samples[0].time > this.window) {
      this.samples.shift()
    }
  }

  /** Velocity in units per second, averaged over the retained window. */
  get velocity(): number {
    if (this.samples.length < 2) return 0
    const first = this.samples[0]
    const last = this.samples[this.samples.length - 1]
    const dt = last.time - first.time
    if (dt <= 0) return 0
    return ((last.value - first.value) / dt) * 1000
  }

  reset() {
    this.samples = []
  }
}
