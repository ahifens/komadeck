// Datos de ejemplo de KomaDeck. Sustituir por la API real cuando exista.

export const NAV_LINKS = [
  { label: 'Explorar Artistas', href: '#explorar' },
  { label: 'Cómo Funciona', href: '#como-funciona' },
  { label: 'Comisiones Abiertas', href: '#comisiones' },
  { label: 'Comunidad', href: '#comunidad' },
]

export const SEARCH_CATEGORIES = ['Todo', 'Ilustración', 'Concept Art', '2D/3D', 'Cómic', 'VTuber', 'Manga']

export const FEED_FILTERS = ['Todos', 'Ilustración', 'Concept Art', 'Modelado 3D', 'VTuber', 'Manga', 'UI/UX']

// `art` selecciona la composición generativa de <ArtPreview />
export const ARTISTS = [
  {
    id: 1,
    name: 'Mika Hoshino',
    handle: '@mikadraws',
    category: 'Ilustración',
    priceFrom: 80,
    likes: 2431,
    comments: 182,
    slots: { used: 2, total: 5 },
    open: true,
    art: 0,
    avatar: ['#FF2E93', '#FF6B00'],
  },
  {
    id: 2,
    name: 'Estudio Nébula',
    handle: '@nebula.studio',
    category: 'Concept Art',
    priceFrom: 250,
    likes: 5120,
    comments: 341,
    slots: { used: 4, total: 5 },
    open: true,
    art: 1,
    avatar: ['#00E5FF', '#140E2E'],
    studio: true,
  },
  {
    id: 3,
    name: 'Rui Kanda',
    handle: '@ruik3d',
    category: 'Modelado 3D',
    priceFrom: 180,
    likes: 1876,
    comments: 97,
    slots: { used: 5, total: 5 },
    open: false,
    art: 2,
    avatar: ['#FF6B00', '#00E5FF'],
  },
  {
    id: 4,
    name: 'Lumi Vale',
    handle: '@lumi.vtuber',
    category: 'VTuber',
    priceFrom: 320,
    likes: 3904,
    comments: 268,
    slots: { used: 1, total: 3 },
    open: true,
    art: 3,
    avatar: ['#FF2E93', '#00E5FF'],
  },
  {
    id: 5,
    name: 'Kenta Mori',
    handle: '@kentaink',
    category: 'Manga',
    priceFrom: 60,
    likes: 6712,
    comments: 512,
    slots: { used: 2, total: 4 },
    open: true,
    art: 4,
    avatar: ['#140E2E', '#FF2E93'],
  },
  {
    id: 6,
    name: 'Pixel & Pulpo',
    handle: '@pixelpulpo',
    category: 'UI/UX',
    priceFrom: 400,
    likes: 1290,
    comments: 64,
    slots: { used: 3, total: 6 },
    open: true,
    art: 5,
    avatar: ['#00E5FF', '#FF6B00'],
    studio: true,
  },
  {
    id: 7,
    name: 'Sora Aki',
    handle: '@sora.aki',
    category: 'Ilustración',
    priceFrom: 95,
    likes: 2210,
    comments: 143,
    slots: { used: 0, total: 3 },
    open: true,
    art: 1,
    avatar: ['#FF6B00', '#FF2E93'],
  },
  {
    id: 8,
    name: 'Forja Visual',
    handle: '@forjavisual',
    category: 'Concept Art',
    priceFrom: 300,
    likes: 980,
    comments: 41,
    slots: { used: 3, total: 3 },
    open: false,
    art: 2,
    avatar: ['#140E2E', '#00E5FF'],
    studio: true,
  },
]

export const FLOW_STEPS = [
  {
    id: 1,
    title: 'Solicitud',
    subtitle: 'Briefing & Presupuesto',
    desc: 'El cliente envía referencias, uso y fecha. El artista responde con un presupuesto cerrado.',
    color: '#FF2E93',
  },
  {
    id: 2,
    title: 'Depósito Seguro',
    subtitle: 'Fondos en custodia',
    desc: 'El pago queda retenido por KomaDeck. El artista sabe que cobrará; el cliente, que recibirá.',
    color: '#FF6B00',
  },
  {
    id: 3,
    title: 'Chat Directo',
    subtitle: 'Historial de revisiones',
    desc: 'Cada boceto, comentario y cambio queda versionado en un único hilo con el cliente.',
    color: '#00E5FF',
  },
  {
    id: 4,
    title: 'Entrega Protegida',
    subtitle: 'Con marca de agua',
    desc: 'Las previsualizaciones llevan marca de agua dinámica con el nombre del cliente.',
    color: '#FF2E93',
  },
  {
    id: 5,
    title: 'Aprobación Final',
    subtitle: 'Archivos en alta',
    desc: 'Al aprobar, se libera el pago y el cliente descarga los archivos limpios en alta resolución.',
    color: '#FF6B00',
  },
]

