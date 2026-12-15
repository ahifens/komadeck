-- El artista sube la versión con marca de agua de sus trabajos a public-works, en su carpeta, y puede borrarla.
create policy "artista sube imagenes publicas" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-works' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'artist' and not p.suspended));
create policy "artista borra sus imagenes publicas" on storage.objects for delete to authenticated
  using (bucket_id = 'public-works' and (storage.foldername(name))[1] = (select auth.uid())::text);
