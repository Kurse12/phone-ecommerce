import {
  siApplepay,
  siGooglepay,
  siKlarna,
  siMastercard,
  siPaypal,
  siVisa,
} from 'simple-icons'
import { Reveal } from './ui/Reveal'

/*
  Named imports, never `import * as`: the namespace form pulls all ~3000 brand
  paths into the bundle and cost more than two megabytes here.
*/
const METHODS = [
  { icon: siVisa, label: 'Visa' },
  { icon: siMastercard, label: 'Mastercard' },
  { icon: siApplepay, label: 'Apple Pay' },
  { icon: siGooglepay, label: 'Google Pay' },
  { icon: siPaypal, label: 'PayPal' },
  { icon: siKlarna, label: 'Klarna' },
]

/**
 * Accepted payment methods. Sits under the hero, never inside it.
 *
 * Rendered monochrome from real brand paths: six full-colour logos would put
 * five competing hues on a page whose whole argument is one accent, and would
 * read as confetti rather than reassurance. The brand name stays in the
 * accessible name, so the row is not decorative-only.
 */
export function PaymentStrip() {
  return (
    <section className="page-surface relative border-y border-hairline px-5 py-10 md:px-8">
      <Reveal className="relative mx-auto flex max-w-7xl flex-col items-center gap-7 sm:flex-row sm:justify-between">
        <p className="text-sm text-ink-soft">Pago seguro y devolución en 30 días.</p>

        <ul className="flex flex-wrap items-center justify-center gap-x-9 gap-y-6">
          {METHODS.map(({ icon, label }) => (
            <li key={label}>
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-auto fill-ink-muted transition-colors duration-200 ease-[var(--ease-out)] hover:fill-ink-soft"
                role="img"
                aria-label={label}
              >
                <path d={icon.path} />
              </svg>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  )
}
