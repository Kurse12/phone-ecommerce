import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { STAGGER_STEP, revealInitial, revealTarget, revealTransition } from '@/lib/motion'

type RevealProps = {
  children: ReactNode
  /** Position in the stagger sequence. */
  index?: number
  className?: string
  as?: 'div' | 'li' | 'section' | 'article'
}

/**
 * Scroll-entry reveal. Justification: hierarchy — it sequences a section's
 * content so the eye lands on the heading before the supporting detail.
 *
 * Deliberately `whileInView` rather than a ScrollTrigger: this needs no pinning
 * and no scrub, and IntersectionObserver is far cheaper than a scroll handler.
 * GSAP is reserved for the one section that genuinely pins.
 */
export function Reveal({ children, index = 0, className, as = 'div' }: RevealProps) {
  const reduceMotion = useReducedMotion()
  const Component = motion[as]

  return (
    <Component
      className={className}
      initial={reduceMotion ? false : revealInitial}
      whileInView={revealTarget}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ ...revealTransition, delay: reduceMotion ? 0 : index * STAGGER_STEP }}
    >
      {children}
    </Component>
  )
}