// Mensajes del chat simulado. `step` indica en qué paso del flujo aparece.
export const CHAT_SCRIPT = [
  { step: 1, from: 'client', text: '¡Hola! Quiero una ilustración de mi personaje para la portada de mi novela 📚' },
  { step: 1, from: 'artist', text: '¡Me encanta! Por portada completa son $180 USD, 2 rondas de revisión.' },
  { step: 2, from: 'system', text: '💰 Depósito de $180 USD asegurado en custodia' },
  { step: 3, from: 'artist', text: 'Aquí va el primer boceto ✏️', attachment: 'boceto_v1.png' },
  { step: 3, from: 'client', text: '¡Genial! ¿Podemos cambiar la pose a algo más dinámico?' },
  { step: 3, from: 'system', text: '✅ Boceto Aprobado (v2)' },
  { step: 4, from: 'artist', text: 'Versión final lista. Preview con marca de agua 🔒', attachment: 'final_preview.png' },
  { step: 5, from: 'client', text: '¡Es perfecta! Apruebo la entrega 🎉' },
  { step: 5, from: 'system', text: '📦 Entrega Final liberada · archivos 4K sin marca' },
]

export const TIMELINE = [
  { step: 1, label: 'Briefing enviado', date: '12 Nov' },
  { step: 2, label: 'Depósito asegurado', date: '12 Nov' },
  { step: 3, label: 'Boceto Aprobado', date: '15 Nov' },
  { step: 3, label: 'Feedback de Cliente', date: '17 Nov' },
  { step: 4, label: 'Preview protegida', date: '21 Nov' },
  { step: 5, label: 'Entrega Final', date: '22 Nov' },
]

export const TESTIMONIALS = [
  {
    name: 'Valentina Ríos',
    role: 'Ilustradora freelance',
    quote:
      'Antes me robaban los previews en Twitter a diario. Con las marcas de agua dinámicas de KomaDeck dejé de perseguir reposts y empecé a cobrar a tiempo.',
    stat: '+42% ingresos',
    avatar: ['#FF2E93', '#FF6B00'],
  },
  {
    name: 'Estudio Nébula',
    role: 'Estudio de concept art · 8 artistas',
    quote:
      'Gestionamos 30 comisiones al mes desde un solo panel. El historial de revisiones nos ahorra discusiones con clientes.',
    stat: '30 proyectos/mes',
    avatar: ['#00E5FF', '#140E2E'],
    studio: true,
  },
  {
    name: 'Diego "Dex" Ortega',
    role: 'Artista de VTuber',
    quote:
      'El depósito seguro cambió todo. Ya no empiezo un rig sin saber que el pago está garantizado.',
    stat: '0 impagos',
    avatar: ['#FF6B00', '#00E5FF'],
  },
  {
    name: 'Aiko Tanabe',
    role: 'Mangaka independiente',
    quote:
      'Mi deck es mi portfolio, mi tienda y mi bandeja de entrada. Todo con mi estilo y sin pelear con PayPal.',
    stat: '5/5 slots llenos',
    avatar: ['#140E2E', '#FF2E93'],
  },
  {
    name: 'Pixel & Pulpo',
    role: 'Estudio UI/UX para gaming',
    quote: 'Nuestros clientes ven cada entrega protegida con su nombre. Transparencia total, cero filtraciones.',
    stat: '120 entregas',
    avatar: ['#00E5FF', '#FF6B00'],
    studio: true,
  },
  {
    name: 'Martina Sol',
    role: 'Cliente · autora indie',
    quote: 'Encontré a mi ilustradora en 10 minutos y seguí cada paso del proceso desde el chat. Súper tranquila.',
    stat: '3 portadas',
    avatar: ['#FF2E93', '#00E5FF'],
  },
]

export const STATS = [
  { value: '48K+', label: 'Artistas y estudios' },
  { value: '1.2M', label: 'Obras protegidas' },
  { value: '$9.4M', label: 'Pagados de forma segura' },
  { value: '4.9★', label: 'Valoración media' },
]
