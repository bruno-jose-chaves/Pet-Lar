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
  let abertos = [], pagos = [], rec = [], recAnt = [], vend = [], vendAnt = [], cfg = {}, reps = [], equipe = [], lancs = [];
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
      if (q && !U.casa(q, p.tutor_nome, petsDe(p).join(" "), p.numero, p.tutores?.whatsapp)) continue;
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
    return `<div class="fin-busca"><input type="search" id="busca" placeholder="Tutor, pet ou telefone" value="${U.esc(busca)}" aria-label="Buscar tutor, pet ou telefone"></div>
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
    const ABAS = [["receber", "A receber", U.brl(falta), venc.length ? `${U.brl(soma(venc))} vencido` : ""], ["recebido", "Recebido", U.brl(soma(rec)), MES(ano, mes).split(" ")[0].toLowerCase()], reps && ["repasses", "Repasses", (t => t > 0 ? U.brl(t) : "")(contas().reduce((a, c) => a + Math.max(0, c.falta), 0)), "falta pagar"], ["resumo", "Resumo", "", "do mês"]].filter(Boolean);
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
  async function carregarRepasses() {
    [reps, equipe, lancs] = await Promise.all([db.listRepasses().catch(() => null), db.equipeCuidadores().catch(() => []), db.listLancamentos().catch(() => [])]);
  }
  const nomeCuid = e => (equipe.find(c => c.email === e) || {}).nome || U.apelido(e);
  // v2.25 · cada pessoa tem uma "conta": cuidados já feitos + reembolsos (Uber etc.) − adiantamentos = quanto mandar agora
  function contas() {
    const hoje = U.today(), com = reps.map(p => ({ p, v: db.valorRepasse(p) }));
    const emails = [...new Set([...reps.map(p => p.cuidador_email), ...lancs.map(l => l.cuidador_email), ...equipe.map(c => c.email)].filter(Boolean))];
    return emails.map(e => ({ e, nome: nomeCuid(e), ...db.contaPessoa(com.filter(x => x.p.cuidador_email === e), lancs.filter(l => l.cuidador_email === e), hoje),
      semValor: reps.filter(p => p.cuidador_email === e && db.valorRepasse(p) == null),
      pagos: com.filter(x => x.p.cuidador_email === e && x.v != null && x.p.repasse_pago_em).slice(0, 15),
      quitados: lancs.filter(l => l.cuidador_email === e && l.quitado_em && !db.ehAParte(l) && !db.lancadoJaPago(l)).slice(0, 15),
      avulsos: lancs.filter(l => l.cuidador_email === e && db.lancadoJaPago(l)) }))
      .filter(c => c.feitos.length || c.futuros.length || c.reemb.length || c.adiant.length || c.semValor.length || c.pagos.length || c.quitados.length || c.avulsos.length || equipe.some(x => x.email === c.e))
      .sort((a, b) => b.saldo - a.saldo);
  }
  function pintarRepasses() {
    const cs = contas(); if (!cs.length) return `<div class="empty">Ninguém da equipe ainda. Dê o nível <b>Quem cuida</b> em Configurações › Quem tem acesso e escolha a pessoa no orçamento.</div>`;
    const sel = sessionStorage.getItem("petlar_rep_pessoa"); const c = cs.find(x => x.e === sel) || cs[0];
    const nomeServ = p => U.esc(petsDe(p).join(" e ") || p.tutor_nome || "Serviço");
    const cob = db.coberturaPix(c);
    const situacao = (x, fut) => db.situacaoCuidado(x, cob, fut);
    const barra = st => st.pct > 0 && st.pct < 100 || st.coberto ? `<span class="rep-barra ${st.cls}" aria-hidden="true"><i style="width:${st.pct}%"></i></span>` : "";
    const linhaS = (x, fut) => `<div class="pwrap"><a class="item" href="#/proposta/${x.p.id}"><div class="main"><div class="t">${nomeServ(x.p)}</div>
        <div class="s">${U.svcPill(x.p.servico)} ${U.esc(U.periodo(x.p.data_inicio, x.p.data_fim))}</div>${barra(situacao(x, fut))}</div>
        <div class="r"><div class="v">${U.brl2(x.v)}</div>${(st => `<small class="rep-sit ${st.cls}">${st.pago ? `pago ${U.fmt(x.p.repasse_pago_em)}` : st.txt}${st.sub ? `<br>${st.sub}` : ""}</small>`)(situacao(x, fut))}</div></a>
      <div class="qa">${x.p.repasse_pago_em ? `<button class="qa-b" data-rep="${x.p.id}" data-acao="desfazer">Desfazer</button>` : situacao(x, fut).coberto ? "" : `<button class="qa-b ok" data-rep="${x.p.id}" data-acao="pagar">${ic("check")} Paguei à parte</button>`}</div></div>`;
    const linhaL = l => `<div class="pwrap"><div class="item"><div class="main"><div class="t">${db.lancadoJaPago(l) ? "Pago à parte" : l.tipo === "reembolso" ? "Reembolso" : "Adiantamento"}${l.descricao ? ` · ${U.esc(l.descricao)}` : ""}</div>
        <div class="s">${U.fmt(l.data)}${l.quitado_em ? ` · acertado em ${U.fmt(l.quitado_em)}` : ""}</div></div>
        <div class="r"><div class="v ${l.tipo === "adiantamento" ? "neg" : ""}">${l.tipo === "adiantamento" ? "− " : "+ "}${U.brl2(l.valor)}</div></div></div>
      <div class="qa">${l.quitado_em ? (db.ehAParte(l) ? "" : db.lancadoJaPago(l) ? `<button class="qa-b" data-lanc="${l.id}" data-acao="apagar">Apagar</button>` : `<button class="qa-b" data-lanc="${l.id}" data-acao="reabrir">Desfazer</button>`) : `<button class="qa-b" data-lanc="${l.id}" data-acao="apagar">Apagar</button>`}</div></div>`;
    const vista = sessionStorage.getItem("petlar_rep_vista") === "mes" ? "mes" : "conta";
    const chipsVista = `<div class="chips rep-vista" id="repVista" role="tablist"><button class="chip ${vista === "conta" ? "on" : ""}" data-vista="conta" role="tab">Conta agora</button><button class="chip ${vista === "mes" ? "on" : ""}" data-vista="mes" role="tab">Por mês</button></div>`;
    const sec = (t, n, corpo, dica = "") => corpo ? `<h2 class="sec">${t}${n != null ? ` <span class="count">${n}</span>` : ""}</h2>${dica ? `<p class="muted" style="margin:-4px 0 8px">${dica}</p>` : ""}<div class="list">${corpo}</div>` : "";
    const topo = `${cs.length > 1 ? `<div class="chips" id="repPessoa">${cs.map(x => `<button class="chip ${x.e === c.e ? "on" : ""}" data-pessoa="${U.esc(x.e)}">${U.esc(x.nome)}${x.saldo > 0 ? ` <b class="ch-n">${U.brl(x.saldo)}</b>` : ""}</button>`).join("")}</div>` : ""}${chipsVista}`;
    if (vista === "mes") return topo + porMes(c, nomeServ);
    return `${topo}
      <div class="panel rep-conta" id="repConta">
        <h3 style="margin:0 0 6px">${U.esc(c.nome)}</h3>
        <table class="rep-tab"><tbody>
          <tr><th>Total combinado <small>(${U.plural(c.feitos.length + c.futuros.length, "cuidado", "cuidados")}${c.tReemb ? " + reembolsos" : ""})</small></th><td>${U.brl2(c.tTotal)}</td></tr>
          <tr class="sub"><th>· já feitos</th><td>${U.brl2(c.tFeitos)}</td></tr>
          <tr class="sub"><th>· ainda vão acontecer</th><td>${U.brl2(c.tFut)}</td></tr>
          ${c.tReemb ? `<tr class="sub"><th>· reembolsos <small>Uber, compras…</small></th><td>${U.brl2(c.tReemb)}</td></tr>` : ""}
          <tr><th>Já pago</th><td class="neg">− ${U.brl2(c.tAdiant)}</td></tr>
          ${c.tAdiant ? `<tr class="sub"><th>· pelos cuidados já feitos</th><td>${U.brl2(c.cobre)}</td></tr><tr class="sub"><th>· adiantado para os próximos</th><td>${U.brl2(c.adiantado)}</td></tr>` : ""}
          <tr class="tot"><th>${c.falta >= 0 ? "Falta pagar" : "Você pagou a mais"}</th><td>${U.brl2(Math.abs(c.falta))}</td></tr>
        </tbody></table>
        ${(() => { // v2.30 · tudo o que já saiu para ela: Pix (adiantamentos e acertos) + o que foi lançado já pago (ex.: Pacote 1)
          const tot = lancs.filter(l => l.cuidador_email === c.e && db.saiuPara(l)).reduce((a, l) => a + Number(l.valor), 0);
          return tot ? `<p class="rep-hist">Desde o início, você já pagou <b>${U.brl2(tot)}</b> para ${U.esc(c.nome)}.</p>` : ""; })()}
        <p class="muted" style="margin:6px 0 0">${c.saldo > 0 ? `Dos cuidados que já terminaram, <b>${U.brl2(c.saldo)}</b> já dá para mandar agora.` : c.saldo < 0 ? `Por enquanto você adiantou <b>${U.brl2(-c.saldo)}</b> além do que ela já fez. Isso abate dos próximos.` : "Os cuidados que já terminaram estão pagos."}</p>
        ${quandoPagar(c, nomeServ)}
        <div class="row-actions rep-acts">
          ${c.saldo > 0 || (c.feitos.length + c.reemb.length + c.adiant.length > 1) ? `<button class="btn primary" data-acertar="${U.esc(c.e)}">${ic("check")} ${c.saldo > 0 ? `Acertar ${U.brl2(c.saldo)}` : "Acertar o que já terminou"}</button>` : ""}
          <button class="btn soft" data-novo="reembolso" data-pessoa-l="${U.esc(c.e)}">+ Reembolso</button>
          <button class="btn soft" data-novo="adiantamento" data-pessoa-l="${U.esc(c.e)}">+ Adiantamento</button>
        </div>
      </div>
      ${sec("Cuidados já feitos", c.feitos.length, c.feitos.map(x => linhaS(x, false)).join(""), c.tAdiant ? "Os Pix lançados vão cobrindo do cuidado que terminou antes para o que terminou depois. Para fechar, use Acertar." : "")}
      ${sec("Reembolsos em aberto", c.reemb.length, c.reemb.map(linhaL).join(""), "O que ela pagou e você ainda vai devolver.")}
      ${c.adiant.length ? `<h2 class="sec">Pix lançados <span class="count">${c.adiant.length}</span></h2><p class="muted" style="margin:-4px 0 8px">Já estão abatendo dos cuidados acima. O Acertar só arquiva tudo em Já pago.</p>
        <details class="rep-grupo" ${c.adiant.length <= 3 ? "open" : ""}><summary><span>${U.plural(c.adiant.length, "Pix", "Pix")} · ${periodoDatas(c.adiant.map(l => l.data))}</span><b>− ${U.brl2(c.tAdiant)}</b></summary><div class="list">${c.adiant.map(linhaL).join("")}</div></details>` : ""}
      ${sec("Ainda vão acontecer", c.futuros.length, c.futuros.map(x => linhaS(x, true)).join(""), "Cada um entra na conta no dia em que termina.")}
      ${c.semValor.length ? `<h2 class="sec">Sem valor definido <span class="count">${c.semValor.length}</span></h2><div class="list">${c.semValor.map(p => `<a class="item" href="#/proposta/${p.id}/editar"><div class="main"><div class="t">${nomeServ(p)}</div><div class="s">${U.esc(U.periodo(p.data_inicio, p.data_fim))} · toque para definir quanto ela recebe</div></div>${ic("seta")}</a>`).join("")}</div>` : ""}
      ${sec("Já pago", null, [...grupoAvulsos(c.avulsos, linhaL), ...c.pagos.map(x => linhaS(x, false)), ...c.quitados.map(linhaL)].join(""))}
      <p class="muted fin-nota"><b>Mandou um Pix?</b> Lance em <b>+ Adiantamento</b>: ele abate do que você deve. <b>Reembolso</b>: algo que ela pagou e você devolve (Uber, ração, remédio). <b>Acertar</b>: fecha a conta de uma vez, juntando os cuidados que terminaram com os Pix lançados. <b>Paguei à parte</b>: só para um cuidado pago com um Pix que você <b>não</b> lançou como adiantamento (senão o pagamento conta duas vezes). <b>Apagar</b>: tira um lançamento feito por engano ou repetido. Nada disso tem a ver com o pet ir embora: isso o painel vê sozinho pela data.</p>`;
  }
  // v2.35 · lançado já pago (ex.: os Pix do Pacote 1): agrupa pelo começo da descrição ("Pacote 1 · Pix 25/11" → "Pacote 1")
  const periodoDatas = ds => { const o = [...ds].sort(); return o[0] === o[o.length - 1] ? `em ${U.fmt(o[0])}` : `de ${U.fmt(o[0])} a ${U.fmt(o[o.length - 1])}`; };
  function grupoAvulsos(ls, linhaL) {
    const g = {}; ls.forEach(l => { const k = String(l.descricao || "Pago à parte").split(" · ")[0]; (g[k] = g[k] || []).push(l); });
    return Object.entries(g).map(([k, xs]) => { const ds = xs.map(l => l.data).sort(), tot = xs.reduce((a, l) => a + Number(l.valor), 0);
      return xs.length === 1 ? linhaL(xs[0]) : `<details class="rep-grupo"><summary><span>Pago à parte · ${U.esc(k)}<small>${U.plural(xs.length, "Pix", "Pix")} ${periodoDatas(ds)}</small></span><b>+ ${U.brl2(tot)}</b></summary><div class="list">${xs.sort((a, b) => a.data.localeCompare(b.data)).map(linhaL).join("")}</div></details>`; });
  }
  // v2.33 · Por mês: quantos pets ela cuidou, quanto ganhou e quanto recebeu de você, mês a mês
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const nomeMes = ym => { const [a, m] = ym.split("-"); return `${MESES[Number(m) - 1].replace(/^./, x => x.toUpperCase())} de ${a}`; };
  const contaPets = ps => { const n = { cao: 0, gato: 0, outro: 0 }; ps.forEach(p => n[p.especie === "gato" ? "gato" : p.especie && p.especie !== "cao" ? "outro" : "cao"]++);
    const partes = [n.cao && U.plural(n.cao, "cachorro", "cachorros"), n.gato && U.plural(n.gato, "gato", "gatos"), n.outro && U.plural(n.outro, "outro pet", "outros pets")].filter(Boolean);
    return partes.join(" e ") || "nenhum pet"; };
  function porMes(c, nomeServ) {
    const hoje = U.today();
    const h = db.historicoPessoa(reps.filter(p => p.cuidador_email === c.e).map(p => ({ p, v: db.valorRepasse(p) })), lancs.filter(l => l.cuidador_email === c.e), hoje);
    if (!h.meses.length) return `<div class="empty">Ainda não tem cuidados nem Pix de ${U.esc(c.nome)}.</div>`;
    const t = h.tot;
    const kpis = `<div class="panel rh-resumo"><h3 style="margin:0 0 8px">${U.esc(c.nome)} · desde o início</h3><div class="rh-kpis">
      <div><small>Pets que cuidou</small><b>${t.pets.length}</b><span>${contaPets(t.pets)}</span></div>
      <div><small>Cuidados</small><b>${t.cuidados}</b><span>contando os que estão acontecendo</span></div>
      <div><small>Ela ganhou</small><b>${U.brl2(t.ganhou + t.avulso)}</b><span>${t.avulso ? `com ${U.brl2(t.avulso)} pagos à parte` : "cuidados que terminaram"}${t.previsto ? ` · + ${U.brl2(t.previsto)} dos próximos` : ""}</span></div>
      <div><small>Recebeu de você</small><b>${U.brl2(t.recebeu)}</b><span>${U.plural(t.nPix, "pagamento", "pagamentos")}</span></div></div></div>`;
    const cartao = m => {
      const pets = Object.values(m.pets), saldo = m.saldoFim;
      const linhas = m.cuidados.sort((a, b) => a.fim.localeCompare(b.fim)).map(x => `<a class="item" href="#/proposta/${x.p.id}"><div class="main"><div class="t">${nomeServ(x.p)}</div>
          <div class="s">${U.svcPill(x.p.servico)} ${U.esc(U.periodo(x.p.data_inicio, x.p.data_fim))}</div></div>
          <div class="r"><div class="v">${U.brl2(x.v)}</div><small class="muted">${x.feito ? "terminou" : "previsto"}</small></div></a>`).join("");
      return `<div class="panel rh-mes" data-ym="${m.ym}"><h3>${nomeMes(m.ym)}${m.atual ? " <small>até hoje</small>" : m.futuro ? " <small>previsto</small>" : ""}</h3>
        <p class="muted rh-pets">${m.cuidados.length ? `${U.plural(m.cuidados.length, "cuidado", "cuidados")} · ${contaPets(pets)}${pets.length ? `: ${pets.map(p => U.esc(p.rotulo || p.nome)).join(", ")}` : ""}` : "Sem cuidados terminando neste mês"}</p>
        <table class="rep-tab"><tbody>
          ${m.ganhou ? `<tr><th>Ela ganhou <small>cuidados que terminaram</small></th><td>${U.brl2(m.ganhou)}</td></tr>` : ""}
          ${m.previsto ? `<tr><th>${m.futuro ? "Vai ganhar" : "Ainda vai ganhar"} <small>${m.futuro ? "cuidados que terminam neste mês" : "terminam ainda este mês"}</small></th><td>${U.brl2(m.previsto)}</td></tr>` : ""}
          ${m.reemb ? `<tr><th>Reembolsos <small>o que ela pagou</small></th><td>${U.brl2(m.reemb)}</td></tr>` : ""}
          ${m.avulso ? `<tr><th>Pago à parte <small>${U.esc(Object.entries(m.avulsos.reduce((g, l) => { const k = String(l.descricao || "lançado já pago").split(" · ")[0]; g[k] = (g[k] || 0) + 1; return g; }, {})).map(([k, n]) => n > 1 ? `${k} (${n} Pix)` : k).join("; "))}</small></th><td>${U.brl2(m.avulso)}</td></tr>` : ""}
          ${m.recebeu ? `<tr><th>Recebeu de você <small>${U.plural(m.nPix, "pagamento", "pagamentos")}</small></th><td class="neg">− ${U.brl2(m.recebeu)}</td></tr>` : ""}
          ${saldo != null ? `<tr class="tot"><th>${m.atual ? "Até hoje" : "No fim do mês"}</th><td>${saldo > 0.004 ? `falta ${U.brl2(saldo)}` : saldo < -0.004 ? `adiantado ${U.brl2(-saldo)}` : "em dia"}</td></tr>` : ""}
        </tbody></table>
        ${linhas ? `<details class="rh-det"><summary>Ver os cuidados</summary><div class="list">${linhas}</div></details>` : ""}</div>`;
    };
    return `${kpis}<h2 class="sec">Mês a mês</h2>${h.meses.map(cartao).join("")}
      <p class="muted fin-nota">Cada cuidado conta no mês em que termina (uma hospedagem de 21/12 a 08/01 entra em janeiro). <b>Recebeu de você</b> soma os Pix lançados como adiantamento, os acertos e o que foi pago à parte. <b>No fim do mês</b> é o acumulado até ali: quanto faltava pagar ou quanto você tinha adiantado.</p>`;
  }
  // v2.32 · quando pagar: cada cuidado entra na conta no dia em que termina; o que já foi adiantado vai abatendo
  function quandoPagar(c, nomeServ) {
    if (!c.futuros.length) return "";
    const datas = {}; c.futuros.forEach(x => { const d = x.p.data_fim || x.p.data_inicio; (datas[d] = datas[d] || []).push(x); });
    let acum = c.saldo; const linhas = [];
    const agora = Math.max(0, acum);
    linhas.push(`<tr><th>Agora <small>${c.saldo < 0 ? `crédito de ${U.brl2(-c.saldo)}` : "o que já terminou"}</small></th><td>${U.brl2(agora)}</td></tr>`);
    Object.keys(datas).sort().forEach(d => {
      const v = datas[d].reduce((a, x) => a + x.v, 0); const antes = Math.max(0, acum); acum = Math.round((acum + v) * 100) / 100;
      const mandar = Math.round((Math.max(0, acum) - antes) * 100) / 100, coberto = Math.round((v - mandar) * 100) / 100;
      linhas.push(`<tr><th>${U.fmt(d)} <small>fim de ${datas[d].map(x => nomeServ(x.p)).join(", ")}${coberto > 0.004 ? ` · ${U.brl2(coberto)} já coberto pelo adiantado` : ""}</small></th><td>+ ${U.brl2(mandar)}</td></tr>`);
    });
    return `<div class="rep-quando"><h4>Quando pagar</h4><table class="rep-tab"><tbody>${linhas.join("")}
      <tr class="tot"><th>Total até ${U.fmt(Object.keys(datas).sort().pop())}</th><td>${U.brl2(Math.max(0, acum))}</td></tr></tbody></table></div>`;
  }
  async function confirmarAParte(c) {
    const temPix = c && c.tAdiant > 0;
    return U.confirmDialog(temPix
      ? `Você já lançou ${U.brl2(c.tAdiant)} em Pix para ${c.nome}. Se este cuidado foi pago com eles, use Acertar (senão conta duas vezes). Marcar como pago à parte mesmo assim?`
      : "Marcar como pago à parte? Use só para um Pix que você não lançou como adiantamento.", { ok: "Paguei à parte" });
  }
  function novoLancamento(email, tipo) {
    const m = U.modal(`<h3>${tipo === "reembolso" ? "Reembolso" : "Adiantamento"} · ${U.esc(nomeCuid(email))}</h3>
      <p class="muted" style="margin-top:0">${tipo === "reembolso" ? "Algo que ela pagou e você vai devolver. Soma no que você deve." : "Dinheiro que você já mandou. Abate do que você deve."}</p>
      <label class="f"><span>Valor (R$)</span><input id="lValor" type="text" inputmode="decimal" placeholder="0,00"></label>
      <label class="f"><span>O que foi</span><input id="lDesc" type="text" maxlength="120" placeholder="${tipo === "reembolso" ? "Uber ida e volta, ração…" : "Pix adiantado"}"></label>
      <label class="f"><span>Data</span><input id="lData" type="date" value="${U.today()}"></label>
      <div class="acts"><button class="btn primary" data-ok>Salvar</button><button class="btn soft" data-close>Cancelar</button></div>`);
    m.el.querySelector("#lValor").focus();
    m.el.querySelector("[data-ok]").addEventListener("click", async ev => {
      const v = Number(String(m.el.querySelector("#lValor").value).replace(/\./g, "").replace(",", "."));
      if (!(v > 0)) { U.toast("Coloque o valor."); return; }
      ev.target.disabled = true;
      try { await db.addLancamento({ cuidador_email: email, tipo, valor: Math.round(v * 100) / 100, descricao: m.el.querySelector("#lDesc").value.trim(), data: m.el.querySelector("#lData").value || U.today() });
        m.close(); U.toast(tipo === "reembolso" ? "Reembolso lançado" : "Adiantamento lançado"); await carregarRepasses(); pintar(); }
      catch { ev.target.disabled = false; U.toast("Não consegui salvar."); }
    });
  }
  async function acertar(email) {
    const c = contas().find(x => x.e === email); if (!c) return;
    const sobra = c.saldo < 0 ? Math.abs(c.saldo) : 0;
    const msg = c.saldo > 0 ? `Mandou ${U.brl2(c.saldo)} para ${c.nome}? Os cuidados já feitos, reembolsos e adiantamentos da conta ganham baixa hoje.`
      : `Dar baixa em tudo da conta de ${c.nome}? ${sobra ? `Os ${U.brl2(sobra)} adiantados a mais continuam como crédito.` : ""}`;
    if (!(await U.confirmDialog(msg, { ok: "Dar baixa" }))) return;
    try { await db.acertarPessoa(email, { repasseIds: c.feitos.map(x => x.p.id), lancIds: [...c.reemb, ...c.adiant].map(l => l.id), sobra, pago: Math.max(0, c.saldo) }, U.today());
      U.toast("Conta acertada"); await carregarRepasses(); pintar(); }
    catch { U.toast("Não consegui salvar."); await carregarRepasses(); pintar(); }
  }

  const onClick = async e => {
    const pe = e.target.closest("[data-pessoa]"); if (pe) { sessionStorage.setItem("petlar_rep_pessoa", pe.dataset.pessoa); pintar(); return; }
    const vi = e.target.closest("[data-vista]"); if (vi) { sessionStorage.setItem("petlar_rep_vista", vi.dataset.vista); pintar(); return; }
    const nv = e.target.closest("[data-novo]"); if (nv) { novoLancamento(nv.dataset.pessoaL, nv.dataset.novo); return; }
    const ac = e.target.closest("[data-acertar]"); if (ac) { acertar(ac.dataset.acertar); return; }
    const lc = e.target.closest("[data-lanc]");
    if (lc) { const ac2 = lc.dataset.acao;
      if (ac2 === "apagar" && !(await U.confirmDialog("Apagar este lançamento?", { ok: "Apagar", danger: true }))) return;
      lc.disabled = true;
      try { if (ac2 === "apagar") await db.delLancamento(lc.dataset.lanc); else await db.quitarLancamento(lc.dataset.lanc, ac2 === "quitar" ? U.today() : null);
        U.toast(ac2 === "apagar" ? "Apagado" : ac2 === "quitar" ? "Marcado" : "Desfeito"); await carregarRepasses(); pintar(); }
      catch { lc.disabled = false; U.toast("Não consegui salvar."); } return; }
    const rp = e.target.closest("[data-rep]");
    if (rp && rp.dataset.acao === "pagar") { const c = contas().find(x => [...x.feitos, ...x.futuros].some(s => s.p.id === rp.dataset.rep));
      if (!(await confirmarAParte(c))) return; }
    if (rp) { rp.disabled = true; try { const x = contas().flatMap(c => [...c.feitos, ...c.futuros, ...c.pagos]).find(s => s.p.id === rp.dataset.rep);
        if (rp.dataset.acao === "pagar") await db.pagarAParte(x.p, x.v, U.today()); else await db.desfazerPago(rp.dataset.rep); U.toast(rp.dataset.acao === "pagar" ? "Marcado como pago à parte" : "Desfeito"); await carregarRepasses(); pintar(); } catch { rp.disabled = false; U.toast("Não consegui salvar."); } return; }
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
