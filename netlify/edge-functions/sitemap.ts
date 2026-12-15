// Mapa del sitio con la portada y las páginas públicas de la Academia.

const SUPA = "https://hadxwluaoglqfhhcraka.supabase.co", KEY = "sb_publishable__DdQB9sv9auL8IcG1WbG6w_DwXDUc9_", SITE = "https://komadeck.art";
const CAT: Record<string, string> = { Clientes: "clientes", Artistas: "artistas", Novedades: "novedades", Comunidad: "comunidad", Recursos: "recursos" };
export default async () => {
  let L: { slug: string; category: string; updated_at: string }[] = [];
  try { const r = await fetch(`${SUPA}/rest/v1/blog_posts?select=slug,category,updated_at&published=eq.true&order=published_at.desc`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } }); if (r.ok) L = await r.json(); } catch { /* vacío */ }
  const cats = [...new Set(L.map((p) => CAT[p.category]).filter(Boolean))];
  const u = (loc: string, mod?: string) => `<url><loc>${SITE}${loc}</loc>${mod ? `<lastmod>${mod.slice(0, 10)}</lastmod>` : ""}</url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u("/")}${u("/academia", L[0]?.updated_at)}${cats.map((c) => u(`/academia/categoria/${c}`)).join("")}${L.map((p) => u(`/academia/${p.slug}`, p.updated_at)).join("")}</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
};
export const config = { path: "/sitemap.xml" };
