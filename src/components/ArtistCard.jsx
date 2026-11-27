import { forwardRef, useState } from 'react'
import { motion } from 'framer-motion'
import { BadgeCheck, Building2, Heart, MessageCircle, Send } from 'lucide-react'
import ArtPreview from './ArtPreview'
import { Avatar, Badge, ProtectedTag, WatermarkOverlay } from './ui'

const fmt = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n)

/** Tarjeta "Deck" de artista/estudio. */
const ArtistCard = forwardRef(function ArtistCard({ artist }, ref) {
  const [liked, setLiked] = useState(false)
  const free = artist.slots.total - artist.slots.used
  const likes = artist.likes + (liked ? 1 : 0)

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 30, rotate: -2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 160, damping: 18 }}
      whileHover={{ y: -6, rotate: -0.6 }}
      className="deck-card group flex flex-col overflow-hidden transition-shadow hover:shadow-deck-pink"
    >
      <div className="relative m-2 aspect-[4/3] overflow-hidden rounded-xl border-2 border-koma-ink">
        <ArtPreview variant={artist.art} className="h-full w-full transition-transform duration-500 group-hover:scale-110" />
        <WatermarkOverlay intensity={0.7} showStamp={false} />
        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-2">
          {artist.open ? (
            free === artist.slots.total ? (
              <Badge tone="open" pulse>Abierto a Comisiones</Badge>
            ) : (
              <Badge tone="cyan">Slot {free}/{artist.slots.total} disponible</Badge>
            )
          ) : (
            <Badge tone="full">Slots completos</Badge>
          )}
        </div>
        <div className="absolute bottom-2 left-2">
          <ProtectedTag />
        </div>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-2">
        <div className="flex items-center gap-3">
          <Avatar name={artist.name} colors={artist.avatar} />
          <div className="min-w-0 flex-1">
            <h3 className="flex items-center gap-1 truncate font-display text-base font-bold">
              {artist.name}
              {artist.studio ? (
                <Building2 className="h-4 w-4 shrink-0 text-koma-orange" aria-label="Estudio" />
              ) : (
                <BadgeCheck className="h-4 w-4 shrink-0 text-koma-cyan" aria-label="Verificado" />
              )}
            </h3>
            <p className="truncate text-xs text-koma-ink/60">
              {artist.handle} · {artist.category}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-koma-ink/50">Desde</p>
            <p className="font-display text-2xl font-bold leading-none">
              ${artist.priceFrom}
              <span className="ml-1 text-xs font-semibold text-koma-ink/50">USD</span>
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm font-semibold text-koma-ink/70">
            <motion.button
              whileTap={{ scale: 1.4 }}
              onClick={() => setLiked((v) => !v)}
              className={`flex items-center gap-1 transition-colors ${liked ? 'text-koma-pink' : 'hover:text-koma-pink'}`}
              aria-pressed={liked}
              aria-label="Me gusta"
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} /> {fmt(likes)}
            </motion.button>
            <span className="flex items-center gap-1">
              <MessageCircle className="h-4 w-4" /> {fmt(artist.comments)}
            </span>
          </div>
        </div>

        <button
          disabled={!artist.open}
          className={`mt-4 w-full ${artist.open ? 'btn-hot py-2.5 text-sm' : 'btn-outline cursor-not-allowed py-2.5 text-sm opacity-50 shadow-none hover:translate-x-0 hover:translate-y-0 hover:shadow-none'}`}
        >
          <Send className="h-4 w-4" /> {artist.open ? 'Pedir Comisión' : 'Unirme a lista de espera'}
        </button>
      </div>
    </motion.article>
  )
})

export default ArtistCard
