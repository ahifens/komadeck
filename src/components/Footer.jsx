import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, AtSign, CheckCircle2, Github, Instagram, Twitch, Twitter, Youtube } from 'lucide-react'
import Logo from './Logo'

const COLUMNS = [
  { title: 'Plataforma', links: ['Explorar Artistas', 'Comisiones Abiertas', 'Marcas de agua', 'Pagos seguros', 'Precios'] },
  { title: 'Para Artistas', links: ['Crear Portfolio', 'KomaDeck Studio', 'Guía de precios', 'Centro de ayuda'] },
  { title: 'Comunidad', links: ['Blog', 'Discord', 'Eventos', 'Embajadores'] },
  { title: 'Legal', links: ['Términos de uso', 'Privacidad', 'Cookies', 'Derechos de autor / DMCA'] },
]

const SOCIALS = [
  { icon: Twitter, label: 'X / Twitter' },
  { icon: Instagram, label: 'Instagram' },
  { icon: Youtube, label: 'YouTube' },
  { icon: Twitch, label: 'Twitch' },
  { icon: Github, label: 'GitHub' },
]

export default function Footer() {
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState(false)

  return (
    <footer className="relative overflow-hidden bg-koma-black text-white">
      <div className="h-2 bg-koma-full" />

      {/* Newsletter */}
      <div className="container-koma py-14">
        <div className="grid items-center gap-8 rounded-deck border-2 border-white/10 bg-koma-ink p-6 md:grid-cols-2 md:p-10">
          <div>
            <h3 className="text-3xl font-bold md:text-4xl">
              Únete a la <span className="text-gradient">Deck</span> 🃏
            </h3>
            <p className="mt-2 text-white/60">Tips para artistas, convocatorias de comisiones y novedades. Una vez al mes, cero spam.</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (/\S+@\S+\.\S+/.test(email)) setJoined(true)
            }}
            className="relative"
          >
            <AnimatePresence mode="wait">
              {joined ? (
                <motion.p key="ok" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-2 rounded-xl border-2 border-koma-cyan bg-koma-cyan/10 px-4 py-4 font-bold text-koma-cyan">
                  <CheckCircle2 className="h-5 w-5" /> ¡Ya estás en la Deck! Revisa tu correo.
                </motion.p>
              ) : (
                <motion.div key="form" exit={{ opacity: 0 }} className="flex flex-col gap-2 sm:flex-row">
                  <label className="relative flex-1">
                    <span className="sr-only">Correo electrónico</span>
                    <AtSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="h-full w-full rounded-xl border-2 border-white/15 bg-koma-black py-3.5 pl-9 pr-3 text-sm outline-none transition-colors focus:border-koma-pink"
                    />
                  </label>
                  <button className="btn-hot group">
                    Suscribirme <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
      </div>

      {/* Enlaces */}
      <div className="container-koma grid gap-10 pb-12 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo dark />
          <p className="mt-4 max-w-xs text-sm text-white/55">La plataforma donde el arte se protege y los proyectos cobran vida. Hecho por y para artistas.</p>
          <div className="mt-5 flex gap-2">
            {SOCIALS.map(({ icon: Icon, label }) => (
              <a
                key={label}
                href="#"
                aria-label={label}
                className="grid h-10 w-10 place-items-center rounded-xl border-2 border-white/15 transition-all hover:-translate-y-1 hover:border-koma-pink hover:bg-koma-pink"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-koma-cyan">{col.title}</p>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l}>
                  <a href="#" className="text-sm text-white/60 transition-colors hover:text-white">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="container-koma flex flex-col items-center justify-between gap-4 py-6 text-xs text-white/45 md:flex-row">
          <p>© {new Date().getFullYear()} KomaDeck. Todos los derechos reservados.</p>
          <a href="#" className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 font-semibold text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Todos los sistemas operativos
          </a>
          <p>Hecho con 💖 y mucho café · ES / USD</p>
        </div>
      </div>
    </footer>
  )
}
