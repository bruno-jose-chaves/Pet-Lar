// Agenda do mês: serviços confirmados, capacidade de hospedagem e conflitos.
// v2.13: no celular cada dia mostra ícone + número por tipo (casa = hospedagem, pegada = visitas, gota = banho),
// e há a visão "Lista" (dia a dia, só os dias com serviço).
import * as U from "../ui.js";
import * as db from "../db.js";
import * as F from "../filtros.js";
import * as A from "../acoes.js";
import { ic } from "../icones.js";

const DOW = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export async function mount(root) {
  const now = new Date(); let ano = now.getFullYear(), mes = now.getMonth(); let sel = U.today();
  const set = await db.getSettings().catch(() => ({ capacidade_hospedagem: 3 }));
  const cap = set.capacidade_hospedagem || 3;
  root.innerHTML = `<h1 class="pg">Agenda</h1>
    <div class="cal-head"><button class="btn soft small" id="prev" aria-label="Mês anterior">‹</button><b id="mesNome"></b><button class="btn soft small" id="hojeB">Hoje</button><button class="btn soft small" id="next" aria-label="Próximo mês">›</button></div>
    <div class="cal-bar"><div class="chips" id="modo" role="tablist"><button class="chip" data-m="mes" role="tab">Mês</button><button class="chip" data-m="lista" role="tab">Lista</button></div><div id="fbar"></div></div>
    <div class="chips chips-quem hide" id="fQuem" aria-label="Agenda de quem"></div>
    <div id="alerta"></div>
    <div class="legend cal-leg"><span class="lg hosp">${ic("casa")} Hospedagem</span><span class="lg vis">${ic("passeio")} Visitas</span><span class="lg banho">${ic("banho")} Banho</span><span class="lg conf">Dia acima do limite (${cap} por casa)</span></div>
    <div id="cal" class="cal"></div><div id="lista" class="cal-lista"></div>
    <div id="selBox"><h2 class="sec" id="selT"></h2><div id="selL"></div></div>`;
  let modo = localStorage.getItem("petlar_agenda_modo") || "mes";
  let props = [], fotos = {}, nomes = {};
  // v2.25 · agenda de quem: todos, só a Larissa (ninguém escalado) ou cada pessoa da equipe
  let quem = localStorage.getItem("petlar_agenda_quem") || "";
  const ehDe = p => quem === "" || (quem === "lar" ? !p.cuidador_email : p.cuidador_email === quem);
  A.nomesQuem().then(n => { nomes = n; if (props.length) { pintarQuem(); render(); } }).catch(() => {});
  function pintarQuem() {
    const pessoas = [...new Set([...Object.keys(nomes).filter(e => props.some(p => p.cuidador_email === e)), ...props.map(p => p.cuidador_email).filter(Boolean)])];
    const ops = [["", "Todos"], ["lar", "Larissa"], ...pessoas.map(e => [e, A.nomeQuem(e, nomes)])];
    if (quem && !ops.some(([k]) => k === quem)) ops.push([quem, A.nomeQuem(quem, nomes)]);
    const el = U.$("#fQuem", root); el.innerHTML = ops.map(([k, t]) => `<button class="chip ${k === quem ? "on" : ""}" data-quem="${U.esc(k)}">${U.esc(t)}</button>`).join("");
    el.classList.toggle("hide", !pessoas.length && !quem);
  }
  const filtros = F.criar(U.$("#fbar", root), { chave: "agenda", aoMudar: () => render(), campos: [
    { k: "servicos", rotulo: "Serviço", tipo: "opcoes", opcoes: Object.entries(U.SERVICOS) },
    { k: "especie", rotulo: "Espécie", tipo: "opcoes", opcoes: [["cao", "Cão"], ["gato", "Gato"], ["outro", "Exótico"]] },
    { k: "tutor", rotulo: "Tutor ou pet", tipo: "texto", dica: "Parte do nome" },
  ] });
  const passa = p => { const v = filtros.valores; const pets = (p.proposta_pets || []).map(x => x.pets).filter(Boolean);
    if (!ehDe(p)) return false;
    if (v.servicos?.length && !v.servicos.includes(p.servico)) return false;
    if (v.especie?.length && !pets.some(x => v.especie.includes(x.especie))) return false;
    if (v.tutor && !U.casa(v.tutor, p.tutor_nome, ...pets.map(x => x.nome))) return false;
    return true; };
  const nPets = p => Math.max(1, (p.proposta_pets || []).length);
  const nomesPet = p => (p.proposta_pets || []).map(x => x.pets?.nome).filter(Boolean).join(", ") || p.tutor_nome || "Pet";
  const doDiaTodos = d => props.filter(p => p.data_inicio <= d && (p.data_fim || p.data_inicio) >= d);
  const doDia = d => doDiaTodos(d).filter(passa); // o que aparece (com filtros)
  const tipo = p => p.servico === "hosp" ? "hosp" : p.servico === "banho" ? "banho" : "vis";
  const ICT = { hosp: "casa", vis: "passeio", banho: "banho" }, NOME = { hosp: ["hospedado", "hospedados"], vis: ["visita", "visitas"], banho: ["banho", "banhos"] };
  const contar = evs => { const c = { hosp: 0, vis: 0, banho: 0 }; evs.forEach(p => c[tipo(p)] += tipo(p) === "hosp" ? nPets(p) : 1); return c; };
  const resumoDia = c => ["hosp", "vis", "banho"].filter(k => c[k]).map(k => `${c[k]} ${NOME[k][c[k] > 1 ? 1 : 0]}`).join(" · ");
  // v2.31 · o limite vale para cada casa: a da Larissa (hospedagem sem ninguém escalado) e a de cada ajudante.
  // Com "Todos", o dia acende se qualquer casa passar; com uma pessoa escolhida, só a casa dela conta.
  const casaDe = p => p.cuidador_email || "lar";
  const nomeCasa = k => k === "lar" ? "Larissa" : A.nomeQuem(k, nomes);
  const casasDia = d => { const c = {}; doDiaTodos(d).filter(p => p.servico === "hosp").forEach(p => { c[casaDe(p)] = (c[casaDe(p)] || 0) + nPets(p); }); return c; };
  const lotadas = d => Object.entries(casasDia(d)).filter(([k, n]) => n > cap && (quem === "" || k === quem));

  async function load() {
    const ini = U.iso(new Date(ano, mes, 1)), fim = U.iso(new Date(ano, mes + 1, 0));
    U.$("#mesNome", root).textContent = new Date(ano, mes, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, c => c.toUpperCase());
    U.$("#cal", root).innerHTML = `<div class="sk" style="grid-column:1/-1;height:360px"></div>`;
    props = await db.propostasPeriodo(ini, U.addDays(fim, 35)).catch(() => []); // + 35 dias: começo do mês seguinte e a Lista
    fotos = await db.fotoUrls(props.flatMap(p => (p.proposta_pets || []).map(x => x.pets?.foto_path))).catch(() => ({}));
    pintarQuem(); render();
  }
  function render() {
    const first = new Date(ano, mes, 1); const start = new Date(ano, mes, 1 - first.getDay());
    const hoje = U.today(); const conflitos = [];
    let html = DOW.map(d => `<div class="dow">${d}</div>`).join("");
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i); const ds = U.iso(d);
      if (i >= 35 && d.getMonth() !== mes) break;
      const evs = doDia(ds); const lot = lotadas(ds); const conf = lot.length > 0;
      if (conf && d.getMonth() === mes) conflitos.push([ds, lot]);
      html += `<div class="day ${d.getMonth() !== mes ? "out" : ""} ${ds === hoje ? "today" : ""} ${ds === sel ? "sel" : ""} ${conf ? "conf" : ""}" data-d="${ds}">
        <span class="n">${d.getDate()}</span>
        <span class="badges" aria-label="${U.esc(resumoDia(contar(evs)) || "livre")}">${(c => ["hosp", "vis", "banho"].filter(k => c[k]).map(k => `<span class="bd ${k}">${ic(ICT[k])}${c[k]}</span>`).join(""))(contar(evs))}</span>
        <span class="evs">${evs.slice(0, 3).map(p => `<span class="ev ${tipo(p)}${p.data_inicio === ds ? " ini" : ""}${(p.data_fim || p.data_inicio) === ds ? " fim" : ""}">${U.esc(nomesPet(p))}</span>`).join("")}${evs.length > 3 ? `<span class="more-ev">+${evs.length - 3}</span>` : ""}</span></div>`;
    }
    U.$("#cal", root).innerHTML = html;
    aplicarModo();
    U.$("#alerta", root).innerHTML = conflitos.length ? `<div class="warn" style="margin-bottom:10px">${ic("alerta")} Mais hóspedes que o limite (${cap} por casa) em: <b>${conflitos.map(([d, lot]) => `${U.fmt(d)} (${lot.map(([k, n]) => `${U.esc(nomeCasa(k))}: ${n}`).join(", ")})`).join(" · ")}</b>. Confira se dá conta ou ajuste o limite em Configurações.</div>` : "";
    renderSel();
  }
  function itemHtml(p, dia) {
    const pets = (p.proposta_pets || []).map(x => x.pets).filter(Boolean); const fp = pets.find(x => x.foto_path && fotos[x.foto_path]);
    const fim = p.data_fim || p.data_inicio;
    const marco = p.servico === "hosp" ? (p.data_inicio === dia ? "chega" : fim === dia ? "vai embora" : "hospedado") : p.data_inicio === dia && fim !== dia ? "1º dia" : fim === dia && p.data_inicio !== dia ? "último dia" : "";
    return `<a class="item svc-${tipo(p)}" href="#/proposta/${p.id}"><div class="av">${fp ? `<img src="${fotos[fp.foto_path]}" alt="" loading="lazy">` : U.petAv(pets[0]?.especie)}</div>
      <div class="main"><div class="t">${U.esc(nomesPet(p))}</div><div class="s">${U.svcPill(p.servico)} ${A.chipQuem(p, nomes, true)} ${U.esc(U.periodo(p.data_inicio, p.data_fim))} · ${U.esc(p.tutor_nome || "")}</div></div>
      <div class="r">${marco ? `<span class="pill marco-${tipo(p)}">${marco}</span>` : ""}</div></a>`;
  }
  function renderLista() {
    const ini = U.iso(new Date(ano, mes, 1)), fimMes = U.iso(new Date(ano, mes + 1, 0)), hoje = U.today();
    const doHoje = ini <= hoje && hoje <= fimMes; // mês atual: de hoje até 30 dias depois; outros meses: o mês inteiro
    let html = "", d = doHoje ? hoje : ini; const fim = doHoje ? U.addDays(hoje, 30) : fimMes;
    while (d <= fim) {
      const evs = doDia(d);
      if (evs.length) html += `<section class="ld ${d === hoje ? "hoje" : ""} ${lotadas(d).length ? "conf" : ""}"><h3><span>${U.pd(d).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "")}${d === hoje ? " · hoje" : ""}</span><small>${resumoDia(contar(evs))}</small></h3><div class="list">${evs.map(p => itemHtml(p, d)).join("")}</div></section>`;
      d = U.addDays(d, 1);
    }
    U.$("#lista", root).innerHTML = (doHoje ? `<p class="muted" style="margin:0 0 8px">Próximos 30 dias</p>` : "") + (html || `<div class="empty">Nenhum serviço confirmado ${doHoje ? "nos próximos 30 dias" : "neste mês"}.</div>`);
  }
  function aplicarModo() {
    U.$$("#modo .chip", root).forEach(c => { c.classList.toggle("on", c.dataset.m === modo); c.setAttribute("aria-selected", c.dataset.m === modo); });
    U.$("#cal", root).classList.toggle("hide", modo !== "mes"); U.$("#selBox", root).classList.toggle("hide", modo !== "mes");
    U.$(".cal-leg", root).classList.toggle("hide", modo !== "mes");
    U.$("#lista", root).classList.toggle("hide", modo !== "lista");
    if (modo === "lista") renderLista();
  }
  U.$("#fQuem", root).addEventListener("click", e => { const c = e.target.closest("[data-quem]"); if (!c) return; quem = c.dataset.quem; localStorage.setItem("petlar_agenda_quem", quem); pintarQuem(); render(); });
  U.$("#modo", root).addEventListener("click", e => { const c = e.target.closest("[data-m]"); if (!c) return; modo = c.dataset.m; localStorage.setItem("petlar_agenda_modo", modo); aplicarModo(); });
  function renderSel() {
    const evs = doDia(sel);
    U.$("#selT", root).innerHTML = `${U.pd(sel).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })} <span class="count">${evs.length}</span>`;
    U.$("#selL", root).innerHTML = evs.length ? `<p class="sel-res">${resumoDia(contar(evs))}</p><div class="list">${evs.map(p => itemHtml(p, sel)).join("")}</div>` : `<div class="empty">Nada confirmado neste dia.</div>`;
  }
  U.$("#cal", root).addEventListener("click", e => { const d = e.target.closest("[data-d]"); if (!d) return; sel = d.dataset.d; U.$$(".day", root).forEach(x => x.classList.toggle("sel", x.dataset.d === sel)); renderSel(); });
  U.$("#prev", root).onclick = () => { mes--; if (mes < 0) { mes = 11; ano--; } load(); };
  U.$("#next", root).onclick = () => { mes++; if (mes > 11) { mes = 0; ano++; } load(); };
  U.$("#hojeB", root).onclick = () => { ano = now.getFullYear(); mes = now.getMonth(); sel = U.today(); load(); };
  load();
}
