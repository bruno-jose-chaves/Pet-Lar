-- v2.27 · busca aproximada (sem acento, pelo nome do pet também, por telefone em qualquer formato)
-- e telefone padronizado "(47) 99999-9999" ao salvar.
create extension if not exists unaccent with schema extensions;

create or replace function private.norm(t text) returns text language sql immutable parallel safe set search_path = '' as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, '')));
$$;
create or replace function private.digitos(t text) returns text language sql immutable parallel safe set search_path = '' as $$
  select regexp_replace(coalesce(t, ''), '\D', '', 'g');
$$;

-- telefone: tira +55, espaços e marcas invisíveis (vêm do WhatsApp) e escreve (DD) 99999-9999
create or replace function public.fmt_fone(t text) returns text language plpgsql immutable set search_path = '' as $$
declare d text := regexp_replace(coalesce(t, ''), '\D', '', 'g');
begin
  if d = '' then return nullif(btrim(t), ''); end if;
  if length(d) in (12, 13) and left(d, 2) = '55' then d := substr(d, 3); end if;
  if length(d) = 11 then return '(' || substr(d, 1, 2) || ') ' || substr(d, 3, 5) || '-' || substr(d, 8, 4); end if;
  if length(d) = 10 then return '(' || substr(d, 1, 2) || ') ' || substr(d, 3, 4) || '-' || substr(d, 7, 4); end if;
  return btrim(regexp_replace(t, '[\u200e\u200f\u202a-\u202e\u2066-\u2069]', '', 'g'));
end $$;

create or replace function private.tg_fone() returns trigger language plpgsql set search_path = '' as $$
begin new.whatsapp := public.fmt_fone(new.whatsapp); return new; end $$;
drop trigger if exists tutores_fone on public.tutores;
create trigger tutores_fone before insert or update of whatsapp on public.tutores for each row execute function private.tg_fone();
update public.tutores set whatsapp = public.fmt_fone(whatsapp) where whatsapp is distinct from public.fmt_fone(whatsapp);

-- ids que batem com a busca: todas as palavras aparecem (sem acento) OU parecem (erro de digitação) OU o telefone bate
-- roda com as permissões de quem chama (RLS vale)
create or replace function public.busca_ids(p_tipo text, p_q text, p_lim int default 300)
returns table (id uuid, nota real) language sql stable security invoker set search_path = '' as $$
  with q as (select private.norm(p_q) nq,
                    (select case when length(d) >= 12 and left(d, 2) = '55' then substr(d, 3) else d end from (select private.digitos(p_q) d) x) dq),
  pal as (select w from q, regexp_split_to_table(btrim((select nq from q)), '\s+') w where w <> ''),
  base as (
    select p.id, private.norm(concat_ws(' ', p.tutor_nome, p.numero, t.nome,
             (select string_agg(pe.nome, ' ') from public.proposta_pets pp join public.pets pe on pe.id = pp.pet_id where pp.proposta_id = p.id))) txt,
           private.digitos(t.whatsapp) fone
      from public.propostas p left join public.tutores t on t.id = p.tutor_id where p_tipo = 'propostas'
    union all
    select t.id, private.norm(concat_ws(' ', t.nome, (select string_agg(pe.nome, ' ') from public.pets pe where pe.tutor_id = t.id))), private.digitos(t.whatsapp)
      from public.tutores t where p_tipo = 'tutores'
    union all
    select pe.id, private.norm(concat_ws(' ', pe.nome, pe.raca, t.nome)), private.digitos(t.whatsapp)
      from public.pets pe left join public.tutores t on t.id = pe.tutor_id where p_tipo = 'pets'
  ),
  m as (
    select b.id,
      (not exists (select 1 from pal where position(pal.w in b.txt) = 0)) as todas,
      coalesce((select min(extensions.word_similarity(pal.w, b.txt)) from pal), 0) as sim,
      (length((select dq from q)) >= 4 and position((select dq from q) in b.fone) > 0) as tel
    from base b
  )
  select m.id, ((case when m.todas then 2 else 0 end) + (case when m.tel then 2 else 0 end) + m.sim)::real
  from m
  where exists (select 1 from pal) and (m.todas or m.sim >= 0.5 or m.tel)
  order by 2 desc limit greatest(1, least(p_lim, 1000));
$$;
revoke all on function public.busca_ids(text, text, int) from public, anon;
grant execute on function public.busca_ids(text, text, int) to authenticated;
