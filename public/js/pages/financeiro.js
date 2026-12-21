// Financeiro (v2.12): três perguntas, três botões.
//  · A receber — quem me deve? (Vencido / Esta semana / Depois, sinal e saldo do mesmo serviço juntos)
//  · Recebido  — quanto entrou no mês? (por forma de pagamento e por dia)
//  · Resumo    — como foi o mês? (vendido × entrou, por serviço, comparação com o mês anterior)
import * as U from "../ui.js";
import * as db from "../db.js";
import { pixPayload } from "../pix.js";
import * as F from "../filtros.js";
import { ic } from "../icones.js";

const FORMAS = [["pix", "Pix"], ["dinheiro", "Dinheiro"], ["cartao", "Cartão"]];
const FORMA_TXT = Object.fromEntries(FORMAS);
const MES = (a, m) => new Date(a, m, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, c => c.toUpperCase());
const soma = l => l.reduce((a, g) => a + Number(g.valor || g.valor_total || 0), 0);
const petsDe = p => (p?.proposta_pets || []).map(x => x.pets?.nome).filter(Boolean);
const juntar = l => l.length <= 1 ? (l[0] || "") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1];
const parcelaTxt = d => String(d || "").replace(/\s*\(50%\)/, "");

export async function mount(root) {
  const agora = new Date(); let ano = agora.getFullYear(), mes = agora.getMonth();
  let aba = sessionStorage.getItem("petlar_aba_fin") || "receber", busca = "";
  let abertos = [], pagos = [], rec = [], recAnt = [], vend = [], vendAnt = [], cfg = {}, reps = [], equipe = [];
  root.innerHTML = `<h1 class="pg">Financeiro</h1>
    <div class="fin-abas" id="finAbas" role="tablist"></div><div id="finOrd"></div>
    <div id="corpo">${U.skeleton(4)}</div>`;

  const ordem = F.criar(U.$("#finOrd", root), { chave: "financeiro", campos: [], aoMudar: () => pintar(), ordens: [
    { k: "venc", t: "Vence primeiro", v: c => c.prox?.vencimento || null },
    { k: "valor", t: "Maior valor", v: c => c.falta, desc: true },
    { k: "servico", t: "Serviço mais próximo", v: c => c.p.data_inicio || null },
    { k: "az", t: "Tutor de A a Z", v: c => c.p.tutor_nome || "" },
  ] });
  // ---------- dados ----------
  async function carregarAbertos() {
    abertos = await db.pagamentosAbertos().catch(() => []);
    pagos = await db.pagosDasPropostas([...new Set(abertos.map(g => g.proposta_id))]).catch(() => []);
  }
  async function carregarMes() {
    const ini = U.iso(new Date(ano, mes, 1)), fim = U.iso(new Date(ano, mes + 1, 0));
    const iniA = U.iso(new Date(ano, mes - 1, 1)), fimA = U.iso(new Date(ano, mes, 0));
    [rec, vend, recAnt, vendAnt] = await Promise.all([db.pagamentosMes(ini, fim), db.receitaPorServico(ini, fim), db.pagamentosMes(iniA, fimA), db.receitaPorServico(iniA, fimA)].map(p => p.catch(() => [])));
  }

  // ---------- A receber ----------
  function grupos() {
    const hoje = U.today(), semana = U.addDays(hoje, 7), q = busca.toLowerCase();
    const porProp = new Map();
    for (const g of abertos) {
      const p = g.propostas || {};
      if (q && !`${p.tutor_nome} ${petsDe(p).join(" ")} ${p.numero}`.toLowerCase().includes(q)) continue;
      if (!porProp.has(g.proposta_id)) porProp.set(g.proposta_id, { id: g.proposta_id, p, abertas: [], pagas: pagos.filter(x => x.proposta_id === g.proposta_id) });
      porProp.get(g.proposta_id).abertas.push(g);
    }
    const out = { vencido: [], semana: [], depois: [] };
    for (const c of porProp.values()) {
      c.abertas.sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
      c.prox = c.abertas[0]; c.falta = soma(c.abertas);
      const v = c.prox.vencimento;
      (v && v < hoje ? out.vencido : v && v <= semana ? out.semana : out.depois).push(c);
    }
    for (const k of Object.keys(out)) out[k] = ordem.ordenar(out[k]);
    return out;
  }
  function cartao(c) {
    const p = c.p, hoje = U.today(), pets = juntar(petsDe(p));
    const linhas = [
      ...c.pagas.map(g => `<div class="parc ok"><span>${U.esc(parcelaTxt(g.descricao))} <b>${U.brl2(g.valor)}</b></span><span>pago ${U.fmt(g.pago_em)} ✓</span></div>`),
      ...c.abertas.map(g => { const venc = g.vencimento && g.vencimento < hoje, hj = g.vencimento === hoje;
        return `<div class="parc ${venc ? "venc" : ""}"><span>${U.esc(parcelaTxt(g.descricao))} <b>${U.brl2(g.valor)}</b></span><span>${venc ? "venceu" : hj ? "vence hoje" : "vence"} ${hj ? "" : U.fmt(g.vencimento)}</span><button class="btn primary small" data-pagar="${g.id}">Recebi</button></div>`; }),
    ].join("");
    return `<div class="fin-card" data-prop="${c.id}">
      <a class="fin-top" href="#/proposta/${c.id}"><b>${U.esc(p.tutor_nome || p.numero || "")}${pets ? ` · ${U.esc(pets)}` : ""}</b>
        <span>${U.esc(U.SERVICOS[p.servico] || p.servico || "")}${p.data_inicio ? " " + U.periodo(p.data_inicio, p.data_fim) : ""} · ${U.esc(p.numero || "")}</span></a>
      ${linhas}
      <div class="fin-pe"><span>Falta <b>${U.brl2(c.falta)}</b></span>${p.tutores?.whatsapp ? `<a class="btn wa small" href="${U.waLink(p.tutores.whatsapp, msgCobrar(c))}" target="_blank" rel="noopener" data-cobrar>Cobrar</a>` : `<span class="muted">sem WhatsApp</span>`}</div>
    </div>`;
  }
  function msgCobrar(c) {
    const p = c.p, g = c.prox, nome = (p.tutor_nome || "").split(" ")[0], pets = juntar(petsDe(p));
    const venc = g.vencimento && g.vencimento < U.today();
    let m = `Oi${nome ? ", " + nome : ""}! Tudo bem? 🐾\n${venc ? "Passando para lembrar" : "Só um lembrete"} do ${parcelaTxt(g.descricao).toLowerCase()} ${pets ? `da estadia/visitas de ${pets}` : `da proposta ${p.numero}`}: *${U.brl2(g.valor)}*${g.vencimento ? `, ${venc ? "que venceu" : "com vencimento"} em ${U.fmt(g.vencimento)}` : ""}.`;
    if (cfg.pix_chave) {
      try { m += `\n\nPix copia e cola:\n${pixPayload({ chave: cfg.pix_chave, nome: cfg.pix_nome || "Pet Lar", cidade: cfg.pix_cidade || "BALNEARIO CAMBORIU", valor: Number(g.valor), txid: String(p.numero || "PETLAR").replace(/\W/g, "").slice(0, 25) })}`; } catch { }
    }
    return m + "\n\nObrigada!";
  }
  function pintarReceber() {
    const g = grupos(), hoje = U.today();
    const sec = (t, l, cls = "") => l.length ? `<h2 class="sec ${cls}">${t} <span class="count">${U.brl(l.reduce((a, c) => a + c.falta, 0))}</span></h2><div class="fin-lista">${l.map(cartao).join("")}</div>` : "";
    const vazio = !g.vencido.length && !g.semana.length && !g.depois.length;
    return `<div class="fin-busca"><input type="search" id="busca" placeholder="Buscar tutor ou pet" value="${U.esc(busca)}" aria-label="Buscar tutor ou pet"></div>
      ${vazio ? `<div class="empty">${busca ? "Ninguém com esse nome tem valor em aberto." : "Ninguém está devendo. 🎉"}</div>` : ""}
      ${sec("Vencido", g.vencido, "alerta")}${sec("Vence nesta semana", g.semana)}${sec("Depois", g.depois)}
      <p class="muted fin-nota">Aparecem aqui os sinais e saldos das propostas aceitas. Toque no nome para abrir a proposta.</p>`;
  }

  // ---------- Recebido ----------
  function navMes() {
    return `<div class="fin-mes"><button class="btn soft small" data-mes="-1" aria-label="Mês anterior">‹</button><b>${MES(ano, mes)}</b><button class="btn soft small" data-mes="1" aria-label="Próximo mês">›</button></div>`;
  }
  function pintarRecebido() {
    const total = soma(rec);
    const porForma = FORMAS.map(([k, t]) => [t, soma(rec.filter(g => (g.forma || "pix") === k))]).filter(x => x[1]);
    const dias = {}; rec.forEach(g => (dias[g.pago_em] ||= []).push(g));
    return `${navMes()}
      <div class="fin-total"><span>Entrou no caixa</span><b>${U.brl2(total)}</b><small>${U.plural(rec.length, "pagamento", "pagamentos")}${porForma.length ? " · " + porForma.map(([t, v]) => `${t} ${U.brl(v)}`).join(" · ") : ""}</small></div>
      ${rec.length ? Object.keys(dias).sort().reverse().map(d => `<h3 class="fin-dia">${U.fmt(d)}</h3><div class="list">${dias[d].map(g => {
        const p = g.propostas || {}, pets = juntar(petsDe(p));
        return `<div class="item"><a class="main" href="#/proposta/${g.proposta_id}"><div class="t">${U.brl2(g.valor)} · ${U.esc(p.tutor_nome || "")}${pets ? ` · ${U.esc(pets)}` : ""}</div><div class="s">${U.esc(parcelaTxt(g.descricao))} · ${U.esc(FORMA_TXT[g.forma] || "Pix")} · ${U.esc(p.numero || "")}</div></a><button class="x" data-desfazer="${g.id}" aria-label="Desfazer pagamento de ${U.esc(p.tutor_nome || "")}">desfazer</button></div>`;
      }).join("")}</div>`).join("") : `<div class="empty">Nenhum pagamento registrado em ${MES(ano, mes).toLowerCase()}.</div>`}`;
  }

  // ---------- Resumo ----------
  function pintarResumo() {
    const vendido = soma(vend), entrou = soma(rec), vAnt = soma(vendAnt), eAnt = soma(recAnt), falta = soma(abertos);
    const comp = (a, b) => !b ? "" : a === b ? " (igual ao mês anterior)" : ` (${a > b ? "+" : "−"}${U.brl(Math.abs(a - b))} que o mês anterior)`;
    const by = {}; vend.forEach(p => { (by[p.servico] ||= { v: 0, n: 0 }); by[p.servico].v += Number(p.valor_total); by[p.servico].n++; });
    const max = Math.max(1, ...Object.values(by).map(x => x.v));
    return `${navMes()}
      <div class="fin-frases">
        <p>Você <b>vendeu ${U.brl(vendido)}</b> em ${U.plural(vend.length, "serviço", "serviços")} que começam neste mês${comp(vendido, vAnt)}.</p>
        <p><b>Entrou ${U.brl(entrou)}</b> no caixa${comp(entrou, eAnt)}.</p>
        ${vend.length ? `<p>Em média, cada serviço saiu por <b>${U.brl(vendido / vend.length)}</b>.</p>` : ""}
        ${falta ? `<p>Ainda falta receber <b>${U.brl(falta)}</b> no total (todos os meses).</p>` : ""}
      </div>
      <div class="panel"><h3>Vendido por serviço</h3>${Object.keys(by).length ? Object.entries(by).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => `<div class="fin-barra"><div><span>${U.SERVICOS[k] || k} <small>· ${x.n}</small></span><b>${U.brl(x.v)}</b></div><div class="bar"><i style="width:${Math.round(x.v / max * 100)}%"></i></div></div>`).join("") : `<div class="empty">Nenhum serviço aceito começando neste mês.</div>`}</div>
      <p class="muted fin-nota"><b>Vendido</b> = propostas aceitas que começam no mês, pagas ou não. <b>Entrou</b> = o que você marcou como recebido no mês.</p>`;
  }

  // ---------- tela ----------
  function pintar() {
    if (!root.isConnected) return;
    const falta = soma(abertos), venc = abertos.filter(g => g.vencimento && g.vencimento < U.today());
    const ABAS = [["receber", "A receber", U.brl(falta), venc.length ? `${U.brl(soma(venc))} vencido` : ""], ["recebido", "Recebido", U.brl(soma(rec)), MES(ano, mes).split(" ")[0].toLowerCase()], reps && ["repasses", "Repasses", reps.length ? U.brl(reps.filter(p => !p.repasse_pago_em).reduce((x, p) => x + (db.valorRepasse(p) || 0), 0)) : "", "quem cuida"], ["resumo", "Resumo", "", "do mês"]].filter(Boolean);
    if (aba === "repasses" && !reps) aba = "receber";
    U.$("#finAbas", root).innerHTML = ABAS.map(([k, t, v, s]) => `<button class="fin-aba ${k === aba ? "on" : ""}" role="tab" aria-selected="${k === aba}" data-aba="${k}"><span>${t}</span>${v ? `<b>${v}</b>` : ""}${s ? `<small class="${k === "receber" && venc.length ? "alerta" : ""}">${s}</small>` : ""}</button>`).join("");
    U.$("#finOrd", root).classList.toggle("hide", aba !== "receber");
    U.$("#corpo", root).innerHTML = aba === "receber" ? pintarReceber() : aba === "recebido" ? pintarRecebido() : aba === "repasses" ? pintarRepasses() : pintarResumo();
    const b = U.$("#busca", root);
    if (b) b.oninput = U.debounce(() => { busca = b.value.trim(); const pos = b.selectionStart; pintar(); const nb = U.$("#busca", root); nb.focus(); nb.setSelectionRange(pos, pos); }, 250);
  }

  function recebiModal(g) {
    const ultima = localStorage.getItem("petlar_forma") || "pix";
    const p = g.propostas || {};
    const m = U.modal(`<h3>Recebi de ${U.esc((p.tutor_nome || "").split(" ")[0] || "")}</h3>
      <p class="muted" style="margin:-4px 0 12px">${U.esc(parcelaTxt(g.descricao))} · ${U.esc(p.numero || "")}</p>
      <label class="f">Valor recebido (R$)<input id="rV" type="text" inputmode="decimal" value="${String(Number(g.valor)).replace(".", ",")}"></label>
      <p class="muted" id="rDif" style="margin:-4px 0 10px;min-height:1em"></p>
      <div class="chips" id="rF" role="radiogroup" aria-label="Como recebeu">${FORMAS.map(([k, t]) => `<button type="button" class="chip ${k === ultima ? "on" : ""}" role="radio" aria-checked="${k === ultima}" data-f="${k}">${t}</button>`).join("")}</div>
      <label class="f">Data<input id="rD" type="date" value="${U.today()}" max="${U.today()}"></label>
      <div class="acts"><button class="btn primary" id="rOk">Registrar ${U.brl2(g.valor)}</button><button class="btn soft" data-close>Cancelar</button></div>`);
    let forma = ultima;
    const val = () => Number(String(U.$("#rV", m.el).value).replace(/\./g, "").replace(",", ".")) || 0;
    const atual = () => { const v = val(), d = Number(g.valor) - v;
      U.$("#rOk", m.el).textContent = `Registrar ${U.brl2(v)}`; U.$("#rOk", m.el).disabled = !(v > 0);
      U.$("#rDif", m.el).textContent = v > 0 && d > 0.009 ? `Faltam ${U.brl2(d)}: continuam em "A receber".` : ""; };
    U.$("#rV", m.el).addEventListener("input", atual);
    U.$("#rF", m.el).addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; forma = b.dataset.f; U.$$("#rF .chip", m.el).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); }); });
    U.$("#rOk", m.el).addEventListener("click", async () => {
      const v = val(); if (!(v > 0)) return; const data = U.$("#rD", m.el).value || U.today();
      U.$("#rOk", m.el).disabled = true;
      try { await db.receberParcela(g, v, forma, data); localStorage.setItem("petlar_forma", forma); m.close(); U.toast(`${U.brl2(v)} registrado`); await recarregar(); }
      catch { U.$("#rOk", m.el).disabled = false; U.toast("Não consegui salvar. Tente de novo."); }
    });
  }

  async function recarregar() { await Promise.all([carregarAbertos(), carregarMes(), carregarRepasses()]); pintar(); }
  // ---------- Repasses (v2.24): quanto vai para quem cuida ----------
  async function carregarRepasses() { [reps, equipe] = await Promise.all([db.listRepasses().catch(() => null), db.equipeCuidadores().catch(() => [])]); }
  const nomeCuid = e => (equipe.find(c => c.email === e) || {}).nome || (e || "").split("@")[0];
  function pintarRepasses() {
    const hoje = U.today(), com = reps.map(p => ({ p, v: db.valorRepasse(p) })).filter(x => x.v != null);
    const semValor = reps.filter(p => db.valorRepasse(p) == null);
    const aPagar = com.filter(x => !x.p.repasse_pago_em), pagosR = com.filter(x => x.p.repasse_pago_em).slice(0, 30);
    const porPessoa = {}; for (const x of aPagar) (porPessoa[x.p.cuidador_email] ||= []).push(x);
    const linhaR = x => `<div class="pwrap"><a class="item" href="#/proposta/${x.p.id}"><div class="main"><div class="t">${U.esc(petsDe(x.p).join(" e ") || x.p.tutor_nome || "Serviço")}</div>
      <div class="s">${U.svcPill(x.p.servico)} ${U.esc(U.periodo(x.p.data_inicio, x.p.data_fim))} · ${U.esc(x.p.numero || "")}</div></div>
      <div class="r"><div class="v">${U.brl2(x.v)}</div><small class="muted">${x.p.repasse_pago_em ? `pago ${U.fmt(x.p.repasse_pago_em)}` : (x.p.data_fim || x.p.data_inicio) < hoje ? "serviço terminou" : "em andamento"}</small></div></a>
      <div class="qa">${x.p.repasse_pago_em ? `<button class="qa-b" data-rep="${x.p.id}" data-acao="desfazer">Desfazer</button>` : `<button class="qa-b ok" data-rep="${x.p.id}" data-acao="pagar">${ic("check")} Paguei</button>`}</div></div>`;
    return `${Object.keys(porPessoa).length ? Object.entries(porPessoa).map(([e, l]) => `<h2 class="sec">${U.esc(nomeCuid(e))} <span class="count">${U.brl2(l.reduce((a, x) => a + x.v, 0))}</span></h2><div class="list">${l.map(linhaR).join("")}</div>`).join("")
        : `<div class="empty">Nenhum repasse a pagar. 🎉</div>`}
      ${semValor.length ? `<h2 class="sec">Sem valor definido <span class="count">${semValor.length}</span></h2><p class="muted" style="margin:-4px 0 8px">Tem gente escalada, mas o valor do repasse não foi definido. Toque para abrir e definir.</p><div class="list">${semValor.map(p => `<a class="item" href="#/proposta/${p.id}/editar"><div class="main"><div class="t">${U.esc(petsDe(p).join(" e ") || p.tutor_nome || "Serviço")}</div><div class="s">${U.esc(nomeCuid(p.cuidador_email))} · ${U.esc(U.periodo(p.data_inicio, p.data_fim))}</div></div>${ic("seta")}</a>`).join("")}</div>` : ""}
      ${pagosR.length ? `<h2 class="sec">Pagos</h2><div class="list">${pagosR.map(linhaR).join("")}</div>` : ""}
      <p class="muted fin-nota">Quem cuida, e quanto recebe, você define em cada orçamento (caixa <b>Quem cuida</b>) ou no resumo do serviço aceito.</p>`;
  }


  const onClick = async e => {
    const rp = e.target.closest("[data-rep]");
    if (rp) { rp.disabled = true; try { await db.marcarRepasse(rp.dataset.rep, rp.dataset.acao === "pagar" ? U.today() : null); U.toast(rp.dataset.acao === "pagar" ? "Repasse marcado como pago" : "Desfeito"); await carregarRepasses(); pintar(); } catch { rp.disabled = false; U.toast("Não consegui salvar."); } return; }
    const a = e.target.closest("[data-aba]");
    if (a) { aba = a.dataset.aba; sessionStorage.setItem("petlar_aba_fin", aba); pintar(); return; }
    const mm = e.target.closest("[data-mes]");
    if (mm) { mes += Number(mm.dataset.mes); if (mes < 0) { mes = 11; ano--; } if (mes > 11) { mes = 0; ano++; } U.$("#corpo", root).innerHTML = U.skeleton(3); await carregarMes(); pintar(); return; }
    const pg = e.target.closest("[data-pagar]");
    if (pg) { const g = abertos.find(x => x.id === pg.dataset.pagar); if (g) recebiModal(g); return; }
    const d = e.target.closest("[data-desfazer]");
    if (d) {
      const g = rec.find(x => x.id === d.dataset.desfazer);
      if (!(await U.confirmDialog(`Desfazer o pagamento de ${U.brl2(g?.valor)}${g?.propostas?.tutor_nome ? " de " + g.propostas.tutor_nome : ""}? Ele volta para "A receber".`, { ok: "Desfazer", danger: true }))) return;
      await db.desmarcarPago(d.dataset.desfazer).catch(() => {}); U.toast("Pagamento voltou para “A receber”"); await recarregar();
    }
  };
  root.addEventListener("click", onClick);
  cfg = await db.getSettings().catch(() => ({})) || {};
  await recarregar();
  return { destroy() { root.removeEventListener("click", onClick); } };
}
