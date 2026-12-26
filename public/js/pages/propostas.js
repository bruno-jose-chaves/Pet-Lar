// Lista de propostas com funil por status, busca e paginação
import * as U from "../ui.js";
import * as db from "../db.js";
import * as A from "../acoes.js";
import * as F from "../filtros.js";
import { ic } from "../icones.js";

// v2.16: "Em aberto" e "Todas" são seções da aba (com Cobrar e Reconfirmar); em Todas, os botões filtram por situação.
// "Por cliente" saiu: o histórico de cada cliente fica na ficha do tutor (Clientes).
const FILTROS = [["", "Todas"], ["rascunho", "Rascunho"], ["enviada", "Enviadas"], ["aceita", "Aceitas"], ["recusada", "Recusadas"], ["expirada", "Sem resposta"]];
const ST_ORD = { rascunho: 0, enviada: 1, aceita: 2, recusada: 3, expirada: 4 };
const ORDENS = [
  { k: "recentes", t: "Adicionadas recentemente" },
  { k: "servico", t: "Serviço mais próximo", v: p => { const d = p.data_inicio; if (!d) return null; return d >= U.today() ? "0" + d : "1" + String(99999999 - Number(d.replace(/-/g, ""))); } },
  { k: "valor_maior", t: "Maior valor" }, { k: "valor_menor", t: "Menor valor" },
  { k: "az", t: "Tutor de A a Z" },
  { k: "situacao", t: "Situação (aguardando primeiro)", v: p => ST_ORD[p.status] ?? 9 },
  { k: "antigas", t: "Mais antigas primeiro" },
];

