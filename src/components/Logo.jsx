import { useId } from 'react'

/**
 * Isotipo de KomaDeck según la guía de marca:
 * "K" con gradiente rosa→magenta→mandarina y contorno tinta, sobre una carta con
 * cola de bocadillo (chat), dos cartas apiladas detrás (cyan + mandarina),
 * trama halftone y destellos manga.
 *
 * variant: "color" (por defecto) · "mono-dark" (blanco, para fondos oscuros) · "mono-light" (tinta)
 */
export function KomaMark({ className = 'h-10 w-10', variant = 'color' }) {
  const id = useId().replace(/:/g, '')
  const mono = variant !== 'color'
  const ink = variant === 'mono-dark' ? '#FFFFFF' : '#140E2E'
  const paper = variant === 'mono-dark' ? '#0B081A' : '#FFFFFF'

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={`${id}-k`} x1="10" y1="12" x2="40" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF2E93" />
          <stop offset="0.5" stopColor="#E0309E" />
          <stop offset="1" stopColor="#FF6B00" />
        </linearGradient>
      </defs>

      {/* Cartas apiladas */}
      <rect x="24" y="13" width="28" height="38" rx="5" transform="rotate(14 38 32)"
        fill={mono ? paper : '#FF6B00'} stroke={ink} strokeWidth="2.5" />
      <rect x="21" y="11" width="28" height="38" rx="5" transform="rotate(7 35 30)"
        fill={mono ? paper : '#00E5FF'} stroke={ink} strokeWidth="2.5" />

      {/* Carta frontal con cola de bocadillo */}
      <path
        d="M19 8h22a5 5 0 0 1 5 5v30a5 5 0 0 1-5 5H29l-9 8 1.5-8H19a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5Z"
        fill={paper}
        stroke={mono ? ink : '#FF2E93'}
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Trama halftone */}
      {!mono &&
        [0, 1, 2, 3].map((r) =>
          [0, 1, 2].map((c) => (
            <circle key={`${r}-${c}`} cx={34 + c * 3.2 + (r % 2) * 1.6} cy={17 + r * 3.2} r="0.8" fill="#140E2E" opacity="0.18" />
          )),
        )}

      {/* K */}
      <path
        d="M8 14h11v12.5L29.5 14H42L29 29.5 42.5 49H30l-8.2-12.6L19 39.5V49H8Z"
        fill={mono ? ink : `url(#${id}-k)`}
        stroke={mono ? ink : '#140E2E'}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Brillo interior */}
      {!mono && <path d="M11 17v8M31 17l-4 4.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />}

      {/* Destellos manga */}
      <g strokeWidth="2.4" strokeLinecap="round">
        <path d="M49 9l3.5-5" stroke={mono ? ink : '#FF2E93'} />
        <path d="M52 13.5l5.5-2.5" stroke={mono ? ink : '#FF6B00'} />
        <path d="M53.5 18.5h5" stroke={mono ? ink : '#FF2E93'} />
        <path d="M9 53l-4.5 3.5" stroke={mono ? ink : '#FF2E93'} />
        <path d="M13 56.5l-2 5" stroke={mono ? ink : '#FF6B00'} />
        <path d="M6 48.5H1.5" stroke={mono ? ink : '#FF6B00'} />
      </g>
    </svg>
  )
}

/** Lockup principal: isotipo + "Koma" tinta + "Deck" rosa eléctrico. */
export default function Logo({ dark = false, compact = false, className = '' }) {
  return (
    <a href="#top" className={`group inline-flex items-center gap-1.5 ${className}`} aria-label="KomaDeck — inicio">
      <span className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
        <KomaMark className={compact ? 'h-9 w-9' : 'h-11 w-11'} />
      </span>
      <span className={`font-brand text-[1.4rem] font-extrabold leading-none tracking-[-0.03em] ${dark ? 'text-white' : 'text-koma-ink'}`}>
        {compact ? (
          <>
            K<span className="text-koma-pink">D</span>
          </>
        ) : (
          <>
            Koma<span className="text-koma-pink">Deck</span>
          </>
        )}
      </span>
    </a>
  )
}

/** Sticker "COMMISSION OPEN // KomaDeck" de la guía de marca. */
export function CommissionSticker({ className = '' }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-2xl border-2 border-koma-ink bg-white py-2 pl-2 pr-4 shadow-deck-sm ring-4 ring-white ${className}`}
    >
      <KomaMark className="h-11 w-11" />
      <div className="leading-none">
        <p className="font-brand text-base font-extrabold uppercase tracking-tight text-koma-ink">Commission</p>
        <p className="font-brand text-base font-extrabold uppercase tracking-tight text-koma-ink">
          Open <span className="text-[10px] font-bold normal-case text-koma-ink/60">// Koma<span className="text-koma-pink">Deck</span></span>
        </p>
      </div>
    </div>
  )
}
