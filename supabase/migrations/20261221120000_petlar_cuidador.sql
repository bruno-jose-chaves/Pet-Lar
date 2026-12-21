-- v2.24 · papel "cuidador": quem trabalha com a Pet Lar (ex.: a irmã da Larissa).
-- Vê só os serviços em que foi escalado, a ficha dos pets desses serviços, o primeiro nome do tutor
-- (SEM telefone, para não virar concorrência) e quanto vai receber. Nada de propostas, valores do cliente, tutores ou financeiro.
-- Segurança: o cuidador NÃO lê nenhuma tabela direto. Tudo passa pelas funções abaixo (security definer), que só devolvem o permitido.

alter table public.admins drop constraint if exists admins_papel_check;
alter table public.admins add constraint admins_papel_check check (papel in ('admin','gestora','assistente','cuidador'));

-- "tem acesso às tabelas" passa a ser só da equipe interna (o cuidador fica de fora de todas as políticas que usam isso)
create or replace function private.tem_acesso() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.papel() in ('admin','gestora','assistente'), false);
$$;
create or replace function private.e_cuidador() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.papel() = 'cuidador', false);
$$;
create or replace function private.meu_email() returns text language sql stable security definer set search_path = '' as $$
  select lower(coalesce((select auth.jwt() ->> 'email'), ''));
$$;
revoke all on function private.e_cuidador(), private.meu_email() from public, anon;
grant execute on function private.e_cuidador(), private.meu_email() to authenticated;

-- quem cuida de cada serviço e quanto recebe (só a gestão mexe, pelas políticas de propostas que já existem)
alter table public.propostas
  add column if not exists cuidador_email text references public.admins(email) on update cascade on delete set null,
  add column if not exists repasse_tipo text check (repasse_tipo in ('valor','pct')),
  add column if not exists repasse_valor numeric(10,2) check (repasse_valor is null or repasse_valor >= 0),
  add column if not exists repasse_pago_em date,
  add column if not exists recado_cuidador text;
create index if not exists propostas_cuidador_idx on public.propostas (cuidador_email) where cuidador_email is not null;

-- quanto vai para quem cuida (R$ fixo ou % do valor do serviço)
create or replace function public.repasse_de(p public.propostas) returns numeric language sql immutable set search_path = '' as $$
  select case when p.repasse_tipo = 'pct' then round(coalesce(p.valor_total,0) * coalesce(p.repasse_valor,0) / 100, 2)
              when p.repasse_tipo = 'valor' then coalesce(p.repasse_valor,0) end;
$$;

-- a gestão escolhe quem cuida (a tabela admins só o administrador lê inteira)
create or replace function public.equipe_cuidadores() returns table (email text, nome text) language sql stable security definer set search_path = '' as $$
  select a.email, coalesce(a.nome, split_part(a.email,'@',1)) from public.admins a
  where a.papel = 'cuidador' and (select private.e_gestao()) order by 2;
$$;
revoke all on function public.equipe_cuidadores() from public, anon;
grant execute on function public.equipe_cuidadores() to authenticated;

-- tudo o que o cuidador vê: serviços aceitos em que foi escalado (de 60 dias atrás em diante)
create or replace function public.cuidador_servicos() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(s.j order by s.ini nulls last), '[]'::jsonb) from (
    select p.data_inicio as ini, jsonb_build_object(
      'id', p.id, 'numero', p.numero, 'servico', p.servico, 'data_inicio', p.data_inicio, 'data_fim', p.data_fim,
      'tutor', nullif(split_part(trim(coalesce(t.nome, p.tutor_nome, '')), ' ', 1), ''),
      -- endereço só quando o atendimento é na casa do tutor (não vai telefone em nenhum caso)
      'endereco', case when p.servico <> 'hosp' then t.endereco end, 'bairro', case when p.servico <> 'hosp' then t.bairro end, 'cidade', coalesce(p.cidade, t.cidade),
      'recado', p.recado_cuidador,
      'repasse', public.repasse_de(p), 'repasse_pago_em', p.repasse_pago_em,
      'pets', (select coalesce(jsonb_agg(jsonb_build_object('id', pe.id, 'nome', pe.nome, 'especie', pe.especie, 'raca', pe.raca, 'porte', pe.porte, 'idade', pe.idade,
                 'passeia', pe.passeia, 'reativo', pe.reativo, 'foto_path', pe.foto_path, 'alimentacao', pe.alimentacao, 'medicacao', pe.medicacao,
                 'comportamento', pe.comportamento, 'limitacoes', pe.limitacoes, 'veterinario', pe.veterinario, 'observacoes', pe.observacoes) order by pe.nome), '[]'::jsonb)
               from public.proposta_pets pp join public.pets pe on pe.id = pp.pet_id where pp.proposta_id = p.id)
    ) as j
    from public.propostas p left join public.tutores t on t.id = p.tutor_id
    where (select private.e_cuidador()) and p.status = 'aceita' and p.cuidador_email = (select private.meu_email())
      and coalesce(p.data_fim, p.data_inicio, current_date) >= current_date - 60
  ) s;
$$;
revoke all on function public.cuidador_servicos() from public, anon;
grant execute on function public.cuidador_servicos() to authenticated;

-- fotos: o cuidador só abre a foto de perfil dos pets dos serviços dele
-- (a conferência roda como security definer, porque o cuidador não lê as tabelas de pets/propostas)
create or replace function private.foto_do_cuidador(p_nome text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pets pe join public.proposta_pets pp on pp.pet_id = pe.id join public.propostas p on p.id = pp.proposta_id
    where pe.foto_path = p_nome and p.status = 'aceita' and p.cuidador_email = private.meu_email());
$$;
revoke all on function private.foto_do_cuidador(text) from public, anon;
grant execute on function private.foto_do_cuidador(text) to authenticated;
drop policy if exists pets_fotos_cuidador on storage.objects;
create policy pets_fotos_cuidador on storage.objects for select to authenticated using (
  bucket_id = 'pets' and (select private.e_cuidador()) and private.foto_do_cuidador(name));
