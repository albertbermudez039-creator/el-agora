-- El Ágora: permisos de administración
-- Ejecuta este archivo en Supabase > SQL Editor > New query.
-- La publicación anónima sigue funcionando. Solo la cuenta administradora
-- indicada puede consultar todas las obras, editarlas y eliminarlas.

grant select, update, delete on public.obras to authenticated;

drop policy if exists "El Agora admin puede ver todas las obras" on public.obras;
create policy "El Agora admin puede ver todas las obras"
on public.obras for select to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com');

drop policy if exists "El Agora admin puede editar obras" on public.obras;
create policy "El Agora admin puede editar obras"
on public.obras for update to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com')
with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com');

drop policy if exists "El Agora admin puede eliminar obras" on public.obras;
create policy "El Agora admin puede eliminar obras"
on public.obras for delete to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com');

drop policy if exists "El Agora admin puede borrar archivos" on storage.objects;
create policy "El Agora admin puede borrar archivos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'obras'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'andrearosadel000@gmail.com'
);
