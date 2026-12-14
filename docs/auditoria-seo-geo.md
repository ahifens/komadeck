# Auditoría SEO y GEO (diciembre de 2026)

Auditoría de la web de demostración (`web/index.html`). Todavía no se ha cambiado nada a raíz de ella.

## Bloqueos principales

- **Sin JavaScript la página está vacía.** El HTML solo contiene «Cargando KomaDeck…»; todo el contenido lo pinta JavaScript. Google lo renderiza con retraso y, en general, los rastreadores de los motores con IA no ejecutan JavaScript.
- **Rutas con `#`.** Blog, precios, perfiles y webs de artista usan `#blog`, `#deck-…`, etc. Para un buscador son una sola URL, así que no se pueden indexar por separado.
- **`noindex`** en la versión pública, a propósito mientras sea una demo.
- **Faltan las piezas básicas:** título igual en todas las páginas («KomaDeck»), sin `meta description`, canonical, Open Graph, JSON-LD, `robots.txt` ni `sitemap.xml`.

**Recomendación:** hacer el SEO/GEO en la versión de producción con Next.js en Vercel. Next.js genera el HTML en el servidor, con URLs reales (`/blog/[slug]`, `/artistas/[slug]`), metadatos por página, `sitemap.ts`, `robots.ts` y un grafo JSON-LD. Del prototipo se reutilizan los textos, la estructura y las FAQs.

## Contenido y estructura

- Cada página tiene un solo H1, pero el de la portada es el eslogan («¡Donde el arte se protege y los proyectos cobran vida !», con un espacio antes del «!»). No dice qué es KomaDeck.
- Falta un bloque «answer-first» con una definición citable de KomaDeck al inicio.
- Hay 6 FAQs en Precios. Su título no es un `H2` y no tienen marcado `FAQPage`.
- Quedan huecos sin rellenar: `[TARIFA ARTISTAS]`, `[PRECIO]`, `[PUNTOS POR MES]`, `[PLAZO]` y `[DOMINIO]`. No se pueden citar ni meter en el schema.
- E-E-A-T: falta una página de «Quiénes somos», autoría en el blog y las páginas legales.
- Perfiles y directorio: los servicios están en `H3` sin un `H2` encima, y las tarjetas del directorio no tienen encabezados.
- Imágenes: las obras son ilustraciones de ejemplo. Con obras reales harán falta textos alternativos y sitemap de imágenes.
- Las fuentes se cargan desde Google Fonts. Conviene alojarlas en la web (con `next/font`), por rendimiento y privacidad.

## Formulario de contacto (versión real)

- Una ruta de servidor en Next.js con validación en cliente y servidor, limpieza de datos, campo trampa y límite de envíos.
- Se guarda en Supabase (Soporte).
- Dos correos con Resend: un aviso al equipo con `Reply-To` del usuario y una respuesta automática al usuario.
- Resend no envía desde `@gmail.com`: el remitente tiene que ser un dominio propio verificado. Direcciones del dominio: `hola@`, `soporte@`, `privacidad@` y `equipo@komadeck.art` (reenvío a un Gmail personal).

## Datos pendientes de confirmar

1. ~~Dominio definitivo~~ → **komadeck.art**.
2. Si se construye ya la web pública en Next.js.
3. Datos de la empresa: razón social, CIF, dirección o solo online, año, equipo y redes.
4. Precios publicables: 7 %, Fundador y VIP, tarifa de artistas.
5. Ámbito: España u otros países.
6. Correos: destino, remitente y asuntos. La clave de Resend se pone en Vercel.
7. Autores del blog.
8. Permitir rastreadores de IA (GPTBot, ClaudeBot, PerplexityBot, Google-Extended): recomendado.
