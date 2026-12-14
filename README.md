# KomaDeck

App para encargar ilustración, animación, cómic y artesanía a artistas verificados, con pago por hitos, obra protegida con marca de agua y herramientas para vender en ferias y mercados.

Este repositorio reúne el prototipo navegable, el esquema de base de datos de Supabase y el código de cobros con Stripe. La versión de producción en Next.js todavía no está construida (ver `docs/guia-supabase-vercel.md`).

## Qué hay en cada carpeta

| Carpeta | Qué es | Estado |
| --- | --- | --- |
| `web/` | Web pública que se publica en Netlify. Son reales, con Supabase: las **cuentas** (registro, confirmación por email, entrada, recuperación de contraseña y perfil), el **formulario de contacto** (`contact_messages`) y la **newsletter** (`newsletter_subscribers`). El resto son datos de ejemplo. | Demostración con cuentas reales, `noindex` |
| `prototipo/` | Prototipo completo: web pública, Área de Artista y gestión interna. | Prototipo |
| `gestion-interna/` | Solo la gestión interna (artistas y planes, comisiones, pagos, ferias, webs, puntos, correos, blog, soporte). | Prototipo |
| `supabase/migrations/` | Tablas, reglas de acceso (RLS), cuentas, almacenamiento de imágenes y tablas de pagos. | Aplicadas en el proyecto `komadeck-pruebas` |
| `pagos/` | Rutas de Next.js para el cobro por hitos con Stripe Connect y la lógica del reparto 93/7. | Probado sin Stripe (tipos y 13 pruebas) |
| `docs/` | Guía de Supabase y Vercel, auditoría SEO/GEO y auditoría legal. | Documentación |

## Prototipo

Son archivos HTML únicos, sin compilación: se abren directamente en el navegador.

- **Datos:** todos son de ejemplo y se pierden al recargar. Ningún formulario envía datos.
- **Gestión interna:** el código de acceso de demostración está en el propio archivo. **No es seguridad real**: en producción el acceso se comprobará en el servidor con el rol `team` de Supabase.
- **Sugerencia de respuestas en Soporte y descarga del QR:** solo funcionan dentro de Claude. Fuera de Claude, el QR se descarga con el navegador.

## Despliegue de la web de demostración

Dominio: **komadeck.art** (proyecto de Netlify `komadeck`, también en https://komadeck.netlify.app). Se publica en Netlify: `netlify.toml` sirve la carpeta `web/` como sitio estático, sin compilación, y marca la web como `noindex` mientras sea una demo. Para publicar otra versión basta con subir los cambios a `main`.

## Supabase

Las migraciones están en `supabase/migrations/`, en orden. Ya están aplicadas en el proyecto de pruebas.

- **Proyecto nuevo:** se aplican con la CLI de Supabase (`supabase db push`) o pegándolas en el SQL Editor en ese orden.
- **Pendiente:** separar las reglas de `milestones`. Es una mejora de rendimiento, no de seguridad.

## Pagos

Ver `pagos/README.md`. Reglas que aplica:

- El vendedor recibe el 93 % exacto del total; la plataforma retiene el 7 % y paga de ahí la pasarela.
- Pedido mínimo de 12,00 €.
- Alerta si el margen baja del 1,5 % del total.
- IVA incluido en el 7 %.

PayPal está pendiente.

## Pendiente antes de lanzar

- Web de producción en Next.js con URLs reales, metadatos y datos estructurados (ver `docs/auditoria-seo-geo.md`).
- Páginas legales y adaptación de formularios (ver `docs/auditoria-legal.md`).
- Envío real de correos con Resend desde un dominio propio verificado.
