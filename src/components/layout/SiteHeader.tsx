import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Handbag, Heart, List, MagnifyingGlass, User, X } from '@phosphor-icons/react'
import { DeviceShot } from '@/components/shop/DeviceShot'
import { useCart } from '@/lib/cart'
import { useWishlist } from '@/lib/wishlist'
import { PHONES, matchesQuery } from '@/lib/shop'
import { brandName, pesos } from '@/lib/catalog'
import { easeOut, springMove } from '@/lib/motion'

const LINKS = [
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/catalogo?so=ios', label: 'iPhone' },
  { to: '/catalogo?so=android', label: 'Android' },
  { to: '/catalogo?formato=plegable-libro,plegable-concha', label: 'Plegables' },
  { to: '/marcas', label: 'Marcas' },
  { to: '/catalogo?oferta=1', label: 'Ofertas' },
]

/** Cuántos resultados caben en el desplegable sin convertirlo en un catálogo. */
const SEARCH_LIMIT = 5

export function SiteHeader() {
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()
  const location = useLocation()
  const { count: cartCount, setOpen: setCartOpen } = useCart()
  const { count: savedCount } = useWishlist()

  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)

  /* Cualquier navegación cierra lo que estuviera abierto. Un panel que
     sobrevive a un cambio de página tapa la página a la que acabas de llegar. */
  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [location.pathname, location.search])

  /* Un panel del que no se sale con Escape es una trampa. */
  useEffect(() => {
    const open = menuOpen || searchOpen
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setSearchOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen, searchOpen])

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus()
  }, [searchOpen])

  const results = query.trim() ? PHONES.filter((phone) => matchesQuery(phone, query)) : []

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    if (!query.trim()) return
    navigate(`/catalogo?q=${encodeURIComponent(query.trim())}`)
  }

  const iconButton =
    'relative flex size-10 items-center justify-center rounded-full text-ink-soft transition-colors duration-200 ease-[var(--ease-out)] hover:bg-white/6 hover:text-ink'

  const counter = (value: number) => (
    <AnimatePresence>
      {value > 0 && (
        <motion.span
          className="tnum absolute top-0.5 right-0.5 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.625rem] leading-4 font-semibold text-accent-ink"
          initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : springMove}
          aria-hidden
        >
          {value}
        </motion.span>
      )}
    </AnimatePresence>
  )

  return (
    <>
      {/*
        Aquí iba la cinta de confianza —envío, sellado, garantía—. La quitamos:
        en lo más alto de la página son tres promesas en versalitas diminutas que
        nadie ha pedido todavía, y a cambio empujaban la portada dos centímetros
        y media hacia abajo. Las tres siguen dichas donde importan, que es en la
        ficha de producto y en el checkout.
      */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5 md:px-8">
          <Link to="/" className="shrink-0 py-2">
            <span className="block text-[0.95rem] font-semibold tracking-[0.2em] uppercase">Meridiano</span>
            {/*
              El descriptivo se cae por debajo de `sm`, y es lo que arreglaba el
              desborde lateral del móvil: veintidós versalitas con 0,22em de
              interletrado miden más que la propia marca —181px de bloque contra
              los 110 de "Meridiano"— y con los cuatro iconos de la derecha, que
              no se pueden encoger sin quedarse sin zona de pulsación, la fila
              pedía 387px en una pantalla de 360. El resto de la página cabía;
              era la barra la que estiraba el documento y hacía que todo se
              pudiese arrastrar de lado.

              Se pierde poco: el mismo descriptivo abre el pie de página, y el
              nombre solo sigue leyéndose como la marca que es.
            */}
            <span className="hidden text-[0.5625rem] tracking-[0.22em] text-ink-muted uppercase sm:block">
              Distribuidor multimarca
            </span>
          </Link>

          <nav aria-label="Principal" className="ml-6 hidden flex-1 lg:block">
            <ul className="flex items-center gap-7">
              {LINKS.map((link) => (
                <li key={link.to}>
                  {/*
                    `end` en el catálogo a secas: sin él, "Catálogo" quedaría
                    marcado como activo a la vez que "iPhone", porque las dos
                    rutas comparten camino y sólo difieren en la query.
                  */}
                  <NavLink
                    to={link.to}
                    end
                    className={({ isActive }) =>
                      [
                        'block py-3 text-xs font-medium tracking-[0.14em] uppercase transition-colors duration-200 ease-[var(--ease-out)]',
                        isActive ? 'text-ink' : 'text-ink-muted hover:text-ink',
                      ].join(' ')
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-0.5">
            <button type="button" onClick={() => setSearchOpen(true)} className={iconButton} aria-label="Buscar">
              <MagnifyingGlass size={18} aria-hidden />
            </button>

            <Link to="/cuenta" className={`${iconButton} hidden sm:flex`} aria-label="Mi cuenta">
              <User size={18} aria-hidden />
            </Link>

            <Link
              to="/favoritos"
              className={iconButton}
              aria-label={savedCount > 0 ? `Favoritos, ${savedCount} guardados` : 'Favoritos'}
            >
              <Heart size={18} aria-hidden />
              {counter(savedCount)}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={iconButton}
              aria-label={cartCount > 0 ? `Abrir el carrito, ${cartCount} productos` : 'Abrir el carrito'}
            >
              <Handbag size={18} aria-hidden />
              {counter(cartCount)}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className={`${iconButton} lg:hidden`}
              aria-label="Abrir menú"
              aria-expanded={menuOpen}
            >
              <List size={19} aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------ menú */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fixed inset-0 z-50 bg-canvas/96 backdrop-blur-2xl lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: easeOut }}
          >
            <div className="flex h-16 items-center justify-between px-5">
              <span className="text-[0.95rem] font-semibold tracking-[0.2em] uppercase">Meridiano</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className={iconButton}
                aria-label="Cerrar menú"
              >
                <X size={19} aria-hidden />
              </button>
            </div>

            <nav aria-label="Menú" className="px-5 pt-6">
              <ul className="flex flex-col">
                {LINKS.map((link, index) => (
                  <motion.li
                    key={link.to}
                    initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: easeOut, delay: reduceMotion ? 0 : index * 0.04 }}
                  >
                    <Link to={link.to} className="display-md block border-b border-hairline py-4">
                      {link.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-3 text-sm text-ink-soft">
                <Link to="/cuenta">Mi cuenta</Link>
                <Link to="/seguimiento">Seguir un pedido</Link>
                <Link to="/ayuda/envios">Envíos y entregas</Link>
                <Link to="/contacto">Contacto</Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------- buscador */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            className="fixed inset-0 z-50 bg-canvas/92 backdrop-blur-2xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: easeOut }}
          >
            {/* Clic fuera para cerrar. El panel de abajo detiene la propagación
                por estar en otra capa, no por un manejador que haya que recordar. */}
            <button
              type="button"
              className="absolute inset-0 cursor-default"
              onClick={() => setSearchOpen(false)}
              aria-label="Cerrar el buscador"
            />

            <motion.div
              className="relative mx-auto mt-24 w-[min(44rem,calc(100%-2.5rem))]"
              initial={reduceMotion ? false : { opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: easeOut }}
            >
              <form onSubmit={submitSearch} role="search">
                <div className="flex items-center gap-3 rounded-[var(--radius-shell)] border border-hairline bg-surface px-5">
                  <MagnifyingGlass size={19} className="shrink-0 text-ink-muted" aria-hidden />
                  <input
                    ref={searchInput}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    type="search"
                    placeholder="Buscar por modelo, marca o procesador"
                    aria-label="Buscar en el catálogo"
                    className="w-full bg-transparent py-5 text-lg outline-none placeholder:text-ink-muted"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="shrink-0 text-ink-muted transition-colors hover:text-ink"
                    aria-label="Cerrar"
                  >
                    <X size={18} aria-hidden />
                  </button>
                </div>
              </form>

              {query.trim() && (
                <div className="mt-3 overflow-hidden rounded-[var(--radius-shell)] border border-hairline bg-surface">
                  {results.length === 0 ? (
                    <p className="px-5 py-6 text-sm text-ink-muted">
                      No hay nada que coincida con «{query.trim()}».
                    </p>
                  ) : (
                    <ul>
                      {results.slice(0, SEARCH_LIMIT).map((phone) => (
                        <li key={phone.id}>
                          <Link
                            to={`/telefono/${phone.id}`}
                            className="flex items-center gap-4 border-b border-hairline px-5 py-3 transition-colors duration-200 hover:bg-white/4"
                          >
                            <DeviceShot
                              phone={phone}
                              shadow={false}
                              className="h-12 w-auto shrink-0"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">{phone.name}</span>
                              <span className="block text-xs text-ink-muted">
                                {brandName(phone.brand)} · {phone.specs.chip}
                              </span>
                            </span>
                            <span className="tnum shrink-0 text-sm text-ink-soft">
                              {pesos.format(phone.basePrice)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  {results.length > 0 && (
                    <button
                      type="button"
                      onClick={submitSearch}
                      className="w-full px-5 py-3.5 text-left text-xs font-medium tracking-[0.12em] text-accent uppercase"
                    >
                      Ver los {results.length} resultados
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
