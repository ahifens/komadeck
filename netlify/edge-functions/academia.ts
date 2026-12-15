// Academia KomaDeck: entrega a buscadores y redes el título, la descripción,
// la imagen y el texto de cada página de /academia ya dentro del HTML.
type Context = { next: () => Promise<Response> };

const SUPA = "https://hadxwluaoglqfhhcraka.supabase.co";
const KEY = "sb_publishable__DdQB9sv9auL8IcG1WbG6w_DwXDUc9_";
const SITE = "https://komadeck.art";
const CATS: Record<string, { n: string; t: string; d: string }> = {
  clientes: { n: "Clientes", t: "Guías para encargar arte", d: "Para personas y empresas que buscan artista: cómo elegirlo, preparar el encargo y trabajar bien juntos." },
  artistas: { n: "Artistas", t: "Guías para artistas", d: "Para creadores: conseguir clientes, mostrar tu trabajo y gestionar tus encargos." },
  novedades: { n: "Novedades", t: "Novedades de KomaDeck", d: "Cambios y novedades de la app." },
  comunidad: { n: "Comunidad", t: "Comunidad KomaDeck", d: "Artistas destacados, entrevistas, retos y proyectos de la comunidad." },
  recursos: { n: "Recursos", t: "Recursos para aprender", d: "Guías, tutoriales y material para aprender." },
};
const HOME = { t: "Academia KomaDeck · Guías para artistas y para encargar arte", d: "Guías para artistas y para quien busca uno, recursos, novedades y comunidad de KomaDeck." };

const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
type Post = { slug: string; title: string; category: string; excerpt: string | null; body: string; published_at: string; updated_at: string; cover_path: string | null; cover_alt: string | null; meta_title: string | null; meta_description: string | null; author_name: string; tags: string[] };

async function rest(q: string): Promise<Post[]> {
  const r = await fetch(`${SUPA}/rest/v1/blog_posts?${q}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  return r.ok ? await r.json() : [];
}
const cover = (p: Post) => (p.cover_path ? `${SUPA}/storage/v1/object/public/blog-covers/${p.cover_path}` : null);
const textBody = (b: string) => b.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean)
  .map((x) => /^##+ /.test(x) ? `<h2>${esc(x.replace(/^#+ /, ""))}</h2>` : `<p>${esc(x.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"))}</p>`).join("");

export default async (req: Request, ctx: Context) => {
  const res = await ctx.next();
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const path = new URL(req.url).pathname.replace(/\/+$/, "") || "/academia";
  let title = HOME.t, desc = HOME.d, img: string | null = null, type = "website", ld: unknown = null, body = "", status = 200;
  const SEL = "select=slug,title,category,excerpt,body,published_at,updated_at,cover_path,cover_alt,meta_title,meta_description,author_name,tags&published=eq.true";
  try {
    let m: RegExpMatchArray | null;
    if ((m = path.match(/^\/academia\/categoria\/([a-z0-9-]+)$/)) && CATS[m[1]]) {
      const c = CATS[m[1]], L = await rest(`${SEL}&category=eq.${encodeURIComponent(c.n)}&order=published_at.desc`);
      title = `${c.t} · Academia KomaDeck`; desc = c.d;
      body = `<h1>${esc(c.t)}</h1><p>${esc(c.d)}</p><ul>${L.map((p) => `<li><a href="/academia/${p.slug}">${esc(p.title)}</a></li>`).join("")}</ul>`;
    } else if ((m = path.match(/^\/academia\/etiqueta\/([a-z0-9-]+)$/))) {
      title = `#${m[1]} · Academia KomaDeck`; desc = `Entradas de la Academia KomaDeck sobre ${m[1]}.`;
    } else if ((m = path.match(/^\/academia\/([a-z0-9-]+)$/))) {
      const [p] = await rest(`${SEL}&slug=eq.${m[1]}&limit=1`);
      if (p) {
        title = `${p.meta_title || p.title} · Academia KomaDeck`; desc = p.meta_description || p.excerpt || desc; img = cover(p); type = "article";
        ld = { "@context": "https://schema.org", "@type": "Article", headline: p.title, description: desc, datePublished: p.published_at, dateModified: p.updated_at,
          author: { "@type": "Organization", name: p.author_name }, publisher: { "@type": "Organization", name: "KomaDeck", logo: { "@type": "ImageObject", url: `${SITE}/img/logo-email.png` } },
          mainEntityOfPage: `${SITE}${path}`, articleSection: p.category, keywords: (p.tags || []).join(", "), ...(img ? { image: img } : {}) };
        body = `<article><h1>${esc(p.title)}</h1>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""}${textBody(p.body)}</article>`;
      } else status = 404;
    } else {
      const L = await rest(`${SEL}&order=published_at.desc&limit=50`);
      body = `<h1>Academia KomaDeck</h1><p>${esc(HOME.d)}</p><ul>${L.map((p) => `<li><a href="/academia/${p.slug}">${esc(p.title)}</a></li>`).join("")}</ul>`;
    }
  } catch { /* si falla la consulta se sirve la página normal */ }
  const url = `${SITE}${path}`;
  const head = `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">` +
    `<meta property="og:type" content="${type}"><meta property="og:site_name" content="KomaDeck"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="es_ES">` +
    (img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` : `<meta name="twitter:card" content="summary">`) +
    (ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : "");
  let html = await res.text();
  html = html.replace(/<title>[^<]*<\/title>/, head);
  if (body) html = html.replace(/<div id="app">[\s\S]*?<\/div>/, `<div id="app"><section class="band"><div class="wrap">${body}</div></section></div>`);
  const h = new Headers(res.headers); h.delete("content-length");
  return new Response(html, { status, headers: h });
};
export const config = { path: ["/academia", "/academia/*"] };
