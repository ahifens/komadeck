# KomaDeck: guía para conectar Supabase y Vercel

Dec 10, 2026 · @Alex

## Qué vamos a montar

KomaDeck pasa de prototipo a app real con tres servicios: **Supabase** guarda los datos, las cuentas y las imágenes; **Vercel** publica la web; **Resend** envía los correos. Con los planes gratuitos se puede montar y probar todo, pero para lanzar con usuarios reales conviene pasar a los planes de pago de Supabase y Vercel (ver «Antes de empezar»).

Al terminar esta guía tendrás:

- **Cuentas reales** de artistas y clientes, con email, confirmación y recuperación de contraseña.
- **Webs de artistas públicas**, visibles para cualquiera, con sus trabajos y marca de agua.
- **Panel de gestión** con los datos reales de la base de datos, al que solo entra el equipo.
- **Correos** desde tu dominio: los de la cuenta (confirmar, recuperar contraseña) y los de la app (pago liberado, mes gratis, facturas).

La web actual es un único archivo HTML con datos de ejemplo. El paso a la versión real implica rehacerla como proyecto Next.js, el formato que Supabase y Vercel recomiendan juntos. Ese trabajo de programación lo puede hacer Claude Code a partir del prototipo; esta guía cubre las cuentas, la configuración y el orden de los pasos.

## Antes de empezar

Necesitas cuatro cuentas gratuitas y un dominio. Los precios y límites son los publicados a fecha de esta guía; revísalos antes de lanzar.

