-- EL ÁGORA: publicación automática de obras de la comunidad
-- Ejecuta este contenido en Supabase > SQL Editor > New query > Run.

create extension if not exists pgcrypto;

create table if not exists public.obras (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  autoria text not null,
  tipo text not null,
  texto text,
  archivo_path text,
  descripcion text,
  user_id uuid not null references auth.users(id) on delete cascade,
  publicado boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.obras add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.obras alter column user_id drop not null;
alter table public.obras add column if not exists publicado boolean not null default true;
alter table public.obras add column if not exists created_at timestamptz not null default now();
alter table public.obras add column if not exists archivo_path text;
alter table public.obras add column if not exists texto text;
alter table public.obras add column if not exists descripcion text;

-- Mantener sincronizados los tipos permitidos con el selector de subir.html.
-- Esto corrige el error: violates check constraint "obras_tipo_check".
alter table public.obras drop constraint if exists obras_tipo_check;
alter table public.obras
  add constraint obras_tipo_check
  check (tipo in (
    'poema',
    'relato',
    'novela',
    'ensayo',
    'tesis',
    'teatro',
    'pintura',
    'fotografia',
    'escultura',
    'arte digital',
    'música',
    'literatura',
    'articulo',
    'otro'
  ));


create index if not exists obras_publicadas_fecha_idx on public.obras (publicado, created_at desc);
alter table public.obras enable row level security;

drop policy if exists "Lectura pública de obras publicadas" on public.obras;
drop policy if exists "Ver obras publicadas sin cuenta" on public.obras;
create policy "Ver obras publicadas sin cuenta" on public.obras
for select to anon, authenticated
using (publicado = true or auth.uid() = user_id);

grant select on public.obras to anon, authenticated;

drop policy if exists "Publicar obra propia" on public.obras;
create policy "Publicar obra propia" on public.obras
for insert to authenticated with check (auth.uid() = user_id and publicado = true);

drop policy if exists "Editar obra propia" on public.obras;
create policy "Editar obra propia" on public.obras
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Borrar obra propia" on public.obras;
create policy "Borrar obra propia" on public.obras
for delete to authenticated using (auth.uid() = user_id);

grant select on public.obras to anon, authenticated;
grant insert, update, delete on public.obras to authenticated;
grant insert on public.obras to anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('obras', 'obras', true, 10485760, array[
'application/pdf','text/plain','text/markdown','application/msword',
'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
'application/rtf','text/rtf','image/jpeg','image/png','image/webp'
])
on conflict (id) do update set public = true, file_size_limit = 10485760,
allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Archivos de obras visibles públicamente" on storage.objects;
create policy "Archivos de obras visibles públicamente" on storage.objects
for select using (bucket_id = 'obras');

drop policy if exists "Subir archivos en carpeta propia" on storage.objects;
create policy "Subir archivos en carpeta propia" on storage.objects
for insert to authenticated with check (
  bucket_id = 'obras' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Borrar archivos propios" on storage.objects;
create policy "Borrar archivos propios" on storage.objects
for delete to authenticated using (
  bucket_id = 'obras' and (storage.foldername(name))[1] = auth.uid()::text
);

-- Publicación anónima: no requiere cuenta ni correo.
drop policy if exists "Publicar obra propia" on public.obras;
drop policy if exists "Publicación pública sin cuenta" on public.obras;
create policy "Publicación pública sin cuenta" on public.obras
for insert to anon, authenticated
with check (user_id is null and publicado = true);

drop policy if exists "Subir archivos en carpeta propia" on storage.objects;
drop policy if exists "Subida pública sin cuenta" on storage.objects;
create policy "Subida pública sin cuenta" on storage.objects
for insert to anon, authenticated
with check (bucket_id = 'obras' and (storage.foldername(name))[1] = 'public');
