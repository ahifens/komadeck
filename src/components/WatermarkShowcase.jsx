import { useCallback, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Fingerprint, Grid3x3, MoveHorizontal, ShieldCheck, Stamp, UserRound, EyeOff, Unlock } from 'lucide-react'
import ArtPreview from './ArtPreview'
import { SectionHeader } from './ui'

const MODES = [
  { id: 'tile', label: 'Mosaico', icon: Grid3x3 },
  { id: 'stamp', label: 'Sello', icon: Stamp },
  { id: 'client', label: 'Nombre cliente', icon: UserRound },
]

const FEATURES = [
  { icon: ShieldCheck, title: 'Automática al subir', text: 'Cada obra recibe su marca al publicarse. Sin Photoshop, sin pasos extra.' },
  { icon: Fingerprint, title: 'Dinámica y rastreable', text: 'Incluye el nombre del cliente y un ID invisible: si se filtra, sabes de dónde.' },
  { icon: EyeOff, title: 'Bloqueo de descarga', text: 'Previews en baja resolución, sin clic derecho ni arrastre hasta el pago.' },
  { icon: Unlock, title: 'Se libera al pagar', text: 'Al aprobar la entrega, el cliente recibe el archivo limpio en alta.' },
]

function WatermarkLayer({ mode, opacity, client }) {
  const text = mode === 'client' ? `${client || 'Cliente'} · #KD-4821` : 'KomaDeck ©'
  if (mode === 'stamp') {
    return (
      <div className="absolute inset-0 grid place-items-center" style={{ opacity }}>
        <div className="-rotate-12 rounded-2xl border-4 border-white/90 px-6 py-3 text-center font-display text-white shadow-2xl backdrop-blur-[2px]">
          <p className="text-3xl font-bold tracking-widest md:text-4xl">PREVIEW</p>
          <p className="text-xs font-bold uppercase tracking-[0.3em]">Protegido por KomaDeck</p>
        </div>
      </div>
    )
  }
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ opacity }}>
      <div className="absolute -inset-1/2 flex rotate-[-24deg] flex-col justify-center gap-8">
        {[...Array(14)].map((_, r) => (
          <div key={r} className="flex gap-10 whitespace-nowrap font-display text-sm font-bold text-white/80 md:text-base" style={{ marginLeft: r % 2 ? 60 : 0 }}>
            {[...Array(12)].map((_, c) => (
              <span key={c}>{text}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function WatermarkShowcase() {
  const [pos, setPos] = useState(50)
  const [mode, setMode] = useState('tile')
  const [opacity, setOpacity] = useState(0.75)
  const [client, setClient] = useState('Martina Sol')
  const ref = useRef(null)
  const dragging = useRef(false)

  const update = useCallback((clientX) => {
    const r = ref.current.getBoundingClientRect()
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)))
  }, [])

  return (
    <section id="como-funciona" className="relative overflow-hidden bg-koma-ink py-20 text-white md:py-28">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1.2px)] [background-size:16px_16px]" />
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-koma-pink/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-koma-cyan/20 blur-3xl" />

      <div className="container-koma relative">
        <SectionHeader dark eyebrow={<><ShieldCheck className="h-3.5 w-3.5" /> Watermark & Portfolio Protegido</>} title={<>Tu arte, <span className="text-gradient">blindado</span> hasta el último pago</>}>
          KomaDeck añade marcas de agua automáticas y dinámicas a cada preview para evitar el robo de arte antes de que el cliente finalice el pago.
        </SectionHeader>

        <div className="grid items-start gap-10 lg:grid-cols-[1.3fr_1fr]">
          {/* Slider Antes / Después */}
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <div
              ref={ref}
              className="relative aspect-[4/3] cursor-ew-resize select-none overflow-hidden rounded-deck border-2 border-white shadow-[8px_8px_0_0_#FF2E93] touch-none"
              onPointerDown={(e) => {
                dragging.current = true
                e.currentTarget.setPointerCapture(e.pointerId)
                update(e.clientX)
              }}
              onPointerMove={(e) => dragging.current && update(e.clientX)}
              onPointerUp={() => (dragging.current = false)}
              role="slider"
              aria-label="Comparar antes y después de la marca de agua"
              aria-valuenow={Math.round(pos)}
              aria-valuemin={0}
              aria-valuemax={100}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 5))
                if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 5))
              }}
            >
              {/* Después (protegido) */}
              <ArtPreview variant={3} className="absolute inset-0 h-full w-full" />
              <WatermarkLayer mode={mode} opacity={opacity} client={client} />

              {/* Antes (original) recortado */}
              <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
                <ArtPreview variant={3} className="h-full w-full" />
              </div>

              <span className="badge absolute left-3 top-3 bg-white text-koma-ink">Original</span>
              <span className="badge absolute right-3 top-3 bg-koma-hot text-white">🔒 Watermarked</span>

              {/* Manija */}
              <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${pos}%` }}>
                <div className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-koma-ink bg-white text-koma-ink shadow-deck-sm">
                  <MoveHorizontal className="h-5 w-5" />
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-sm text-white/50">Arrastra para comparar · también con ← →</p>
          </motion.div>

          {/* Controles */}
          <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="space-y-6">
            <div className="rounded-deck border-2 border-white/15 bg-white/5 p-5 backdrop-blur">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white/60">Estilo de marca</p>
              <div className="grid grid-cols-3 gap-2">
                {MODES.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setMode(id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-bold transition-all ${
                      mode === id ? 'border-koma-cyan bg-koma-cyan text-koma-ink' : 'border-white/20 hover:border-white/50'
                    }`}
                  >
                    <Icon className="h-5 w-5" /> {label}
                  </button>
                ))}
              </div>

              {mode === 'client' && (
                <label className="mt-4 block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-white/60">Nombre del cliente</span>
                  <input
                    value={client}
                    onChange={(e) => setClient(e.target.value.slice(0, 24))}
                    className="w-full rounded-xl border-2 border-white/20 bg-koma-black px-3 py-2 text-sm outline-none focus:border-koma-pink"
                  />
                </label>
              )}

              <label className="mt-4 block">
                <span className="mb-2 flex justify-between text-xs font-bold uppercase tracking-wider text-white/60">
                  Intensidad <span className="text-koma-cyan">{Math.round(opacity * 100)}%</span>
                </span>
                <input
                  type="range"
                  min="0.2"
                  max="1"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => setOpacity(+e.target.value)}
                  className="w-full accent-koma-pink"
                />
              </label>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, text }, i) => (
                <motion.li
                  key={title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="rounded-xl border-2 border-white/10 bg-white/5 p-4"
                >
                  <Icon className="mb-2 h-5 w-5 text-koma-pink" />
                  <p className="font-display font-bold">{title}</p>
                  <p className="mt-1 text-sm text-white/60">{text}</p>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
