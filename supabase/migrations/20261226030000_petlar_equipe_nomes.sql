-- v2.30 · nomes de quem tem acesso, para mostrar "por Larissa" / "por Bruno" e quem cuida também para a gestora
-- (a tabela admins só deixa o administrador ler todas as linhas)
create or replace function public.equipe_nomes() returns table (email text, nome text) language sql stable security definer set search_path = '' as $$
  select a.email, coalesce(nullif(a.nome, ''), split_part(a.email, '@', 1)) from public.admins a where (select private.tem_acesso());
$$;
revoke all on function public.equipe_nomes() from public, anon;
grant execute on function public.equipe_nomes() to authenticated;
