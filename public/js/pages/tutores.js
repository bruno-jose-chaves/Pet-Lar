// Lista de tutores (clientes)
import * as U from "../ui.js";
import * as db from "../db.js";
import { gestao } from "../perfil.js";
import * as F from "../filtros.js";

export async function mount(root) {
  let q = "", items = [], mostrar = 30;
  root.innerHTML = `<h1 class="pg">Clientes</h1>${U.secoes(U.secCli(gestao()), "tutores")}
    <div class="toolbar"><div class="grow search"><input type="text" id="q" aria-label="Buscar tutor pelo nome" placeholder="Buscar tutor pelo nome" autocomplete="off"></div></div>
    <div id="fbar"></div>
    <div id="lista">${U.skeleton(5)}</div><div class="more" id="more"></div>
    ${gestao() ? `<a class="btn primary fab" href="#/tutor/novo">+ Novo tutor</a>` : ""}`;
  if (gestao()) db.pendencias().then(x => U.contarSecao(root, "completar", db.totalPendencias(x))).catch(() => {});
  const G = gestao();
  const G0 = gestao();
  const aceitas = t => (t.propostas || []).filter(p => p.status === "aceita");
  const ultServ = t => aceitas(t).map(p => p.data_inicio).filter(Boolean).sort().pop() || null;
  const gasto = t => aceitas(t).reduce((a, p) => a + Number(p.valor_total || 0), 0);
  const filtros = F.criar(U.$("#fbar", root), { chave: "tutores", aoMudar: () => load(), ordens: [
    { k: "az", t: "Nome de A a Z", v: t => (t.nome || "").trim() || null },
    { k: "recentes", t: "Adicionados recentemente", v: t => t.created_at || "", desc: true },
    ...(G0 ? [{ k: "ultimo", t: "Último serviço", v: ultServ, desc: true },
      { k: "gasto", t: "Quem mais contratou", v: t => gasto(t) || null, desc: true },
      { k: "orcamentos", t: "Mais orçamentos", v: t => (t.propostas || []).length || null, desc: true }] : []),
  ], campos: [
    { k: "cidades", rotulo: "Cidade", tipo: "opcoes", opcoes: [["Balneário Camboriú", "Balneário Camboriú"], ["Itajaí", "Itajaí"], ["Camboriú", "Camboriú"]] },
    { k: "bairro", rotulo: "Bairro", tipo: "texto", dica: "Ex.: Centro, Pioneiros" },
    ...(G ? [{ k: "situacao", rotulo: "Situação", tipo: "opcoes", opcoes: [["aceita", "Já fechou serviço"], ["enviada", "Tem orçamento sem resposta"], ["nunca", "Nunca fechou"]], dica: "Mostra quem se encaixa em qualquer um dos marcados" },
      { k: "contato", rotulo: "Último orçamento", tipo: "periodo", presets: ["ult7", "mes", "mesPassado", "ult30", "ano"] }] : []),
    { k: "whats", rotulo: "WhatsApp", tipo: "opcoes", opcoes: [["com", "Com WhatsApp"], ["sem", "Sem WhatsApp"]] },
  ] });
  const passa = t => { const v = filtros.valores; const props = t.propostas || [];
    if (v.cidades?.length && !v.cidades.includes(t.cidade)) return false;
    if (v.bairro && !(t.bairro || "").toLowerCase().includes(v.bairro.toLowerCase())) return false;
    if (v.whats?.length === 1 && (v.whats[0] === "com") !== !!t.whatsapp) return false;
    if (v.situacao?.length && !v.situacao.some(s => s === "nunca" ? !props.some(p => p.status === "aceita") : props.some(p => p.status === s))) return false;
    const iv = filtros.periodo("contato");
    if (iv) { const ult = props.map(p => (p.created_at || "").slice(0, 10)).sort().pop(); if (!F.dentro(ult, iv)) return false; }
    return true; };
  async function load(reset = true) {
    if (reset) { mostrar = 30; U.$("#lista", root).innerHTML = U.skeleton(5); }
    const myQ = q;
    try {
      if (reset) { const r = await db.listTutores({ q, page: 0, size: 1000, comPropostas: G }); if (myQ !== q) return; items = filtros.ordenar(r.data.filter(passa)); }
      const vis = items.slice(0, mostrar);
      U.$("#lista", root).innerHTML = items.length ? `<p class="muted lista-n">${U.plural(items.length, "tutor", "tutores")}</p><div class="list">${vis.map(t => { const us = ultServ(t), gs = gasto(t), n = aceitas(t).length;
        return `<a class="item" href="#/tutor/${t.id}">
        <div class="av round">${U.USER}</div>
        <div class="main"><div class="t">${U.esc(t.nome)}${n > 1 ? ` <span class="pill aceita" title="Voltou a contratar">cliente fiel</span>` : ""}</div><div class="s">${U.esc([(t.pets || []).map(p => p.nome || (p.especie === "gato" ? "gato" : "cão")).join(", "), t.whatsapp].filter(Boolean).join(" · "))}</div>
        ${G && (us || (t.propostas || []).length) ? `<div class="s">${us ? `último serviço ${U.fmt(us)}` : `${U.plural((t.propostas || []).length, "orçamento", "orçamentos")}, nenhum fechado`}</div>` : ""}</div>
        <div class="r">${G && gs ? `<div class="v">${U.brl(gs)}</div><small class="muted">contratado</small>` : ""}</div></a>`; }).join("")}</div>`
        : `<div class="empty">${q || filtros.ativos() ? "Nenhum tutor com essa busca ou filtro." : "Nenhum tutor ainda. Eles entram sozinhos quando você salva uma proposta."}</div>`;
      U.$("#more", root).innerHTML = items.length > mostrar ? `<button class="btn soft" id="bMore">Carregar mais (${items.length - mostrar})</button>` : "";
      const b = U.$("#bMore", root); if (b) b.onclick = () => { mostrar += 30; load(false); };
    } catch { U.$("#lista", root).innerHTML = `<div class="empty">Não consegui carregar.</div>`; }
  }
  U.$("#q", root).addEventListener("input", U.debounce(e => { q = e.target.value.trim(); load(); }, 300));
  load();
}
