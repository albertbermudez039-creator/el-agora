-- Museo de El Ágora. Ejecutar completo en Supabase > SQL Editor.
create table if not exists public.museo_obras (
 id uuid primary key default gen_random_uuid(), titulo text not null, autoria text not null,
 modalidad text not null check (modalidad in ('original','interpretacion')),
 obra_referencia text, artista_referencia text, descripcion text, contenido text not null,
 imagen_path text, publicado boolean not null default true, created_at timestamptz not null default now(),
 constraint museo_referencia_interpretacion check (modalidad <> 'interpretacion' or (coalesce(trim(obra_referencia),'')<>'' and coalesce(trim(artista_referencia),'')<>''))
);
alter table public.museo_obras enable row level security;
grant select,insert on public.museo_obras to anon,authenticated;
grant update,delete on public.museo_obras to authenticated;
drop policy if exists "Museo lectura pública" on public.museo_obras;
create policy "Museo lectura pública" on public.museo_obras for select to anon,authenticated using (publicado=true);
drop policy if exists "Museo publicación pública" on public.museo_obras;
create policy "Museo publicación pública" on public.museo_obras for insert to anon,authenticated with check (publicado=true);
drop policy if exists "Museo administración" on public.museo_obras;
create policy "Museo administración" on public.museo_obras for all to authenticated using ((auth.jwt()->>'email')='andrearosadel000@gmail.com') with check ((auth.jwt()->>'email')='andrearosadel000@gmail.com');
drop policy if exists "Museo subir imágenes" on storage.objects;
create policy "Museo subir imágenes" on storage.objects for insert to anon,authenticated with check (bucket_id='obras' and name like 'public/museo/%');
drop policy if exists "Museo leer imágenes" on storage.objects;
create policy "Museo leer imágenes" on storage.objects for select to anon,authenticated using (bucket_id='obras' and name like 'public/museo/%');

-- Permitir que la cuenta administradora elimine las imágenes asociadas a obras del Museo.
drop policy if exists "Museo eliminar imágenes administración" on storage.objects;
create policy "Museo eliminar imágenes administración"
on storage.objects for delete to authenticated
using (
  bucket_id = 'obras'
  and name like 'public/museo/%'
  and (auth.jwt()->>'email') = 'andrearosadel000@gmail.com'
);
