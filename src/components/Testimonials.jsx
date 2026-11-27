import { motion } from 'framer-motion'
import { Building2, Quote, Sparkles, Users } from 'lucide-react'
import { Avatar, SectionHeader } from './ui'
import { TESTIMONIALS, STATS } from '../data/content'

const ROTATIONS = ['-rotate-1', 'rotate-1', '-rotate-[0.5deg]', 'rotate-[0.8deg]', '-rotate-1', 'rotate-[0.5deg]']
const ACCENTS = ['bg-koma-pink', 'bg-koma-cyan', 'bg-koma-orange']

export default function Testimonials() {
  return (
    <section id="comunidad" className="relative overflow-hidden py-20 md:py-28">
      <div className="pointer-events-none absolute right-0 top-1/3 h-80 w-80 rounded-full bg-koma-orange/20 blur-3xl" />
      <div className="container-koma relative">
        <SectionHeader eyebrow={<><Users className="h-3.5 w-3.5" /> Comunidad</>} title={<>Freelancers y estudios que <span className="text-gradient">ya juegan su deck</span></>}>
          Miles de artistas protegen su trabajo y cobran sin dramas. Esto es lo que cuentan.
        </SectionHeader>

        <div className="columns-1 gap-6 sm:columns-2 lg:columns-3 [&>*]:mb-6">
          {TESTIMONIALS.map((t, i) => (
            <motion.figure
              key={t.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 3) * 0.1 }}
              whileHover={{ rotate: 0, y: -4 }}
              className={`deck-card relative break-inside-avoid p-6 ${ROTATIONS[i]}`}
            >
              <span className={`absolute -top-4 right-6 grid h-9 w-9 place-items-center rounded-xl border-2 border-koma-ink ${ACCENTS[i % 3]} text-white shadow-deck-sm`}>
                <Quote className="h-4 w-4 fill-current" />
              </span>
              <blockquote className="text-[15px] leading-relaxed text-koma-ink/85">“{t.quote}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t-2 border-dashed border-koma-line pt-4">
                <Avatar name={t.name} colors={t.avatar} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 font-display font-bold">
                    {t.name} {t.studio && <Building2 className="h-4 w-4 text-koma-orange" />}
                  </p>
                  <p className="text-xs text-koma-ink/60">{t.role}</p>
                </div>
                <span className="badge shrink-0 bg-koma-ink text-white">{t.stat}</span>
              </figcaption>
            </motion.figure>
          ))}
        </div>

        {/* Banda de estudios + stats */}
        <div className="mt-10 grid gap-6 rounded-deck border-2 border-koma-ink bg-koma-hot p-6 text-white shadow-deck md:grid-cols-[1.2fr_2fr] md:p-10">
          <div>
            <Sparkles className="mb-3 h-8 w-8" />
            <h3 className="text-2xl font-bold md:text-3xl">¿Eres un estudio?</h3>
            <p className="mt-2 text-white/85">Equipos, roles, slots compartidos y facturación centralizada. KomaDeck Studio crece contigo.</p>
            <a id="abrir" href="#abrir" className="mt-5 inline-flex items-center gap-2 rounded-xl border-2 border-koma-ink bg-white px-5 py-3 font-display font-bold text-koma-ink shadow-deck-sm transition-transform hover:-translate-y-0.5">
              Crear cuenta de Estudio
            </a>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            {STATS.map((s) => (
              <div key={s.label} className="rounded-xl border-2 border-koma-ink bg-koma-ink/90 p-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-white/60">{s.label}</dt>
                <dd className="font-display text-3xl font-bold text-koma-cyan md:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
