-- Perfil automático para cada cuenta nueva
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  base text;
  uname text;
begin
  base := regexp_replace(lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1), 'usuario')), '[^a-z0-9_-]', '', 'g');
  if length(base) < 3 then base := 'usuario'; end if;
  base := left(base, 24);
  uname := base;
  while exists (select 1 from public.profiles where username = uname) loop
    uname := base || '-' || substr(md5(random()::text), 1, 4);
  end loop;

  insert into public.profiles (id, username, display_name, role)
  values (
    new.id,
    uname,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''), uname),
    case when new.raw_user_meta_data->>'role' = 'artist' then 'artist'::public.user_role
         else 'client'::public.user_role end  -- nunca 'team' desde el registro
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Almacenamiento de imágenes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('originals', 'originals', false, 52428800, array['image/png','image/jpeg','image/webp','image/gif']),
  ('public-works', 'public-works', true, 10485760, array['image/png','image/jpeg','image/webp']);

-- originals: cada artista solo en su carpeta (<id de usuario>/archivo)
create policy "artista sube originales" on storage.objects for insert to authenticated
  with check (bucket_id = 'originals' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "artista y equipo ven originales" on storage.objects for select to authenticated
  using (bucket_id = 'originals' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_team())));
create policy "artista actualiza originales" on storage.objects for update to authenticated
  using (bucket_id = 'originals' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "artista o equipo borran originales" on storage.objects for delete to authenticated
  using (bucket_id = 'originals' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_team())));

-- public-works: lo escribe solo el servidor (copia con marca de agua); el equipo puede borrar
create policy "equipo borra imagenes publicas" on storage.objects for delete to authenticated
  using (bucket_id = 'public-works' and (select public.is_team()));

-- Plantillas de correo de partida (texto editable desde el panel)
insert into public.email_templates (name, category, subject, body, auto_event) values
  ('Bienvenida artista', 'cuenta', 'Bienvenida a KomaDeck, {{nombre}}',
   'Hola {{nombre}}:\n\nYa tienes tu cuenta de artista en KomaDeck. El siguiente paso es completar tu perfil y preparar tu web desde el Área de Artista.\n\nUn saludo,\nEl equipo de KomaDeck', 'artist_signup'),
  ('Artista verificado', 'cuenta', 'Tu perfil ya está verificado',
   'Hola {{nombre}}:\n\nHemos verificado tu perfil. A partir de ahora tu web publicada es visible para todo el mundo en {{enlace_web}}.\n\nUn saludo,\nEl equipo de KomaDeck', 'artist_verified'),
  ('Pago liberado', 'pagos', 'Pago liberado: {{encargo}}',
   'Hola {{nombre}}:\n\nEl cliente ha aprobado el hito «{{hito}}» del encargo «{{encargo}}». Se ha liberado el pago de {{importe}}.\n\nUn saludo,\nEl equipo de KomaDeck', 'milestone_released'),
  ('Mes gratis canjeado', 'puntos', 'Has canjeado un mes gratis',
   'Hola {{nombre}}:\n\nHas canjeado tus puntos por un mes gratis de suscripción. Tu saldo actual es de {{puntos}} puntos.\n\nUn saludo,\nEl equipo de KomaDeck', 'free_month');
