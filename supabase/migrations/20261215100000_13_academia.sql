-- Academia KomaDeck: categorías nuevas, campos SEO, imagen principal, etiquetas, llamada a la acción y formatos de comunidad.
alter table public.blog_posts drop constraint if exists blog_posts_category_check;
update public.blog_posts set category = 'Recursos' where category = 'Guías';
alter table public.blog_posts add constraint blog_posts_category_check
  check (category in ('Clientes','Artistas','Novedades','Comunidad','Recursos'));

alter table public.blog_posts
  add column if not exists format text not null default 'articulo',
  add column if not exists tags text[] not null default '{}',
  add column if not exists cover_path text,
  add column if not exists cover_alt text,
  add column if not exists meta_title text,
  add column if not exists meta_description text,
  add column if not exists cta text not null default 'auto',
  add column if not exists author_name text not null default 'Equipo KomaDeck';

alter table public.blog_posts
  add constraint blog_posts_format_check check (format in ('articulo','guia','artista-destacado','entrevista','caso-de-exito','reto','proyecto-destacado','seleccion')),
  add constraint blog_posts_cta_check check (cta in ('auto','artistas','clientes','ninguna')),
  add constraint blog_posts_meta_title_check check (char_length(meta_title) <= 70),
  add constraint blog_posts_meta_description_check check (char_length(meta_description) <= 170),
  add constraint blog_posts_cover_alt_check check (char_length(cover_alt) <= 200),
  add constraint blog_posts_author_name_check check (char_length(author_name) between 2 and 60),
  add constraint blog_posts_tags_check check (cardinality(tags) <= 10);

create index if not exists blog_posts_published_idx on public.blog_posts (published, published_at desc);
create index if not exists blog_posts_tags_idx on public.blog_posts using gin (tags);

-- Imágenes principales de la Academia: públicas; solo el equipo sube y borra.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-covers', 'blog-covers', true, 5242880, array['image/jpeg','image/webp','image/png'])
on conflict (id) do nothing;
create policy "equipo sube portadas" on storage.objects for insert to authenticated
  with check (bucket_id = 'blog-covers' and (select private.is_team()));
create policy "equipo borra portadas" on storage.objects for delete to authenticated
  using (bucket_id = 'blog-covers' and (select private.is_team()));