export async function mount(root, ctx = {}) {
  const equipe = await db.nomesEquipe().catch(() => ({}));
  const quem = await A.nomesQuem().catch(() => ({})); // v2.25: etiqueta de quem cuida
  const secao = "todas"; // v2.21: Em aberto saiu (virou A fazer e Aguardando, em cobrar.js)
  let st = secao === "aberto" ? "aberto" : (sessionStorage.getItem("petlar_filtro_todas") || ""), q = "", page = 0, total = 0, items = [];
  if (!FILTROS.some(([k]) => k === st) && secao === "todas") st = "";
  root.innerHTML = `<h1 class="pg">Propostas</h1>${U.secoes(A.SEC_PROP, secao)}
    <div class="toolbar"><div class="grow search"><input type="text" id="q" aria-label="Buscar por tutor, pet, telefone ou número" placeholder="Tutor, pet, telefone ou número" autocomplete="off"></div><button class="btn soft small" id="bSel">Selecionar</button></div>
    <div id="fbar"></div>
    <div class="chips chips-quebra ${secao === "aberto" ? "hide" : ""}" id="fil">${FILTROS.map(([k, t]) => `<button class="chip" data-v="${k}">${t}</button>`).join("")}</div>
    <div id="funil" class="muted" style="margin:-4px 0 10px"></div>
    <div id="rascB"></div>
    <div id="lista">${U.skeleton(5)}</div><div class="more" id="more"></div>
    <a class="btn primary fab" id="fabNova" href="#/proposta/nova">+ Nova proposta</a>
    <div class="lote hide" id="lote"><span id="loteN">0 selecionadas</span>
      <button class="btn small primary" data-lote="aceita">${ic("check")} Aceitaram</button><button class="btn small soft" data-lote="recusada">${ic("x")} Recusaram</button>
      <button class="btn small soft" data-lote="expirada">${ic("relogio")} Sem resposta</button><button class="btn small soft" data-lote="sair">Cancelar</button></div>`;
  A.contarSecoesProp(root);
  let modoSel = false; const sel = new Set();
  const filtros = F.criar(U.$("#fbar", root), { chave: "propostas", ordens: ORDENS, aoMudar: () => { load(); funil(); }, campos: [
    { k: "criado", rotulo: "Feita em", tipo: "periodo", presets: ["hoje", "ult7", "mes", "mesPassado", "ult30", "ano"], dica: "Data em que o orçamento foi criado" },
    { k: "servicoData", rotulo: "Data do serviço", tipo: "periodo", presets: ["prox7", "mes", "proxMes", "mesPassado", "ano"], dica: "Serviços que acontecem dentro do período" },
    { k: "servicos", rotulo: "Serviço", tipo: "opcoes", opcoes: Object.entries(U.SERVICOS) },
    { k: "cidades", rotulo: "Cidade", tipo: "opcoes", opcoes: [["Balneário Camboriú", "Balneário Camboriú"], ["Itajaí", "Itajaí"], ["Camboriú", "Camboriú"]] },
    { k: "valor", rotulo: "Valor", tipo: "faixa" },
    ...(Object.keys(equipe).length > 1 ? [{ k: "autores", rotulo: "Quem fez", tipo: "opcoes", opcoes: Object.entries(equipe).map(([e, n]) => [e, n]) }] : []),
  ] });
  const fAtual = () => { const v = filtros.valores; return { criado: filtros.periodo("criado"), servicoData: filtros.periodo("servicoData"), servicos: v.servicos, cidades: v.cidades, valor: v.valor, autores: v.autores }; };
  const syncChips = () => U.$$("#fil .chip", root).forEach(c => c.classList.toggle("on", c.dataset.v === st));
  syncChips();

  const autor = p => { const e = String(p.criado_por || "").toLowerCase(); return e && Object.keys(equipe).length > 1 ? (equipe[e] || U.apelido(e)) : ""; };
  const row = p => { const pets = A.nomesPets(p).join(", ");
    return `<div class="pwrap ${p.status} ${sel.has(p.id) ? "sel" : ""}" data-pid="${p.id}"><a class="item" href="#/proposta/${p.id}">
    ${modoSel ? `<span class="ck" aria-hidden="true">${sel.has(p.id) ? ic("marcado") : ic("vazio")}</span>` : ""}
    <div class="main"><div class="t">${U.esc(p.tutor_nome || "Sem tutor")} <span class="muted" style="font-weight:400">· ${U.esc(p.numero || "")}</span></div>
    <div class="s">${U.svcPill(p.servico)} ${A.chipQuem(p, quem)} ${U.esc(U.periodo(p.data_inicio, p.data_fim) || "sem data")}${pets ? " · " + U.esc(pets) : ""}${Array.isArray(p.opcoes) ? " · 2 opções" : ""}${p.status === "enviada" && p.cobrancas ? ` · cobrada ${p.cobrancas}×` : ""}${autor(p) ? ` · <span class="autor">por ${U.esc(autor(p))}</span>` : ""}</div></div>
    <div class="r"><div class="v">${U.brl(p.valor_total)}</div>${U.pill(p.status)}</div></a>${modoSel ? "" : A.botoes(p, { compacto: true })}</div>`; };
  const pintar = () => { if (st === "cliente") return; U.$("#lista", root).innerHTML = items.length ? `<div class="list">${items.map(row).join("")}</div>`
        : `<div class="empty">${q || filtros.ativos() ? "Nada encontrado com essa busca ou filtro." : "Nenhuma proposta aqui ainda."}<br>${filtros.ativos() ? `<button class="btn soft" id="bLimpaF">Limpar filtros</button>` : `<a class="btn primary" href="#/proposta/nova">Criar proposta</a>`}</div>`;
    const lf = U.$("#bLimpaF", root); if (lf) lf.onclick = () => { filtros.limpar(); load(); funil(); }; };

  async function porCliente() {
    U.$("#lista", root).innerHTML = U.skeleton(5); U.$("#more", root).innerHTML = "";
    const myQ = q;
    try {
      let gs = await db.propostasPorCliente(); if (myQ !== q || st !== "cliente") return;
      if (q) gs = gs.filter(x => U.casa(q, x.nome));
      if (filtros.ativos()) U.$("#more", root).innerHTML = `<p class="muted">Na visão por cliente os filtros não se aplicam.</p>`;
      U.$("#lista", root).innerHTML = gs.length ? `<p class="muted" style="margin:0 0 8px">Toque no cliente para ver o histórico completo de orçamentos dele.</p><div class="list">${gs.map(x => `<a class="item" href="${x.tutor_id ? "#/tutor/" + x.tutor_id : "#/propostas"}" ${x.tutor_id ? "" : `data-busca="${U.esc(x.nome)}"`}>
        <div class="av round">${U.USER}</div>
        <div class="main"><div class="t">${U.esc(x.nome)}</div><div class="s">${x.total} orçamento${x.total > 1 ? "s" : ""} · ${x.aceitas} aceito${x.aceitas === 1 ? "" : "s"}${x.recusadas ? " · " + x.recusadas + " recusado" + (x.recusadas > 1 ? "s" : "") : ""} · último em ${U.fmtY(x.ultima.slice(0, 10))}</div></div>
        <div class="r"><div class="v">${U.brl(x.valorAceito)}</div><small class="muted">contratado</small></div></a>`).join("")}</div>`
        : `<div class="empty">Nenhum cliente${q ? " com esse nome" : ""}.</div>`;
    } catch { U.$("#lista", root).innerHTML = `<div class="empty">Não consegui carregar.</div>`; }
  }
  async function load(reset = true) {
    if (st === "cliente") return porCliente();
    if (reset) { page = 0; items = []; U.$("#lista", root).innerHTML = U.skeleton(5); }
    const myQ = q, mySt = st;
    try {
      const naTela = !!ORDENS.find(o => o.k === filtros.ordem)?.v; // ordens que o banco não faz: carrega tudo e ordena aqui
      const r = await db.listPropostas({ status: st || null, q: q || null, page: naTela ? 0 : page, size: naTela ? 1000 : 20, f: fAtual(), ordem: filtros.ordem });
      if (myQ !== q || mySt !== st || !root.isConnected) return; // resposta antiga ou já saiu da tela
      if (naTela) { items = filtros.ordenar(r.data); total = items.length; } else { items = items.concat(r.data); total = r.count; }
      pintar();
      U.$("#more", root).innerHTML = items.length < total ? `<button class="btn soft" id="bMore">Carregar mais (${total - items.length})</button>` : "";
      const b = U.$("#bMore", root); if (b) b.addEventListener("click", () => { page++; b.disabled = true; load(false); });
    } catch (e) { if (!root.isConnected) return; U.$("#lista", root).innerHTML = `<div class="empty">Não consegui carregar. <button class="btn soft" id="retry">Tentar de novo</button></div>`; U.$("#retry", root).onclick = () => load(); }
  }
  async function funil() {
    const f = fAtual(); const cont = await Promise.all(["enviada", "aceita", "recusada", "rascunho"].map(s => db.contarStatus(s, f))).catch(() => null);
    if (!cont || !root.isConnected) return; const [e, a, r, ra] = cont; const resp = a + r;
    const rb = U.$("#rascB", root);
    if (rb) rb.innerHTML = ra && st !== "rascunho" ? `<button class="rasc-banner" id="bRasc">${ic("nota")}<span><b>${ra} rascunho${ra > 1 ? "s" : ""}</b> ainda não ${ra > 1 ? "foram enviados" : "foi enviado"} ao cliente</span><span class="btn soft small" style="flex:none">Ver</span></button>` : "";
    U.$("#bRasc", root)?.addEventListener("click", () => { st = "rascunho"; sessionStorage.setItem("petlar_filtro_prop", st); syncChips(); load(); funil(); });
    // contagem em cada filtro (com os filtros aplicados)
    const n = { aberto: e + ra, rascunho: ra, enviada: e, aceita: a, recusada: r };
    U.$$("#fil .chip", root).forEach(c => { const k = c.dataset.v; const t = FILTROS.find(x => x[0] === k)[1]; c.innerHTML = k in n ? `${t} <b>${n[k]}</b>` : t; });
    U.$("#funil", root).innerHTML = resp ? `${filtros.ativos() ? "Com os filtros, " : ""}${Math.round(a / resp * 100)}% das respondidas foram aceitas.` : "";
  }
  U.$("#fil", root).addEventListener("click", e => { const c = e.target.closest(".chip"); if (!c) return; st = c.dataset.v; sessionStorage.setItem("petlar_filtro_todas", st); syncChips(); load(); funil(); });
  U.$("#lista", root).addEventListener("click", e => { const a = e.target.closest("[data-busca]"); if (!a) return; e.preventDefault(); st = ""; sessionStorage.setItem("petlar_filtro_prop", st); syncChips(); q = a.dataset.busca; U.$("#q", root).value = q; load(); });
  // ações rápidas em cada linha
  A.ligar(U.$("#lista", root), id => items.find(x => x.id === id), () => { pintar(); funil(); });
  // seleção para mudar várias de uma vez
  const syncLote = () => { U.$("#lote", root).classList.toggle("hide", !modoSel); U.$("#fabNova", root).classList.toggle("hide", modoSel); U.$("#loteN", root).textContent = `${sel.size} selecionada${sel.size === 1 ? "" : "s"}`; U.$("#bSel", root).textContent = modoSel ? "Cancelar seleção" : "Selecionar"; };
  const sairSel = () => { modoSel = false; sel.clear(); syncLote(); pintar(); };
  U.$("#bSel", root).addEventListener("click", () => { if (modoSel) return sairSel(); if (st === "cliente") { st = ""; syncChips(); load(); } modoSel = true; syncLote(); pintar(); });
  U.$("#lista", root).addEventListener("click", e => {
    if (!modoSel) return; const w = e.target.closest(".pwrap"); if (!w) return; e.preventDefault();
    const id = w.dataset.pid; sel.has(id) ? sel.delete(id) : sel.add(id); syncLote(); pintar();
  }, true);
  U.$("#lote", root).addEventListener("click", async e => {
    const b = e.target.closest("[data-lote]"); if (!b) return; const st2 = b.dataset.lote;
    if (st2 === "sair") return sairSel();
    if (!sel.size) { U.toast("Toque nas propostas para selecionar."); return; }
    const escolhidas = items.filter(p => sel.has(p.id));
    const soma = escolhidas.reduce((a, p) => a + Number(p.valor_total || 0), 0);
    const txt = { aceita: `Marcar ${sel.size} como aceitas (${U.brl(soma)})? Cada uma lança sinal e saldo no Financeiro.${escolhidas.some(p => Array.isArray(p.opcoes)) ? " As de duas opções ficam com a recomendada." : ""}`, recusada: `Marcar ${sel.size} como recusadas?`, expirada: `Marcar ${sel.size} como sem resposta (expiradas)?` }[st2];
    if (!(await U.confirmDialog(txt, { ok: "Confirmar" }))) return;
    try { await db.statusEmLote([...sel], st2); escolhidas.forEach(p => p.status = st2); db.invalidate("lista"); U.toast(`${sel.size} proposta${sel.size > 1 ? "s" : ""} atualizada${sel.size > 1 ? "s" : ""}`); sairSel(); funil(); window.dispatchEvent(new Event("petlar:propostas")); }
    catch { U.toast("Não consegui atualizar. Confira a internet."); }
  });
  U.$("#q", root).addEventListener("input", U.debounce(e => { q = e.target.value.trim(); load(); }, 300));
  load(); funil();
}
