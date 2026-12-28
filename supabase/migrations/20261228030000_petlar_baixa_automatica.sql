-- v2.37 · regra da Pet Lar (Bruno, 27/12/2026): o cliente paga o sinal quando reserva a data (proposta aceita)
-- e o restante quando o pet é entregue (fim do serviço). O painel dá essas baixas sozinho.
-- auto_em = dia em que a baixa foi dada sozinha. "Desmarcar pago" não apaga auto_em, então a parcela
-- desmarcada (cliente que não pagou) não volta a ser baixada sozinha.

alter table public.pagamentos add column if not exists auto_em date;
comment on column public.pagamentos.auto_em is 'v2.37: dia em que o painel deu baixa sozinho (sinal na reserva, restante na entrega). Desmarcar não apaga; a parcela não volta a ser baixada sozinha.';

-- aceitar = reservar: o sinal já nasce pago
create or replace function public.tg_proposta_aceita() returns trigger language plpgsql set search_path = '' as $$
declare v_sinal numeric(10,2); v_n int; v_soma numeric(10,2); v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if new.status = 'aceita' and (old.status is distinct from 'aceita') then
    select count(*), coalesce(sum(valor), 0) into v_n, v_soma from public.pagamentos where proposta_id = new.id;
    if v_n = 0 then
      v_sinal := round(new.valor_total / 2, 2);
      insert into public.pagamentos (proposta_id, descricao, valor, vencimento, pago_em, forma, auto_em) values
        (new.id, 'Sinal (50%)', v_sinal, v_hoje, v_hoje, 'pix', v_hoje),
        (new.id, 'Saldo (50%)', new.valor_total - v_sinal, coalesce(new.data_fim, new.data_inicio, v_hoje), null, null, null);
    elsif new.valor_total - v_soma > 0.009 then
      insert into public.pagamentos (proposta_id, descricao, valor, vencimento)
      values (new.id, 'Saldo (ajustado)', new.valor_total - v_soma, coalesce(new.data_fim, new.data_inicio, v_hoje));
    end if;
  end if;
  return null;
end; $$;

-- baixas do dia: sinal das aceitas ainda em aberto (pago na reserva) e restante de quem já foi entregue
-- (o serviço terminou antes de hoje; no dia da entrega ainda aparece como "a receber na entrega")
create or replace function public.baixa_entregas() returns integer language plpgsql security definer set search_path = '' as $$
declare v_hoje date := (now() at time zone 'America/Sao_Paulo')::date; v_n int;
begin
  if not (select private.e_gestao()) then return 0; end if;
  update public.pagamentos g
     set pago_em = case when g.descricao ilike '%sinal%' then least(g.vencimento, v_hoje) else coalesce(p.data_fim, p.data_inicio) end,
         forma = coalesce(g.forma, 'pix'), auto_em = v_hoje
    from public.propostas p
   where p.id = g.proposta_id and p.status = 'aceita' and g.pago_em is null and g.auto_em is null
     and (g.descricao ilike '%sinal%' or coalesce(p.data_fim, p.data_inicio) < v_hoje);
  get diagnostics v_n = row_count;
  return v_n;
end; $$;
revoke all on function public.baixa_entregas() from public, anon;
grant execute on function public.baixa_entregas() to authenticated;
