import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LayoutGrid, SlidersHorizontal } from 'lucide-react'
import ArtistCard from './ArtistCard'
import { SectionHeader } from './ui'
import { ARTISTS, FEED_FILTERS } from '../data/content'

export default function DeckExplorer() {
  const [filter, setFilter] = useState('Todos')
  const [onlyOpen, setOnlyOpen] = useState(false)

  const list = useMemo(
    () => ARTISTS.filter((a) => (filter === 'Todos' || a.category === filter) && (!onlyOpen || a.open)),
    [filter, onlyOpen],
  )

  return (
    <section id="explorar" className="relative py-20 md:py-28">
      <div className="container-koma">
        <SectionHeader eyebrow={<><LayoutGrid className="h-3.5 w-3.5" /> Explorador de Decks</>} title={<>Encuentra tu <span className="text-gradient">artista ideal</span></>}>
          Portfolios protegidos, precios claros y slots en tiempo real. Desliza, filtra y pide tu comisión.
        </SectionHeader>

        <div id="comisiones" className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
            {FEED_FILTERS.map((f) => {
              const active = f === filter
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`relative shrink-0 rounded-full border-2 border-koma-ink px-4 py-2 text-sm font-bold transition-colors ${
                    active ? 'text-white' : 'bg-white hover:bg-koma-line'
                  }`}
                  aria-pressed={active}
                >
                  {active && (
                    <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-koma-ink" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
                  )}
                  <span className="relative">{f}</span>
                </button>
              )
            })}
          </div>

          <label className="flex shrink-0 cursor-pointer select-none items-center gap-3 text-sm font-semibold">
            <SlidersHorizontal className="h-4 w-4" /> Solo con slots libres
            <button
              role="switch"
              aria-checked={onlyOpen}
              onClick={() => setOnlyOpen((v) => !v)}
              className={`relative h-7 w-12 rounded-full border-2 border-koma-ink transition-colors ${onlyOpen ? 'bg-koma-pink' : 'bg-koma-line'}`}
            >
              <motion.span layout className={`absolute top-0.5 h-5 w-5 rounded-full border-2 border-koma-ink bg-white ${onlyOpen ? 'right-0.5' : 'left-0.5'}`} />
            </button>
          </label>
        </div>

        <motion.div layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.map((a) => (
              <ArtistCard key={a.id} artist={a} />
            ))}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && (
          <div className="deck-card mx-auto max-w-md p-8 text-center">
            <p className="font-display text-xl font-bold">Ningún deck por aquí 👀</p>
            <p className="mt-2 text-sm text-koma-ink/60">Prueba otra categoría o desactiva el filtro de slots.</p>
          </div>
        )}

        <div className="mt-12 text-center">
          <a href="#explorar" className="btn-outline">
            Ver los 48.000+ decks
          </a>
        </div>
      </div>
    </section>
  )
}
