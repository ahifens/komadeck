import { motion } from 'framer-motion'
import { Lock } from 'lucide-react'

/** Badge llamativo. tone: open | full | hot | cyan | ink | white */
export function Badge({ tone = 'open', icon: Icon, children, pulse = false, className = '' }) {
  const tones = {
    open: 'bg-emerald-400 text-koma-ink border-koma-ink',
    full: 'bg-koma-line text-koma-ink/60 border-koma-ink/30',
    hot: 'bg-koma-hot text-white border-koma-ink',
    cyan: 'bg-koma-cyan text-koma-ink border-koma-ink',
    ink: 'bg-koma-ink text-white border-koma-ink',
    white: 'bg-white text-koma-ink border-koma-ink',
  }
  return (
    <span className={`badge border-2 ${tones[tone]} ${className}`}>
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
        </span>
      )}
      {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={2.75} />}
      {children}
    </span>
  )
}

/** Avatar con gradiente e iniciales. */
export function Avatar({ name, colors = ['#FF2E93', '#FF6B00'], size = 'h-10 w-10', className = '' }) {
  const initials = name
    .replace(/[^\p{L}\s&]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-koma-ink font-display text-sm font-bold text-white ${size} ${className}`}
      style={{ background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` }}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

/** Capa de marca de agua semitransparente sobre una obra. */
export function WatermarkOverlay({ label = 'KomaDeck', intensity = 1, showStamp = true }) {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ opacity: intensity }}>
      <div className="watermark-tile absolute inset-0 mix-blend-overlay" />
      {showStamp && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="-rotate-12 rounded-lg border-2 border-white/70 px-3 py-1 font-display text-sm font-bold uppercase tracking-widest text-white/80 backdrop-blur-[1px]">
            {label}
          </span>
        </div>
      )}
    </div>
  )
}

export function ProtectedTag() {
  return (
    <span className="badge bg-koma-black/70 text-white backdrop-blur">
      <Lock className="h-3 w-3" strokeWidth={3} /> Protegido por KomaDeck
    </span>
  )
}

/** Cabecera de sección con eyebrow + título + texto. */
export function SectionHeader({ eyebrow, title, children, align = 'center', dark = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5 }}
      className={`mb-10 md:mb-14 ${align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}
    >
      {eyebrow && <span className="section-eyebrow mb-4">{eyebrow}</span>}
      <h2 className={`text-3xl font-bold leading-tight sm:text-4xl md:text-5xl ${dark ? 'text-white' : 'text-koma-ink'}`}>
        {title}
      </h2>
      {children && <p className={`mt-4 text-base md:text-lg ${dark ? 'text-white/70' : 'text-koma-ink/70'}`}>{children}</p>}
    </motion.div>
  )
}
