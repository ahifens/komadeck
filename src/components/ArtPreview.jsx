import { useId } from 'react'

/**
 * "Arte" generativo en SVG para las previsualizaciones (sin imágenes externas).
 * Sustituye por <img src={artwork.url} /> cuando conectes obras reales.
 * variant: 0 atardecer · 1 nebulosa · 2 isométrico 3D · 3 personaje VTuber · 4 viñeta manga · 5 UI
 */
export default function ArtPreview({ variant = 0, className = '' }) {
  const id = useId().replace(/:/g, '')
  const g = (n) => `${id}-${n}`

  const scenes = {
    0: (
      <>
        <defs>
          <linearGradient id={g('sky')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#140E2E" />
            <stop offset="0.55" stopColor="#FF2E93" />
            <stop offset="1" stopColor="#FF6B00" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${g('sky')})`} />
        <circle cx="200" cy="175" r="70" fill="#FFD7A8" opacity="0.9" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x="120" y={165 + i * 14} width="160" height={5 - i} fill="#FF2E93" opacity="0.8" />
        ))}
        <path d="M0 230 L80 170 L140 215 L210 150 L290 220 L350 180 L400 210 V300 H0Z" fill="#140E2E" />
        <path d="M0 260 L100 225 L200 255 L300 230 L400 250 V300 H0Z" fill="#0B081A" />
        {[...Array(18)].map((_, i) => (
          <circle key={i} cx={(i * 53) % 400} cy={(i * 37) % 110} r={i % 3 ? 1 : 1.8} fill="#fff" opacity="0.7" />
        ))}
      </>
    ),
    1: (
      <>
        <defs>
          <radialGradient id={g('neb')} cx="0.35" cy="0.4" r="0.8">
            <stop offset="0" stopColor="#00E5FF" stopOpacity="0.9" />
            <stop offset="0.4" stopColor="#FF2E93" stopOpacity="0.6" />
            <stop offset="1" stopColor="#0B081A" />
          </radialGradient>
          <linearGradient id={g('pl')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FF6B00" />
            <stop offset="1" stopColor="#FF2E93" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="#0B081A" />
        <rect width="400" height="300" fill={`url(#${g('neb')})`} />
        {[...Array(40)].map((_, i) => (
          <circle key={i} cx={(i * 97) % 400} cy={(i * 61) % 300} r={i % 5 ? 0.9 : 2} fill="#fff" opacity="0.8" />
        ))}
        <circle cx="270" cy="160" r="58" fill={`url(#${g('pl')})`} />
        <ellipse cx="270" cy="160" rx="105" ry="20" fill="none" stroke="#00E5FF" strokeWidth="5" transform="rotate(-18 270 160)" />
        <circle cx="90" cy="70" r="14" fill="#F8F9FA" />
      </>
    ),
    2: (
      <>
        <rect width="400" height="300" fill="#EFEFFA" />
        {[
          [200, 90, '#FF2E93'],
          [150, 140, '#00E5FF'],
          [250, 140, '#FF6B00'],
          [200, 190, '#140E2E'],
        ].map(([x, y, c], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M0 -40 L50 -15 L0 10 L-50 -15Z" fill={c} opacity="0.95" />
            <path d="M-50 -15 L0 10 V60 L-50 35Z" fill={c} opacity="0.7" />
            <path d="M50 -15 L0 10 V60 L50 35Z" fill={c} opacity="0.45" />
          </g>
        ))}
        <circle cx="330" cy="60" r="18" fill="none" stroke="#140E2E" strokeWidth="3" strokeDasharray="6 5" />
      </>
    ),
    3: (
      <>
        <defs>
          <linearGradient id={g('bg')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#00E5FF" />
            <stop offset="1" stopColor="#FF2E93" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${g('bg')})`} />
        {[...Array(9)].map((_, i) => (
          <circle key={i} cx={40 + i * 42} cy={i % 2 ? 40 : 260} r="10" fill="#fff" opacity="0.25" />
        ))}
        {/* cuerpo */}
        <path d="M120 300 Q200 210 280 300Z" fill="#140E2E" />
        {/* pelo trasero */}
        <path d="M128 150 Q120 260 160 270 L240 270 Q280 260 272 150Z" fill="#FF6B00" />
        {/* cara */}
        <ellipse cx="200" cy="155" rx="62" ry="68" fill="#FFE8DC" />
        {/* flequillo */}
        <path d="M134 150 Q140 70 200 72 Q262 70 268 150 L250 118 L232 140 L214 108 L196 138 L176 110 L160 140Z" fill="#FF6B00" />
        {/* orejas de gato */}
        <path d="M145 95 L150 45 L182 80Z" fill="#FF6B00" />
        <path d="M255 95 L250 45 L218 80Z" fill="#FF6B00" />
        {/* ojos */}
        <ellipse cx="177" cy="165" rx="11" ry="15" fill="#140E2E" />
        <ellipse cx="223" cy="165" rx="11" ry="15" fill="#140E2E" />
        <circle cx="181" cy="159" r="4" fill="#fff" />
        <circle cx="227" cy="159" r="4" fill="#fff" />
        <ellipse cx="165" cy="188" rx="9" ry="5" fill="#FF2E93" opacity="0.5" />
        <ellipse cx="235" cy="188" rx="9" ry="5" fill="#FF2E93" opacity="0.5" />
        <path d="M192 192 Q200 199 208 192" stroke="#140E2E" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ),
    4: (
      <>
        <rect width="400" height="300" fill="#F8F9FA" />
        {[...Array(48)].map((_, i) => {
          const a = (i / 48) * Math.PI * 2
          return (
            <line
              key={i}
              x1={200 + Math.cos(a) * 60}
              y1={150 + Math.sin(a) * 60}
              x2={200 + Math.cos(a) * 320}
              y2={150 + Math.sin(a) * 320}
              stroke="#140E2E"
              strokeWidth={i % 3 ? 1.5 : 4}
            />
          )
        })}
        <path
          d="M200 70 L222 112 L270 92 L250 135 L300 150 L250 168 L272 212 L222 190 L200 232 L178 190 L128 212 L150 168 L100 150 L150 135 L130 92 L178 112Z"
          fill="#FF2E93"
          stroke="#140E2E"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <text x="200" y="165" textAnchor="middle" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="40" fill="#fff" stroke="#140E2E" strokeWidth="2">
          BAM!
        </text>
        <rect x="8" y="8" width="384" height="284" fill="none" stroke="#140E2E" strokeWidth="8" />
      </>
    ),
    5: (
      <>
        <rect width="400" height="300" fill="#140E2E" />
        <rect x="30" y="30" width="340" height="240" rx="18" fill="#0B081A" stroke="#00E5FF" strokeOpacity="0.4" strokeWidth="2" />
        <rect x="50" y="50" width="90" height="200" rx="10" fill="#FF2E93" opacity="0.2" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x="62" y={66 + i * 28} width={i === 1 ? 66 : 50} height="12" rx="6" fill={i === 1 ? '#FF2E93' : '#F8F9FA'} opacity={i === 1 ? 1 : 0.4} />
        ))}
        <rect x="160" y="50" width="190" height="90" rx="12" fill="none" stroke="#FF6B00" strokeWidth="2" />
        <path d="M172 125 L210 95 L240 110 L275 70 L338 90" stroke="#00E5FF" strokeWidth="4" fill="none" strokeLinecap="round" />
        <rect x="160" y="155" width="90" height="95" rx="12" fill="#00E5FF" opacity="0.85" />
        <rect x="260" y="155" width="90" height="95" rx="12" fill="#FF6B00" opacity="0.85" />
        <circle cx="205" cy="200" r="20" fill="#140E2E" />
      </>
    ),
  }

  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="Vista previa de obra">
      {scenes[variant % 6]}
    </svg>
  )
}