| Servicio | Para qué | Plan gratuito | Cuándo pagar |
| --- | --- | --- | --- |
| [GitHub](https://github.com/signup) | Guardar el código y conectarlo con Vercel | Suficiente | No hace falta |
| [Supabase](https://supabase.com/dashboard) | Base de datos, cuentas, imágenes | 2 proyectos, 500 MB de base de datos, 1 GB de archivos, 50.000 usuarios activos al mes. Se pausa tras 1 semana sin actividad | Pro, desde 25 $/mes, al lanzar: no se pausa ([precios](https://supabase.com/pricing)) |
| [Vercel](https://vercel.com/signup) | Publicar la web | Hobby, solo para uso personal y no comercial | Pro, 20 $/mes, en cuanto KomaDeck cobre o se lance como negocio ([precios](https://vercel.com/pricing)) |
| [Resend](https://resend.com/signup) | Enviar correos | 3.000 correos al mes, máximo 100 al día | Pro, desde 20 $/mes, si superas 100 correos al día ([precios](https://resend.com/pricing)) |
| Dominio, por ejemplo `komadeck.com` | Dirección de la web y remitente de los correos | — | Lo compras en cualquier registrador o en Vercel |

Ten a mano también:

- El prototipo actual (`index.html`), que sirve de referencia de diseño.
- El sistema de diseño y el libro de marca de KomaDeck, con el logotipo.
- Un gestor de contraseñas: vas a generar varias claves secretas y no deben acabar en el código ni en chats.

## Paso 1. Crear el proyecto en Supabase

El resultado de este paso son tres datos: la URL del proyecto, la clave pública y la clave secreta.

1. Entra en el [panel de Supabase](https://supabase.com/dashboard) y pulsa **New project** ([enlace directo](https://supabase.com/dashboard/new/_)).
2. Rellena:
   - **Name:** `komadeck`.
   - **Database password:** genera una fuerte y guárdala en tu gestor de contraseñas.
   - **Region:** una de Europa (por ejemplo, Frankfurt o París), cerca de tus usuarios y por protección de datos.
3. Espera un par de minutos a que el proyecto arranque.
4. Ve a **Project Settings → API Keys** y copia en tu gestor:
   - **Project URL** (`https://xxxx.supabase.co`).
   - **Publishable key** (antes llamada *anon key*): va en la web, es pública.
   - **Secret key** (antes *service\_role key*): da acceso total. Solo se usa en el servidor; nunca en la web ni en GitHub.

Más información: [tipos de claves de Supabase](https://supabase.com/docs/guides/getting-started/api-keys) y [guía rápida de Supabase con Next.js](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs).

Alternativa: instalar Supabase desde el [Marketplace de Vercel](https://vercel.com/marketplace/supabase). Crea el proyecto y copia las claves en Vercel automáticamente, pero la factura de Supabase pasa a llegarte a través de Vercel ([cómo funciona](https://supabase.com/docs/guides/platform/vercel-marketplace)).

## Paso 2. Crear las tablas y el almacenamiento de imágenes

KomaDeck necesita ocho tablas y dos espacios para imágenes. Se crean en el [SQL Editor](https://supabase.com/dashboard/project/_/sql) del proyecto pegando el script y pulsando **Run**.

| Tabla | Qué guarda | Sale en |
| --- | --- | --- |
| `profiles` | Un perfil por cuenta: nombre, usuario, rol (artista, cliente, equipo), verificación, fundador | Todo |
| `sites` | La web de cada artista: nombre, frase, tema, diseño, publicada o no | Mi Web, webs públicas |
| `works` | Los trabajos: título, descripción, imagen, publicado o no | Mi Web, deck, webs públicas |
| `commissions` | Cada encargo entre cliente y artista | Encargos, gestión |
| `milestones` | Los hitos de cada encargo: importe y estado | Encargos, pagos |
| `points_ledger` | Cada movimiento de puntos: mes pagado, canje, mes gratis | Mis Puntos, gestión |
| `email_templates` | Las plantillas de correo | Gestión → Correos |
| `email_log` | Cada correo enviado, manual o automático | Gestión → Historial |

Punto de partida del script (las políticas de seguridad van en el paso 3):

```sql
create type user_role as enum ('artist','client','team');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  display_name text not null,
  role user_role not null default 'client',
  verified boolean not null default false,
  founder boolean not null default false,
  created_at timestamptz default now()
);

create table sites (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references profiles on delete cascade,
  slug text unique not null,
  name text not null, tagline text,
  theme text not null default 'noche', layout text not null default 'portada',
  published boolean not null default false,
  updated_at timestamptz default now()
);

create table works (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references profiles on delete cascade,
  title text not null, description text,
  image_path text not null,
  published boolean not null default true,
  created_at timestamptz default now()
);

create table points_ledger (
  id bigint generated always as identity primary key,
  artist uuid not null references profiles on delete cascade,
  kind text not null check (kind in ('month_paid','redeem','free_month')),
  points int not null,
  created_at timestamptz default now()
);

-- commissions, milestones, email_templates y email_log siguen el mismo patrón
```

Para las imágenes, en [Storage](https://supabase.com/dashboard/project/_/storage/buckets) crea dos *buckets* ([guía de Storage](https://supabase.com/docs/guides/storage)):

- `originals`, **privado**: el archivo que sube el artista. Solo lo ve él y, al aprobar el último hito, su cliente.
- `public-works`, **público**: la copia con marca de agua, que es la única que se enseña en webs y decks.

En el prototipo la marca de agua es una capa encima de la imagen y se puede quitar. En la versión real hay que generarla en el servidor al subir el archivo, para que nunca se publique el original.

## Paso 3. Seguridad: quién puede leer y escribir cada cosa

Con RLS (*Row Level Security*) activado, la base de datos solo deja hacer lo que cada política permite, aunque alguien tenga la clave pública. Actívalo en **todas** las tablas; una tabla sin RLS queda abierta a cualquiera ([guía de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)).

| Tabla | Cualquiera (sin cuenta) | El dueño | El equipo |
| --- | --- | --- | --- |
| `profiles` | Ve artistas verificados | Edita su perfil, salvo rol, verificación y fundador | Todo |
| `sites` | Ve las webs publicadas | Crea y edita la suya | Ve, edita, despublica y borra cualquiera |
| `works` | Ve los trabajos publicados de webs publicadas | Sube, edita y borra los suyos | Todo |
| `commissions` y `milestones` | Nada | Cliente y artista ven los suyos | Todo |
| `points_ledger` | Nada | Ve los suyos | Todo, incluido el canje |
| `email_templates` y `email_log` | Nada | Nada | Todo |

Ejemplo de política para las webs:

```sql
alter table sites enable row level security;

-- función que dice si quien llama es del equipo
create function is_team() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'team')
$$;

create policy "webs publicadas visibles" on sites
  for select using (published or owner = auth.uid() or is_team());
create policy "el artista crea su web" on sites
  for insert with check (owner = auth.uid());
create policy "el artista o el equipo editan" on sites
  for update using (owner = auth.uid() or is_team());
create policy "solo el equipo borra" on sites
  for delete using (is_team());
```

Para entrar al panel de gestión, marca tu cuenta como equipo una sola vez desde el SQL Editor, con tu email:

```sql
update profiles set role = 'team'
where id = (select id from auth.users where email = 'tu@email.com');
```

Tres reglas que no hay que saltarse:

- **Rol, verificación, fundador, pagos y puntos** solo se cambian desde el servidor o por el equipo, nunca desde el navegador del usuario.
- La **clave secreta** solo vive en las variables de entorno del servidor (paso 5).
- Antes de lanzar, revisa el [Security Advisor](https://supabase.com/dashboard/project/_/advisors/security) del proyecto: avisa de tablas sin RLS.

## Paso 4. Cuentas de usuario

Supabase Auth gestiona el registro, el inicio de sesión, la confirmación por email y la recuperación de contraseña; no hay que programarlo desde cero.

1. En **Authentication → Sign In / Providers**, deja activado **Email** y **Confirm email** ([guía de email y contraseña](https://supabase.com/docs/guides/auth/passwords)).
2. En **Authentication → URL Configuration** ([enlace directo](https://supabase.com/dashboard/project/_/auth/url-configuration)):
   - **Site URL:** de momento la de Vercel (paso 5); al final, tu dominio, por ejemplo `https://komadeck.com`.
   - **Redirect URLs:** `http://localhost:3000/**` para pruebas, `https://*-tu-equipo.vercel.app/**` para las versiones de prueba de Vercel y `https://komadeck.com/**` para la definitiva ([qué son y cómo funcionan](https://supabase.com/docs/guides/auth/redirect-urls)).
3. Crea un perfil automáticamente con cada cuenta nueva, con un *trigger* en el SQL Editor ([guía](https://supabase.com/docs/guides/auth/managing-user-data)):

```sql
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name, role)
  values (
    new.id,
    new.raw_user_meta_data->>'username',
    coalesce(new.raw_user_meta_data->>'display_name', new.email),
    case when new.raw_user_meta_data->>'role' = 'artist' then 'artist'::user_role
         else 'client'::user_role end  -- nunca 'team' desde el registro
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

4. En la web, el registro pregunta «Soy artista» o «Busco artista» y lo envía como `role`. Un artista nuevo entra sin verificar: el equipo lo verifica desde el panel.

Hasta que configures tu propio servidor de correo (paso 8), Supabase envía los correos de la cuenta con un límite muy bajo por hora, pensado solo para pruebas ([detalles](https://supabase.com/docs/guides/auth/auth-smtp)).

## Paso 5. Subir el proyecto a GitHub y publicarlo en Vercel

A partir de aquí, cada cambio que se sube a GitHub se publica solo en Vercel en un par de minutos.

1. **Crear el proyecto Next.js.** El punto de partida es la plantilla oficial de Supabase, que ya trae el inicio de sesión con cookies ([plantilla](https://vercel.com/templates/next.js/supabase)):

```bash
npx create-next-app@latest komadeck -e with-supabase
```

2. **Rehacer las pantallas del prototipo** (portada, directorio, perfiles, Área de Artista, gestión) sobre esa plantilla, leyendo y guardando en Supabase. Es el trabajo de programación grande; Claude Code puede hacerlo pantalla a pantalla usando el `index.html` como referencia.
3. **Subirlo a GitHub** en un repositorio privado, por ejemplo `komadeck-web` ([crear repositorio](https://github.com/new)).
4. **Importarlo en Vercel:** [vercel.com/new](https://vercel.com/new) → elige el repositorio → Vercel detecta Next.js solo ([guía de despliegue desde Git](https://vercel.com/docs/deployments/git)).
5. **Añadir las variables de entorno** antes de pulsar **Deploy** (o después, en **Settings → Environment Variables**, y vuelve a desplegar) ([guía](https://vercel.com/docs/environment-variables)):

| Variable | Valor | Pública |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL del paso 1 | Sí |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key del paso 1 | Sí |
| `SUPABASE_SECRET_KEY` | Secret key del paso 1 | No: márcala como **Sensitive** |
| `RESEND_API_KEY` | Clave de Resend (paso 8) | No: **Sensitive** |

6. Pulsa **Deploy**. Vercel te da una dirección `komadeck-web.vercel.app`: ponla como **Site URL** en Supabase (paso 4).

Las variables que empiezan por `NEXT_PUBLIC_` llegan al navegador; las demás se quedan en el servidor. Por eso la clave secreta nunca lleva ese prefijo.

Si usas el Marketplace de Vercel para Supabase (alternativa del paso 1), las tres primeras variables aparecen solas.

## Paso 6. Webs de artistas visibles para todos

Cada artista tiene su web en una dirección propia que cualquiera puede abrir sin cuenta.

1. **Dirección:** empieza con rutas del tipo `komadeck.com/a/[usuario]` (por ejemplo `komadeck.com/a/lunaink`). En Next.js es una sola página, `app/a/[slug]/page.tsx`, que busca en `sites` la web con ese `slug` y sus trabajos publicados.
2. **Quién la ve:** gracias a las políticas del paso 3, la consulta solo devuelve la web si está publicada. Si el artista la despublica o el equipo la retira, la dirección muestra «Esta web no está disponible».
3. **Editor:** la pestaña **Mi Web** del Área de Artista guarda en `sites` (nombre, frase, tema, diseño) y sube imágenes a Storage, creando una fila en `works` por trabajo. El botón **Publicar** pone `published = true`.
4. **Velocidad:** las webs se pueden servir ya generadas y refrescarlas solo cuando el artista guarda cambios ([revalidación en Next.js](https://nextjs.org/docs/app/building-your-application/data-fetching/incremental-static-regeneration)), así cargan rápido aunque tengan muchas visitas.
5. **Más adelante, subdominios** del tipo `lunaink.komadeck.com`: se añade un dominio comodín `*.komadeck.com` en Vercel ([guía](https://vercel.com/docs/multi-tenant/domain-management)) y una regla que dirige cada subdominio a su web. También es posible que un artista use su propio dominio. No hace falta para lanzar.

Para comprobarlo: abre la web de un artista en una ventana de incógnito, sin iniciar sesión. Si se ve, es pública; si después la despublicas y recargas, debe desaparecer.

## Paso 7. Panel de gestión con datos reales

El panel del prototipo usa datos de ejemplo y un código escrito en la propia página, que cualquiera podría leer. En la versión real se sustituye por una comprobación en el servidor.

1. **Acceso:** el panel vive en `komadeck.com/equipo`. Antes de mostrar nada, el servidor comprueba la sesión y que el perfil tenga `role = 'team'`; si no, redirige a la portada. Se hace en un `layout.tsx` común a todas las páginas del panel, no en cada pantalla.
2. **Datos:** cada pestaña lee de su tabla, y las políticas del paso 3 dejan al equipo ver todo:

| Pestaña del prototipo | Lee de | Acciones reales |
| --- | --- | --- |
| Resumen | Recuentos de todas las tablas | — |
| Artistas | `profiles` con rol artista | Verificar, marcar fundador, suspender |
| Comisiones | `commissions`, `milestones` | Ver estado, mediar en disputas |
| Pagos | `milestones` | Ver depósitos y liberaciones (los cobros reales necesitan Stripe, ver «Qué queda fuera») |
| Webs | `sites`, `works` | Ver, editar, despublicar, borrar |
| Puntos | `points_ledger` | Ver saldo, anotar mes gratis |
| Correos | `email_templates`, `email_log` | Enviar, programar, editar plantillas (paso 8) |

3. **Acciones delicadas** (verificar, borrar una web, ajustar puntos): se hacen con *Server Actions* de Next.js que vuelven a comprobar el rol antes de escribir ([guía](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)). Así no basta con abrir la consola del navegador para saltárselas.
4. **Registro:** guarda quién hizo cada acción y cuándo (una tabla `audit_log`), útil si hay una reclamación.
5. **Saldo de puntos:** se calcula sumando `points_ledger`, en lugar de guardar un número que se pueda desincronizar. Los valores (puntos por mes y puntos por mes gratis) siguen en estudio: guárdalos en una tabla de ajustes para cambiarlos sin tocar código.

Para probarlo: entra con tu cuenta de equipo y con una de artista. La de artista debe volver a la portada al abrir `/equipo`.

## Paso 8. Envío de correos con Resend

Hay dos tipos de correo y los dos salen por Resend desde tu dominio:

- **De la cuenta** (confirmar email, recuperar contraseña): los envía Supabase, usando Resend como servidor de correo.
- **De la app** (bienvenida, pago liberado, mes gratis, facturas y los que mandas desde el panel): los envía tu web llamando a Resend.

### 8.1 Preparar Resend

1. Crea la cuenta en [Resend](https://resend.com/signup).
2. En [Domains](https://resend.com/domains) añade un subdominio para correos, por ejemplo `mail.komadeck.com`. Resend recomienda usar un subdominio para no afectar a la reputación del dominio principal.
3. Copia los registros DNS que te da (SPF, DKIM y, opcional, DMARC) en el panel de tu dominio y espera a que aparezca **Verified** ([guía de dominios](https://resend.com/docs/dashboard/domains/introduction)).
4. En [API Keys](https://resend.com/api-keys) crea una clave con permiso **Sending access** y guárdala como `RESEND_API_KEY` en Vercel (paso 5).

### 8.2 Correos de la cuenta (Supabase → Resend)

La forma rápida es la [integración oficial](https://supabase.com/partners/integrations/resend): desde Resend conectas tu proyecto de Supabase y rellena la configuración sola ([guía de Resend](https://resend.com/docs/knowledge-base/getting-started-with-resend-and-supabase)).

A mano: en Supabase, **Authentication → Emails → SMTP Settings**, activa **Enable custom SMTP** y pon ([guía SMTP de Resend](https://resend.com/docs/send-with-supabase-smtp)):

| Campo | Valor |
| --- | --- |
| Sender email | `hola@mail.komadeck.com` |
| Sender name | `KomaDeck` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | tu clave de Resend |

Después, en **Authentication → Emails → Templates**, traduce y adapta al estilo de KomaDeck los textos de confirmación y recuperación. Revisa también en **Rate Limits** cuántos correos por hora permite Supabase y súbelo si hace falta ([guía SMTP de Supabase](https://supabase.com/docs/guides/auth/auth-smtp)).

### 8.3 Correos de la app

1. Las plantillas del panel se guardan en `email_templates` con variables como `{{nombre}}` o `{{importe}}`, igual que en el prototipo.
2. **Envío manual** desde el panel: una Server Action rellena la plantilla, la envía con el paquete [`resend`](https://resend.com/docs/send-with-nextjs) y anota el resultado en `email_log`.
3. **Envíos automáticos:**
   - Por evento (alta de artista, hito liberado, mes gratis canjeado): se lanzan en la misma acción que provoca el cambio.
   - Por calendario (recordatorio de renovación, resumen mensual): una tarea programada de Vercel llama cada día a una ruta de la web que busca a quién toca escribir ([Cron Jobs de Vercel](https://vercel.com/docs/cron-jobs)).
4. **Facturas:** genera el PDF en el servidor y adjúntalo al correo. Los datos fiscales (razón social, \[CIF\], numeración, IVA) deben revisarse con tu gestoría antes de enviar facturas reales.

Con el plan gratuito de Resend puedes enviar hasta 100 correos al día. Cada correo enviado a mano o automático cuenta, así que vigila el uso cuando crezca el número de artistas.

## Paso 9. Dominio propio y paso a producción

1. **Conectar el dominio** en Vercel: proyecto → **Settings → Domains** → añade `komadeck.com` y `www.komadeck.com` y copia los registros DNS que te indique ([guía de dominios](https://vercel.com/docs/domains/working-with-domains/add-a-domain)). Si compras el dominio en Vercel, se configura solo.
2. **Actualizar Supabase:** en **Authentication → URL Configuration**, cambia **Site URL** a `https://komadeck.com`. Si no, los enlaces de confirmación seguirán llevando a la dirección `vercel.app` ([guía](https://supabase.com/docs/guides/auth/redirect-urls)).
3. **Separar pruebas y real:** lo más sencillo es tener dos proyectos de Supabase, `komadeck-pruebas` y `komadeck`, y en Vercel usar las claves del primero en **Preview** y las del segundo en **Production**. Así nunca pruebas con datos de artistas reales.
4. **Pasar a planes de pago** antes de abrir al público: Supabase Pro (para que no se pause y tener copias de seguridad diarias) y Vercel Pro (uso comercial).
5. **Textos legales:** aviso legal, política de privacidad, cookies y condiciones de uso, con tus datos \[RAZÓN SOCIAL\] y \[CIF\]. Al guardar datos de personas de la UE, conviene revisar el RGPD con un profesional.
6. **Probar el recorrido completo** con cuentas de prueba: registro de artista, confirmación por email, crear y publicar la web, verla sin sesión, verificar desde el panel y recibir el correo automático.

## Lista final y qué queda fuera

### Lista de comprobación

- [ ] Proyecto de Supabase creado en Europa y claves guardadas en el gestor de contraseñas.
- [ ] Tablas creadas y RLS activado en todas; el Security Advisor no da avisos.
- [ ] Tu cuenta marcada como equipo.
- [ ] Buckets `originals` (privado) y `public-works` (público) creados.
- [ ] Registro con confirmación por email funcionando.
- [ ] Proyecto en GitHub conectado a Vercel, con las cuatro variables de entorno.
- [ ] Web de un artista visible en incógnito y oculta al despublicarla.
- [ ] Panel de gestión inaccesible para una cuenta de artista.
- [ ] Dominio de correo verificado en Resend y SMTP configurado en Supabase.
- [ ] Un correo manual y uno automático enviados y anotados en el historial.
- [ ] Dominio propio conectado y Site URL actualizada.
- [ ] Planes de pago activos y textos legales publicados.

### Qué queda fuera de esta guía

- **Cobros reales y depósito por hitos:** necesitan una pasarela de pago, normalmente [Stripe Connect](https://stripe.com/connect), para retener el dinero y liberarlo al artista. Es un proyecto aparte, con sus propios requisitos legales.
- **Suscripciones de artistas** (los meses que suman puntos): también con Stripe, que avisa a la web de cada pago para anotar los puntos.
- **Facturación con validez fiscal:** numeración, IVA y, según el caso, normativas como Verifactu; revísalo con tu gestoría.
- **Chat en tiempo real y traducción**, **app móvil** y **ferias**: se apoyan en esta misma base de datos y se añaden después.

### Siguiente paso

Con Supabase y Vercel conectados a Claude, se pueden hacer desde aquí la creación de tablas y políticas (pasos 2 a 4) y el primer despliegue; el registro de cuentas, el dominio y los pagos siguen necesitando que los hagas tú.
