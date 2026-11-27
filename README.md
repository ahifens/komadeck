# KomaDeck — Landing

React 18 + Vite + Tailwind CSS 3 + Framer Motion + Lucide Icons.

## Arrancar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de producción en /dist
```

## Estructura

```
src/
├─ App.jsx                    # Composición de la página
├─ main.jsx / index.css       # Entrada + capas Tailwind (botones, badges, deck-card, marca de agua)
├─ data/content.js            # Todos los textos y datos de ejemplo (artistas, chat, testimonios…)
└─ components/
   ├─ Logo.jsx                # Isotipo K + wordmark
   ├─ ui.jsx                  # Badge, Avatar, WatermarkOverlay, ProtectedTag, SectionHeader
   ├─ ArtPreview.jsx          # Arte SVG generativo (sustituir por <img> con obras reales)
   ├─ Navbar.jsx              # Nav sticky, buscador con filtro de categoría, menú móvil
   ├─ Hero.jsx                # Título, CTAs, deck flotante con parallax, marquee de stats
   ├─ DeckExplorer.jsx        # Filtros tipo píldora + grid animado
   ├─ ArtistCard.jsx          # Tarjeta "Deck" de artista/estudio
   ├─ WatermarkShowcase.jsx   # Slider Antes/Después + estilos de marca de agua
   ├─ CommissionFlow.jsx      # Stepper de 5 pasos + chat simulado + línea de tiempo
   ├─ Testimonials.jsx        # Testimonios + bloque de estudios
   └─ Footer.jsx              # Newsletter, enlaces, redes, estado de la plataforma
```

## Paleta (tailwind.config.js → `koma.*`)

| Token | Hex | Uso |
|---|---|---|
| `koma-pink` | #FF2E93 | Acento principal |
| `koma-orange` | #FF6B00 | Acento / gradiente |
| `koma-cyan` | #00E5FF | Acento frío |
| `koma-ink` | #140E2E | Texto, bordes, fondos oscuros |
| `koma-black` | #0B081A | Footer |
| `koma-off` | #F8F9FA | Fondo claro |
| `koma-line` | #EFEFFA | Bordes y superficies sutiles |

Gradientes: `bg-koma-hot` (rosa→naranja), `bg-koma-full` (rosa→naranja→cyan), `bg-koma-cool`.
Sombras "deck": `shadow-deck`, `shadow-deck-sm`, `shadow-deck-pink`.

## Desplegar en Render

Render despliega desde un repositorio Git (GitHub, GitLab o Bitbucket).

1. Sube esta carpeta a un repositorio nuevo (sin `node_modules` ni `dist`; ya están en `.gitignore`).
2. En Render: **New → Blueprint** y elige el repo. Render lee `render.yaml` y crea el sitio estático solo.
   - O bien **New → Static Site** a mano con:
     - Build Command: `npm install && npm run build`
     - Publish Directory: `dist`
3. Cada `git push` a la rama principal vuelve a desplegar.
