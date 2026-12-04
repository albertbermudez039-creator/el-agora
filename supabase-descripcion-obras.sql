-- El Ágora: descripción pública de las obras del Archivo
-- Ejecutar una sola vez en Supabase > SQL Editor > New query.
alter table public.obras
add column if not exists descripcion text;

comment on column public.obras.descripcion is
'Descripción breve de la obra, visible públicamente en El Archivo.';
