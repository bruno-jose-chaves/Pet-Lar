// v2.25 · Propostas › Aceitas: o que está acontecendo agora, o que vem por aí e o que já terminou,
// com etiqueta de quem cuida e filtro por pessoa (Larissa ou alguém da equipe).
import * as U from "../ui.js";
import * as db from "../db.js";
import * as A from "../acoes.js";
import { ic } from "../icones.js";

const QUANDO = [["agora", "Acontecendo agora"], ["proximas", "Próximas"], ["terminadas", "Terminadas"], ["todas", "Todas"]];

export async function mount(root) {
  let quando = sessionStorage.getItem("petlar_aceitas_quando") || "agora";
  let quem = sessionStorage.getItem("petlar_aceitas_quem") || "";
  root.innerHTML = `<h1 class="pg">Propostas</h1>${U.secoes(A.SEC_PROP, "aceitas")}
    <div class="toolbar"><div class="grow search"><input type="text" id="q" aria-label="Buscar por tutor, pet, telefone ou número" placeholder="Tutor, pet, telefone ou número" autocomplete="off"></div></div>
    <a class="pend-card fx-entrada" href="#/fichas"><span class="fx-ico">${ic("pets")}</span><span><b>Completar as fichas dos pets</b><small>Um pet por vez: foto, alimentação, remédios, comportamento</small></span></a>
    <div class="chips" id="fQuando" role="tablist" aria-label="Quando">${QUANDO.map(([k, t]) => `<button class="chip" data-q="${k}" role="tab">${t}<b class="ch-n"></b></button>`).join("")}</div>
    <div class="chips chips-quem" id="fQuem" aria-label="Quem cuida"></div>
    <div id="lista">${U.skeleton(4)}</div>
    <a class="btn primary fab" href="#/proposta/nova">+ Nova proposta</a>`;
  A.contarSecoesProp(root);
  let props = [], nomes = {}, busca = "";
  try { [props, nomes] = await Promise.all([db.propostasAceitas(), A.nomesQuem()]); }
  catch { U.$("#lista", root).innerHTML = `<div class="empty">Não consegui carregar. Confira a internet.</div>`; return; }
  const hoje = U.today(), fim = p => p.data_fim || p.data_inicio || "";
  const fase = p => !p.data_inicio ? "todas" : p.data_inicio > hoje ? "proximas" : fim(p) < hoje ? "terminadas" : "agora";
  const pets = p => (p.proposta_pets || []).map(x => x.pets?.nome).filter(Boolean).join(", ");
  // pessoas: Larissa + quem aparece nas aceitas + quem está cadastrado como "Quem cuida"
  const pessoas = [...new Set(props.map(p => p.cuidador_email).filter(Boolean).concat(Object.keys(nomes).filter(e => props.some(p => p.cuidador_email === e))))];
  const ehDe = p => quem === "" || (quem === "lar" ? !p.cuidador_email : p.cuidador_email === quem);
  if (quem && quem !== "lar" && !pessoas.includes(quem)) quem = "";

  const marco = p => {
    const f = fim(p);
    if (fase(p) === "agora") {
      if (p.data_inicio === hoje && f === hoje) return "hoje";
      if (p.data_inicio === hoje) return p.servico === "hosp" ? "chega hoje" : "começa hoje";
      if (f === hoje) return p.servico === "hosp" ? "vai embora hoje" : "último dia";
      const tot = Math.round((U.pd(f) - U.pd(p.data_inicio)) / 864e5) + 1, n = Math.round((U.pd(hoje) - U.pd(p.data_inicio)) / 864e5) + 1;
      return `dia ${n} de ${tot}`;
    }
    if (fase(p) === "proximas") { const n = Math.round((U.pd(p.data_inicio) - U.pd(hoje)) / 864e5); return n === 1 ? "começa amanhã" : `em ${n} dias`; }
    if (fase(p) === "terminadas") return `terminou ${U.fmt(f)}`;
    return "";
  };
  const linha = p => `<a class="item" href="#/proposta/${p.id}">
    <div class="main"><div class="t">${U.esc(p.tutor_nome || "Sem tutor")}${pets(p) ? ` <span class="muted" style="font-weight:400">· ${U.esc(pets(p))}</span>` : ""}</div>
      <div class="s" style="white-space:normal">${U.svcPill(p.servico)} ${A.chipQuem(p, nomes, true)} ${U.esc(U.periodo(p.data_inicio, p.data_fim) || "sem data")} · ${U.esc(p.numero || "")}</div></div>
    <div class="r"><div class="v">${U.brl(p.valor_total)}</div>${marco(p) ? `<small class="muted">${marco(p)}</small>` : ""}</div></a>`;

  function pintar() {
    const base = props.filter(ehDe).filter(p => !busca || U.casa(busca, p.tutor_nome, pets(p), p.numero, p.tutores?.whatsapp));
    const cont = Object.fromEntries(QUANDO.map(([k]) => [k, k === "todas" ? base.length : base.filter(p => fase(p) === k).length]));
    U.$$("#fQuando .chip", root).forEach(c => { c.classList.toggle("on", c.dataset.q === quando); c.setAttribute("aria-selected", c.dataset.q === quando); c.querySelector(".ch-n").textContent = cont[c.dataset.q] ? ` ${cont[c.dataset.q]}` : ""; });
    U.$("#fQuem", root).innerHTML = [["", "Todos"], ["lar", "Larissa"], ...pessoas.map(e => [e, A.nomeQuem(e, nomes)])]
      .map(([k, t]) => `<button class="chip ${k === quem ? "on" : ""}" data-p="${U.esc(k)}">${U.esc(t)}</button>`).join("");
    U.$("#fQuem", root).classList.toggle("hide", !pessoas.length);
    let l = quando === "todas" ? base : base.filter(p => fase(p) === quando);
    if (quando === "terminadas" || quando === "todas") l = [...l].sort((a, b) => fim(b).localeCompare(fim(a)));
    const vazio = { agora: "Nenhum serviço acontecendo hoje.", proximas: "Nenhum serviço marcado para os próximos dias.", terminadas: "Nenhum serviço terminado ainda.", todas: "Nenhuma proposta aceita." }[quando];
    U.$("#lista", root).innerHTML = l.length ? `<div class="list">${l.slice(0, 200).map(linha).join("")}</div>${l.length > 200 ? `<p class="muted">Mostrando as 200 primeiras. Use a busca para achar as outras.</p>` : ""}`
      : `<div class="empty">${vazio}${quem ? `<br><button class="btn soft small" data-p="">Ver de todos</button>` : ""}</div>`;
  }
  root.addEventListener("click", e => {
    const q = e.target.closest("[data-q]"); if (q) { quando = q.dataset.q; sessionStorage.setItem("petlar_aceitas_quando", quando); pintar(); return; }
    const p = e.target.closest("[data-p]"); if (p) { quem = p.dataset.p; sessionStorage.setItem("petlar_aceitas_quem", quem); pintar(); }
  });
  let t; U.$("#q", root).addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => { busca = e.target.value.trim().toLowerCase(); pintar(); }, 200); });
  pintar();
}
