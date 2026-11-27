import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Menu, Search, Sparkles, X, LogIn } from 'lucide-react'
import Logo from './Logo'
import { NAV_LINKS, SEARCH_CATEGORIES } from '../data/content'

function SearchBar({ className = '' }) {
  const [category, setCategory] = useState(SEARCH_CATEGORIES[0])
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  return (
    <form
      ref={ref}
      role="search"
      onSubmit={(e) => e.preventDefault()}
      className={`relative flex h-11 items-center rounded-xl border-2 border-koma-ink bg-white transition-shadow focus-within:shadow-deck-sm ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-full shrink-0 items-center gap-1 rounded-l-[10px] border-r-2 border-koma-ink bg-koma-line px-3 text-xs font-bold"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {category}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <input
        type="search"
        placeholder="Busca artistas, estilos, estudios…"
        className="h-full w-full min-w-0 bg-transparent px-3 text-sm outline-none placeholder:text-koma-ink/40"
      />
      <button type="submit" className="mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-koma-ink text-white" aria-label="Buscar">
        <Search className="h-4 w-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-[calc(100%+8px)] z-50 w-48 overflow-hidden rounded-xl border-2 border-koma-ink bg-white p-1 shadow-deck-sm"
          >
            {SEARCH_CATEGORIES.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  role="option"
                  aria-selected={c === category}
                  onClick={() => {
                    setCategory(c)
                    setOpen(false)
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-koma-line ${
                    c === category ? 'bg-koma-pink/10 text-koma-pink' : ''
                  }`}
                >
                  {c}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </form>
  )
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled ? 'border-b-2 border-koma-ink bg-white/85 backdrop-blur-lg' : 'bg-transparent'
      }`}
    >
      <nav className="container-koma flex h-16 items-center gap-4 lg:h-20">
        <Logo />

        <ul className="hidden items-center gap-1 xl:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="relative whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold text-koma-ink/80 transition-colors hover:text-koma-pink"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <SearchBar className="mx-auto hidden w-full max-w-md min-w-[210px] md:flex xl:max-w-xs 2xl:max-w-md" />

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <a href="#login" aria-label="Iniciar sesión o registrarse" className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold hover:bg-koma-line lg:inline-flex">
            <LogIn className="h-4 w-4" /> <span className="xl:hidden 2xl:inline">Iniciar Sesión</span>
          </a>
          <a href="#abrir" className="btn-hot whitespace-nowrap py-2.5 text-sm">
            <Sparkles className="h-4 w-4" /> Abrir Comisiones
          </a>
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="ml-auto grid h-10 w-10 place-items-center rounded-xl border-2 border-koma-ink bg-white shadow-deck-sm xl:hidden md:ml-2"
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b-2 border-koma-ink bg-white xl:hidden"
          >
            <div className="container-koma space-y-4 py-5">
              <SearchBar className="md:hidden" />
              <ul className="grid gap-1 sm:grid-cols-2">
                {NAV_LINKS.map((l, i) => (
                  <motion.li key={l.href} initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.05 }}>
                    <a
                      href={l.href}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-xl px-3 py-3 font-display text-lg font-bold hover:bg-koma-line"
                    >
                      {l.label}
                    </a>
                  </motion.li>
                ))}
              </ul>
              <div className="grid gap-2 sm:grid-cols-2 md:hidden">
                <a href="#abrir" className="btn-hot">
                  <Sparkles className="h-4 w-4" /> Abrir Comisiones
                </a>
                <a href="#login" className="btn-outline">
                  Iniciar Sesión / Registro
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
