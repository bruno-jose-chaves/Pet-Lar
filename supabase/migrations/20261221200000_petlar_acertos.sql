-- v2.25 · acertos com quem cuida: adiantamentos (já pagos, abatem do que a Pet Lar deve)
-- e reembolsos (Uber, compras para o pet etc., somam ao que a Pet Lar deve). "Dar baixa" = quitado_em.
create table if not exists public.repasse_lancamentos (
  id uuid primary key default gen_random_uuid(),
  cuidador_email text not null references public.admins(email) on update cascade on delete cascade,
  tipo text not null check (tipo in ('adiantamento','reembolso')),
  descricao text not null default '',
  valor numeric(10,2) not null check (valor > 0),
  data date not null default current_date,
  quitado_em date,
  proposta_id uuid references public.propostas(id) on delete set null,
  criado_por text default lower(coalesce(auth.jwt() ->> 'email', '')),
  created_at timestamptz not null default now()
);
create index if not exists repasse_lanc_cuidador_idx on public.repasse_lancamentos (cuidador_email, quitado_em);
create index if not exists repasse_lanc_proposta_idx on public.repasse_lancamentos (proposta_id) where proposta_id is not null;
alter table public.repasse_lancamentos enable row level security;

-- gestão lê e mexe em tudo; quem cuida só lê os próprios lançamentos
drop policy if exists repasse_lanc_sel on public.repasse_lancamentos;
create policy repasse_lanc_sel on public.repasse_lancamentos for select to authenticated using (
  (select private.e_gestao()) or ((select private.e_cuidador()) and cuidador_email = (select private.meu_email())));
drop policy if exists repasse_lanc_ins on public.repasse_lancamentos;
create policy repasse_lanc_ins on public.repasse_lancamentos for insert to authenticated with check ((select private.e_gestao()));
drop policy if exists repasse_lanc_upd on public.repasse_lancamentos;
create policy repasse_lanc_upd on public.repasse_lancamentos for update to authenticated using ((select private.e_gestao())) with check ((select private.e_gestao()));
drop policy if exists repasse_lanc_del on public.repasse_lancamentos;
create policy repasse_lanc_del on public.repasse_lancamentos for delete to authenticated using ((select private.e_gestao()));
grant select, insert, update, delete on public.repasse_lancamentos to authenticated;
revoke all on public.repasse_lancamentos from anon;

-- quem cuida também vê os cuidados antigos que ainda não foram pagos (para o saldo bater)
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
      -- de 60 dias atrás em diante, e qualquer cuidado antigo que ainda não foi pago
      and (coalesce(p.data_fim, p.data_inicio, current_date) >= current_date - 60 or (p.repasse_pago_em is null and p.repasse_tipo is not null))
  ) s;
$$;
revoke all on function public.cuidador_servicos() from public, anon;
grant execute on function public.cuidador_servicos() to authenticated;
