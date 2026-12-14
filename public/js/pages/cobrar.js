// Propostas › A fazer e Aguardando: quem recebeu orçamento e ainda não respondeu, e quem recusou com o serviço chegando
import * as U from "../ui.js";
import * as db from "../db.js";
import * as A from "../acoes.js";
import * as F from "../filtros.js";
import { ic } from "../icones.js";


// v2.21: Propostas em fila única. "A fazer" = serviço chegando (reconfirmar) + cobrar agora; "Aguardando" = enviadas há pouco,
// adiadas e paradas. Cada proposta aparece em um lugar só (antes a mesma aparecia em Em aberto, Cobrar e Reconfirmar).
export async function mount(root, ctx = {}) {
  const secao = ctx.params?.[0] === "aguardando" ? "aguardando" : "afazer";
  root.innerHTML = `<h1 class="pg">Propostas</h1>${U.secoes(A.SEC_PROP, secao)}
    <p class="muted" style="margin-top:-2px">${secao === "afazer" ? "O que pede uma mensagem sua hoje. Cada botão abre o WhatsApp com o texto pronto." : "Enviadas que ainda não pedem ação. Quando chegar a hora de cobrar, elas passam para <b>A fazer</b>."}</p>
    <div id="rascB"></div><div id="fbar"></div><div id="cb">${U.skeleton(4)}</div>
    <a class="btn primary fab" href="#/proposta/nova">+ Nova proposta</a>`;
  A.contarSecoesProp(root);
  let set = {}, todas = [], rec = [];
  try { [set, todas] = await Promise.all([db.getSettings(), db.propostasEnviadas()]);
    rec = await db.propostasParaReconfirmar(U.today(), U.addDays(U.today(), 7)).catch(() => []); }
  catch { U.$("#cb", root).innerHTML = `<div class="empty">Não consegui carregar. Confira a internet.</div>`; return; }
  const exp = set.expira_dias || 15, fu = set.follow_up_dias || 2;
  if (secao === "afazer") db.contarStatus("rascunho", {}).then(n => { const el = U.$("#rascB", root); if (el && n) el.innerHTML = `<a class="pend-card" href="#/propostas/todas" data-rasc>${ic("nota")}<span><b>${n} rascunho${n > 1 ? "s" : ""}</b><small>Ainda não foram enviados ao cliente. Toque para terminar ou apagar.</small></span>${ic("seta")}</a>`; }).catch(() => {});
  U.$("#rascB", root).addEventListener("click", e => { if (e.target.closest("[data-rasc]")) sessionStorage.setItem("petlar_filtro_todas", "rascunho"); });

  const servicoProx = p => { const d = p.data_inicio; if (!d) return null; return d >= U.today() ? "0" + d : "1" + String(99999999 - Number(d.replace(/-/g, ""))); };
  const filtros = F.criar(U.$("#fbar", root), { chave: "respostas", campos: [], aoMudar: () => pintar(), ordens: [
    { k: "servico", t: "Serviço mais próximo", v: servicoProx },
    { k: "enviada", t: "Enviada há mais tempo", v: p => p.enviada_em || "" },
    { k: "recente", t: "Enviada mais recente", v: p => p.enviada_em || "", desc: true },
    { k: "valor_maior", t: "Maior valor", v: p => Number(p.valor_total || 0), desc: true },
    { k: "az", t: "Tutor de A a Z", v: p => p.tutor_nome || "" },
  ] });
  const linha = p => {
    const pets = A.nomesPets(p).join(", "); const d = U.diasDesde(p.enviada_em);
    const info = [d === null ? "sem data de envio" : d === 0 ? "enviada hoje" : `enviada há ${d} dia${d > 1 ? "s" : ""}`,
      p.cobrancas ? `cobrada ${p.cobrancas}×${p.cobrada_em ? ` (última em ${U.fmt(p.cobrada_em.slice(0, 10))})` : ""}` : "ainda não cobrada",
      p.lembrar_em && p.lembrar_em > U.today() ? `lembrar em ${U.fmt(p.lembrar_em)}` : ""].filter(Boolean).join(" · ");
    return `<div class="pwrap" data-pid="${p.id}"><a class="item" href="#/proposta/${p.id}">
      <div class="main"><div class="t">${U.esc(p.tutor_nome || "Sem tutor")}${pets ? ` <span class="muted" style="font-weight:400">· ${U.esc(pets)}</span>` : ""}</div>
      <div class="s">${U.svcPill(p.servico)} ${U.esc(U.periodo(p.data_inicio, p.data_fim) || "sem data")} · ${U.esc(p.numero || "")}</div>
      <div class="s" style="white-space:normal">${info}${p.tutores?.whatsapp ? "" : " · <b>sem WhatsApp cadastrado</b>"}</div></div>
      <div class="r"><div class="v">${U.brl(p.valor_total)}</div></div></a>${A.botoes(p)}</div>`;
  };
  const linhaRec = (p, dAte) => {
    const d = dAte(p);
    const st = p.status === "enviada" ? "ainda sem resposta" : p.status === "recusada" ? "recusou" : "venceu sem resposta";
    return `<div class="pwrap" data-pid="${p.id}"><a class="item" href="#/proposta/${p.id}">
      <div class="main"><div class="t">${U.esc(p.tutor_nome || "Sem tutor")} <span class="muted" style="font-weight:400">· ${U.esc(A.nomesPets(p).join(", "))}</span></div>
      <div class="s">${U.svcPill(p.servico)} ${U.esc(U.periodo(p.data_inicio, p.data_fim))} · <b>${d <= 0 ? "começa hoje" : d === 1 ? "começa amanhã" : `começa em ${d} dias`}</b></div>
      <div class="s" style="white-space:normal">${st}${p.tutores?.whatsapp ? "" : " · <b>sem WhatsApp cadastrado</b>"}</div></div>
      <div class="r"><div class="v">${U.brl(p.valor_total)}</div></div></a>${A.botoesReconfirmar(p)}</div>`;
  };
  const sec = (titulo, dica, lista, html) => lista.length ? `<h2 class="sec">${titulo} <span class="count">${lista.length}</span></h2>${dica ? `<p class="muted" style="margin:-4px 0 8px">${dica}</p>` : ""}<div class="list">${lista.map(html).join("")}</div>` : "";
  function pintar() {
    const f = A.fila(todas, rec, set); const o = l => filtros.ordenar(l);
    let corpo;
    if (secao === "afazer") {
      const ch = [...f.chegando].sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
      corpo = sec("Serviço chegando", `Recusou ou não respondeu, mas o cuidado começa em até ${f.jan} dias. Vale perguntar se deu certo com outra pessoa.`, ch, p => linhaRec(p, f.dAte))
        + sec("Cobrar resposta", `Enviadas há ${fu} dias ou mais sem resposta.`, o(f.agora), linha)
        || `<div class="empty">Nada para fazer agora. 🎉<br><a class="btn soft" href="#/propostas/aguardando">Ver as que estão aguardando</a></div>`;
    } else {
      corpo = sec("Enviadas há pouco", `Ainda dentro dos ${fu} dias de espera.`, o(f.recentes), linha)
        + sec("Adiadas", "Você pediu para lembrar mais tarde.", o(f.adiadas), linha)
        + (f.antigas.length ? `${sec(`Paradas há mais de ${exp} dias`, "", o(f.antigas), linha)}<div class="row-actions" style="margin:8px 0"><button class="btn soft small" id="bExpirar">Marcar as paradas como sem resposta</button></div>` : "")
        || `<div class="empty">Nenhuma proposta aguardando resposta.</div>`;
    }
    U.$("#cb", root).innerHTML = corpo;
    const bx = U.$("#bExpirar", root);
    if (bx) bx.onclick = async () => {
      const ids = A.fila(todas, rec, set).antigas.map(p => p.id);
      if (!(await U.confirmDialog(`Marcar ${ids.length} proposta${ids.length > 1 ? "s" : ""} como sem resposta? Elas saem desta lista e ficam em Todas › Sem resposta.`, { ok: "Marcar" }))) return;
      try { await db.statusEmLote(ids, "expirada"); todas.forEach(p => { if (ids.includes(p.id)) p.status = "expirada"; }); db.invalidate("lista"); U.toast("Marcadas como sem resposta"); pintar(); A.contarSecoesProp(root); window.dispatchEvent(new Event("petlar:propostas")); }
      catch { U.toast("Não consegui atualizar."); }
    };
  }
  pintar();
  A.ligar(U.$("#cb", root), id => rec.find(x => x.id === id) || todas.find(x => x.id === id), (p, acao) => {
    // a mesma proposta pode vir nas duas consultas (enviadas e reconfirmar) como objetos diferentes: mantém as duas iguais
    for (const x of [...todas, ...rec]) if (x.id === p.id && x !== p) Object.assign(x, { status: p.status, reconfirmada_em: p.reconfirmada_em, cobrancas: p.cobrancas, cobrada_em: p.cobrada_em, lembrar_em: p.lembrar_em });
    if (acao === "aceita") rec = rec.filter(x => x.id !== p.id);
    pintar(); A.contarSecoesProp(root); });
}
