import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { ArrowRight, Palette, Search, ShieldCheck, Zap, Star } from 'lucide-react'
import ArtPreview from './ArtPreview'
import { Avatar, WatermarkOverlay } from './ui'
import { CommissionSticker } from './Logo'
import { STATS } from '../data/content'

const HERO_CARDS = [
  { art: 3, name: 'Lumi Vale', tag: 'VTuber', colors: ['#FF2E93', '#00E5FF'], pos: 'left-[4%] top-[8%] w-[54%]', rotate: -8, depth: 30 },
  { art: 0, name: 'Mika Hoshino', tag: 'Ilustración', colors: ['#FF2E93', '#FF6B00'], pos: 'right-[2%] top-[0%] w-[50%]', rotate: 7, depth: 18 },
  { art: 4, name: 'Kenta Mori', tag: 'Manga', colors: ['#140E2E', '#FF2E93'], pos: 'left-[20%] bottom-[0%] w-[56%]', rotate: 3, depth: 42 },
]

function FloatingCard({ card, mx, my, index }) {
  const x = useTransform(mx, (v) => v * card.depth)
  const y = useTransform(my, (v) => v * card.depth)
  return (
    <motion.div
      style={{ x, y, rotate: card.rotate }}
      initial={{ opacity: 0, y: 60, rotate: 0 }}
      animate={{ opacity: 1, y: 0, rotate: card.rotate }}
      transition={{ delay: 0.3 + index * 0.15, type: 'spring', stiffness: 120, damping: 14 }}
      whileHover={{ scale: 1.05, rotate: 0, zIndex: 20 }}
      className={`absolute ${card.pos} cursor-pointer`}
    >
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 4 + index, repeat: Infinity, ease: 'easeInOut' }}
        className="deck-card overflow-hidden p-2"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
          <ArtPreview variant={card.art} className="h-full w-full" />
          <WatermarkOverlay />
          <span className="badge absolute left-2 top-2 border-2 border-koma-ink bg-koma-cyan text-koma-ink">
            <Zap className="h-3 w-3 fill-current" /> Comisión Abierta
          </span>
        </div>
        <div className="flex items-center gap-2 px-1 pb-1 pt-2">
          <Avatar name={card.name} colors={card.colors} size="h-7 w-7" className="text-[10px]" />
          <div className="min-w-0 leading-tight">
            <p className="truncate font-display text-sm font-bold">{card.name}</p>
            <p className="text-[11px] text-koma-ink/60">{card.tag}</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function Hero() {
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mx = useSpring(rawX, { stiffness: 60, damping: 15 })
  const my = useSpring(rawY, { stiffness: 60, damping: 15 })

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    rawX.set((e.clientX - r.left) / r.width - 0.5)
    rawY.set((e.clientY - r.top) / r.height - 0.5)
  }

  return (
    <section id="top" className="relative overflow-hidden pb-16 pt-8 md:pb-24 md:pt-12">
      {/* Fondo: halftone + blobs */}
      <div className="pointer-events-none absolute inset-0 bg-halftone bg-halftone-sm opacity-60 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-koma-pink/30 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 top-60 h-72 w-72 rounded-full bg-koma-cyan/30 blur-3xl" />

      <div className="container-koma relative grid items-center gap-12 lg:grid-cols-2">
        {/* Texto */}
        <div>
          <motion.span
            initial={{ opacity: 0, scale: 0.8, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            transition={{ type: 'spring', stiffness: 200, damping: 12 }}
            className="badge mb-6 border-2 border-koma-ink bg-koma-cyan py-1.5 text-koma-ink shadow-deck-sm"
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={2.5} /> Watermarked · Commission Open
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-[2.6rem] font-bold leading-[1.02] sm:text-6xl lg:text-[4.2rem]"
          >
            ¡Donde el arte{' '}
            <span className="relative inline-block">
              <span className="text-gradient animate-gradient-x">se protege</span>
              <svg viewBox="0 0 300 20" className="absolute -bottom-2 left-0 h-3 w-full" preserveAspectRatio="none" aria-hidden="true">
                <motion.path
                  d="M2 14 Q 75 2 150 12 T 298 8"
                  fill="none"
                  stroke="#00E5FF"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.8, duration: 0.8 }}
                />
              </svg>
            </span>{' '}
            y los proyectos cobran vida!
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="mt-6 max-w-xl text-lg text-koma-ink/75"
          >
            <strong className="font-semibold text-koma-ink">KomaDeck:</strong> Publica tu portfolio con marcas de agua inteligentes, abre comisiones sin
            complicaciones y mantén contacto directo y seguro con tus clientes de principio a fin.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <a href="#abrir" className="btn-hot group px-6 py-4 text-base">
              <Palette className="h-5 w-5" />
              Soy Artista: Crear Portfolio
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </a>
            <a href="#explorar" className="btn-outline group border-koma-pink px-6 py-4 text-base">
              <Search className="h-5 w-5 text-koma-pink transition-transform group-hover:rotate-12" />
              Buscar Artista para Comisión
            </a>
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-8 flex items-center gap-4">
            <div className="flex -space-x-3">
              {[['#FF2E93', '#FF6B00'], ['#00E5FF', '#140E2E'], ['#FF6B00', '#00E5FF'], ['#140E2E', '#FF2E93']].map((c, i) => (
                <Avatar key={i} name={['Ana Bo', 'Neo Lu', 'Ko Ri', 'Yu Mi'][i]} colors={c} size="h-9 w-9" className="text-[10px]" />
              ))}
            </div>
            <div className="text-sm">
              <div className="flex items-center gap-0.5 text-koma-orange">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="text-koma-ink/70">
                <strong className="text-koma-ink">{STATS[0].value}</strong> artistas ya juegan su deck
              </p>
            </div>
          </motion.div>
        </div>

        {/* Visual: deck flotante con parallax */}
        <div
          onMouseMove={onMove}
          onMouseLeave={() => {
            rawX.set(0)
            rawY.set(0)
          }}
          className="relative mx-auto aspect-square w-full max-w-[560px]"
        >
          <div className="absolute inset-[12%] rounded-full border-2 border-dashed border-koma-ink/15" />
          {HERO_CARDS.map((card, i) => (
            <FloatingCard key={card.name} card={card} mx={mx} my={my} index={i} />
          ))}

          {/* Pegatinas */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1, rotate: [0, 8, 0] }}
            transition={{ delay: 1, rotate: { duration: 3, repeat: Infinity } }}
            className="absolute bottom-[30%] right-[0%] z-10 grid h-24 w-24 place-items-center rounded-full border-2 border-koma-ink bg-koma-orange text-center font-display text-xs font-bold uppercase leading-tight text-white shadow-deck-sm"
          >
            Slot
            <br />
            <span className="text-2xl">3/5</span>
            libre
          </motion.div>
          <motion.div
            initial={{ scale: 0, rotate: 0 }}
            animate={{ scale: 1, rotate: -8 }}
            transition={{ delay: 1.2, type: 'spring' }}
            whileHover={{ rotate: 0, scale: 1.05 }}
            className="absolute left-[-2%] top-[50%] z-10"
          >
            <CommissionSticker />
          </motion.div>
        </div>
      </div>

      {/* Marquee de stats */}
      <div className="relative mt-16 -rotate-1 border-y-2 border-koma-ink bg-koma-ink py-3 text-white md:mt-20">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-lg font-bold">
          {[...Array(2)].map((_, k) =>
            STATS.concat([{ value: '⚡', label: 'Commission Open' }, { value: '🔒', label: 'Watermarked' }]).map((s, i) => (
              <span key={`${k}-${i}`} className="flex items-center gap-3" aria-hidden={k === 1}>
                <span className="text-koma-cyan">{s.value}</span> {s.label}
                <span className="text-koma-pink">✦</span>
              </span>
            )),
          )}
        </div>
      </div>
    </section>
  )
}
