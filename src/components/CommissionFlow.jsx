import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2, ClipboardList, FileImage, Lock, MessagesSquare, PackageCheck, Pause, Play, SendHorizontal, Wallet, Workflow,
} from 'lucide-react'
import { Avatar, SectionHeader } from './ui'
import { CHAT_SCRIPT, FLOW_STEPS, TIMELINE } from '../data/content'

const STEP_ICONS = [ClipboardList, Wallet, MessagesSquare, Lock, PackageCheck]

function Stepper({ active, setActive }) {
  return (
    <ol className="relative grid gap-3 md:grid-cols-5">
      {/* Línea de progreso (desktop) */}
      <div className="absolute left-[10%] right-[10%] top-7 hidden h-1 rounded-full bg-koma-line md:block">
        <motion.div className="h-full rounded-full bg-koma-full" animate={{ width: `${((active - 1) / 4) * 100}%` }} transition={{ type: 'spring', stiffness: 80 }} />
      </div>
      {FLOW_STEPS.map((s, i) => {
        const Icon = STEP_ICONS[i]
        const state = s.id < active ? 'done' : s.id === active ? 'active' : 'todo'
        return (
          <li key={s.id}>
            <button
              onClick={() => setActive(s.id)}
              className={`relative flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors md:flex-col md:text-center ${
                state === 'active' ? 'bg-white md:bg-transparent' : ''
              }`}
            >
              <motion.span
                animate={{ scale: state === 'active' ? 1.12 : 1, rotate: state === 'active' ? -6 : 0 }}
                className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-koma-ink shadow-deck-sm"
                style={{ background: state === 'todo' ? '#fff' : s.color, color: state === 'todo' ? '#140E2E' : s.color === '#00E5FF' ? '#140E2E' : '#fff' }}
              >
                {state === 'done' ? <CheckCircle2 className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
              </motion.span>
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-koma-ink/40">Paso {s.id}</span>
                <span className="block font-display font-bold leading-tight">{s.title}</span>
                <span className="block text-xs text-koma-ink/60">{s.subtitle}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

function Bubble({ msg }) {
  if (msg.from === 'system') {
    return (
      <motion.div layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex justify-center">
        <span className="rounded-full border-2 border-koma-ink bg-koma-cyan/30 px-3 py-1 text-xs font-bold">{msg.text}</span>
      </motion.div>
    )
  }
  const mine = msg.from === 'client'
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, x: mine ? 20 : -20 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      className={`flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}
    >
      <Avatar name={mine ? 'Martina Sol' : 'Mika Hoshino'} colors={mine ? ['#00E5FF', '#140E2E'] : ['#FF2E93', '#FF6B00']} size="h-7 w-7" className="text-[10px]" />
      <div
        className={`max-w-[78%] rounded-2xl border-2 border-koma-ink px-3 py-2 text-sm ${
          mine ? 'rounded-br-sm bg-koma-ink text-white' : 'rounded-bl-sm bg-white'
        }`}
      >
        {msg.text}
        {msg.attachment && (
          <span className={`mt-2 flex items-center gap-2 rounded-lg p-2 text-xs font-semibold ${mine ? 'bg-white/10' : 'bg-koma-line'}`}>
            <FileImage className="h-4 w-4 text-koma-pink" /> {msg.attachment}
            <Lock className="ml-auto h-3 w-3" />
          </span>
        )}
      </div>
    </motion.div>
  )
}

export default function CommissionFlow() {
  const [active, setActive] = useState(1)
  const [autoplay, setAutoplay] = useState(true)
  const [extra, setExtra] = useState([])
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const scroller = useRef(null)
  const sectionRef = useRef(null)
  const [visible, setVisible] = useState(false)

  // Solo reproducir cuando la sección está en pantalla
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    io.observe(sectionRef.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!autoplay || !visible) return
    const t = setInterval(() => setActive((a) => (a % 5) + 1), 3200)
    return () => clearInterval(t)
  }, [autoplay, visible])

  const messages = [...CHAT_SCRIPT.filter((m) => m.step <= active), ...extra]

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, typing])

  const pick = (id) => {
    setAutoplay(false)
    setActive(id)
  }

  const send = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    setAutoplay(false)
    setExtra((x) => [...x, { from: 'client', text: draft.trim() }])
    setDraft('')
    setTyping(true)
    setTimeout(() => {
      setTyping(false)
      setExtra((x) => [...x, { from: 'artist', text: '¡Anotado! Lo añado a la próxima revisión ✨' }])
    }, 1400)
  }

  return (
    <section ref={sectionRef} className="relative py-20 md:py-28">
      <div className="container-koma">
        <SectionHeader eyebrow={<><Workflow className="h-3.5 w-3.5" /> Comisiones & Chat en tiempo real</>} title={<>De la idea a la entrega, <span className="text-gradient">en un solo hilo</span></>}>
          Briefing, pago seguro, revisiones y entrega final: todo conectado, todo con historial.
        </SectionHeader>

        <div className="mb-10 flex items-center justify-end">
          <button onClick={() => setAutoplay((v) => !v)} className="inline-flex items-center gap-2 rounded-full border-2 border-koma-ink bg-white px-3 py-1.5 text-xs font-bold">
            {autoplay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} {autoplay ? 'Pausar demo' : 'Reproducir demo'}
          </button>
        </div>

        <Stepper active={active} setActive={pick} />

        <AnimatePresence mode="wait">
          <motion.p
            key={active}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-8 max-w-xl text-center text-koma-ink/70"
          >
            {FLOW_STEPS[active - 1].desc}
          </motion.p>
        </AnimatePresence>

        {/* Panel simulado */}
        <div className="deck-card mt-10 grid overflow-hidden lg:grid-cols-[1fr_300px]">
          <div className="flex min-h-[460px] flex-col">
            <div className="flex items-center gap-3 border-b-2 border-koma-ink bg-koma-off px-4 py-3">
              <Avatar name="Mika Hoshino" colors={['#FF2E93', '#FF6B00']} />
              <div className="flex-1">
                <p className="font-display font-bold leading-tight">Portada "Neón Eterno"</p>
                <p className="flex items-center gap-1.5 text-xs text-koma-ink/60">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Mika Hoshino · en línea
                </p>
              </div>
              <span className="badge hidden border-2 border-koma-ink bg-koma-orange text-white sm:inline-flex">$180 en custodia</span>
            </div>

            <div ref={scroller} className="h-[360px] flex-1 space-y-3 overflow-y-auto bg-halftone bg-halftone-sm p-4">
              <AnimatePresence initial={false}>
                {messages.map((m, i) => (
                  <Bubble key={`${m.text}-${i}`} msg={m} />
                ))}
              </AnimatePresence>
              {typing && (
                <div className="flex items-center gap-1 pl-9">
                  {[0, 1, 2].map((i) => (
                    <motion.span key={i} className="h-2 w-2 rounded-full bg-koma-ink/50" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.12 }} />
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={send} className="flex gap-2 border-t-2 border-koma-ink p-3">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Escribe feedback al artista…"
                className="min-w-0 flex-1 rounded-xl border-2 border-koma-ink px-3 text-sm outline-none focus:shadow-deck-sm"
              />
              <button className="btn-hot px-4 py-2.5" aria-label="Enviar">
                <SendHorizontal className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Línea de tiempo */}
          <aside className="border-t-2 border-koma-ink bg-koma-ink p-5 text-white lg:border-l-2 lg:border-t-0">
            <p className="mb-4 text-xs font-bold uppercase tracking-wider text-white/50">Línea de tiempo del proyecto</p>
            <ol className="relative space-y-4 border-l-2 border-white/15 pl-5">
              {TIMELINE.map((t, i) => {
                const done = t.step <= active
                return (
                  <li key={i} className="relative">
                    <motion.span
                      animate={{ scale: done ? 1 : 0.7, backgroundColor: done ? '#FF2E93' : '#2a2350' }}
                      className="absolute -left-[29px] top-0.5 grid h-4 w-4 place-items-center rounded-full border-2 border-koma-ink"
                    />
                    <p className={`text-sm font-semibold ${done ? 'text-white' : 'text-white/35'}`}>{t.label}</p>
                    <p className="text-xs text-white/40">{t.date}</p>
                  </li>
                )
              })}
            </ol>

            <div className="mt-6 rounded-xl bg-white/5 p-3">
              <div className="mb-1 flex justify-between text-xs font-bold">
                <span>Progreso</span>
                <span className="text-koma-cyan">{active * 20}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <motion.div className="h-full bg-koma-full" animate={{ width: `${active * 20}%` }} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
