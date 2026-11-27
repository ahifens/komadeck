/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        koma: {
          pink: '#FF2E93',     // Rosa Eléctrico
          orange: '#FF6B00',   // Mandarina Ácido
          cyan: '#00E5FF',     // Cyan Vibrante
          ink: '#140E2E',      // Violeta / Tinta Profunda
          black: '#0B081A',    // Negro Mate
          off: '#F8F9FA',      // Off-White
          line: '#EFEFFA',     // Gris claro bordes
        },
      },
      fontFamily: {
        brand: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'koma-hot': 'linear-gradient(135deg, #FF2E93 0%, #FF6B00 100%)',
        'koma-full': 'linear-gradient(120deg, #FF2E93 0%, #FF6B00 50%, #00E5FF 100%)',
        'koma-cool': 'linear-gradient(135deg, #00E5FF 0%, #FF2E93 100%)',
        'halftone': 'radial-gradient(rgba(20,14,46,0.12) 1px, transparent 1.2px)',
      },
      boxShadow: {
        deck: '6px 6px 0 0 #140E2E',
        'deck-sm': '3px 3px 0 0 #140E2E',
        'deck-pink': '6px 6px 0 0 #FF2E93',
        glow: '0 10px 40px -10px rgba(255,46,147,0.6)',
      },
      borderRadius: {
        deck: '1.25rem',
      },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'gradient-x': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        marquee: 'marquee 30s linear infinite',
        'gradient-x': 'gradient-x 4s ease infinite',
      },
    },
  },
  plugins: [],
}
