-- Ejecutar en Supabase > SQL Editor.
drop policy if exists "El Agora admin puede editar obras" on public.obras;
create policy "El Agora admin puede editar obras" on public.obras
for update to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com')
with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com');

drop policy if exists "El Agora admin puede eliminar obras" on public.obras;
create policy "El Agora admin puede eliminar obras" on public.obras
for delete to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com');

drop policy if exists "El Agora admin puede borrar archivos" on storage.objects;
create policy "El Agora admin puede borrar archivos" on storage.objects
for delete to authenticated
using (bucket_id = 'obras' and lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com');
