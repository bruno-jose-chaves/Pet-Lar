// Tela inicial: números do dia, quem está com a Lari hoje, próximos e follow-ups
import * as U from "../ui.js";
import * as db from "../db.js";
import { gestao, admin } from "../perfil.js";
import * as A from "../acoes.js";
import { ic } from "../icones.js";
import { resumoEnviadoEm } from "./diario.js";
import { DIARIO_ATIVO } from "../config.js";

export function itemProposta(p, fotos = {}, extra = "") {
  const pets = (p.proposta_pets || []).map(x => x.pets).filter(Boolean);
  const f = pets.find(x => x.foto_path && fotos[x.foto_path]);
  const nomes = pets.map(x => x.nome).filter(Boolean).join(", ");
  return `<a class="item" href="#/proposta/${p.id}">
    <div class="av">${f ? `<img src="${fotos[f.foto_path]}" alt="" loading="lazy">` : U.petAv(pets[0]?.especie)}</div>
    <div class="main"><div class="t">${U.esc(nomes || p.tutor_nome || "Sem nome")}</div>
      <div class="s">${U.svcPill(p.servico)} ${U.esc(U.periodo(p.data_inicio, p.data_fim))}${p.tutor_nome ? " · " + U.esc(p.tutor_nome) : ""}</div></div>
    <div class="r">${extra}</div></a>`;
}

// v2.18 · cartão do atendimento de hoje: o botão grande leva direto para a visita (diário)
function cardVisita(p, fotos, r, svc, hoje, tarde) {
  if (!DIARIO_ATIVO) return cardSimples(p, fotos, svc);
  const pets = (p.proposta_pets || []).map(x => x.pets).filter(Boolean);
  const nomes = pets.map(x => x.nome).filter(Boolean).join(" e ") || p.tutor_nome || "Sem nome";
  const env = resumoEnviadoEm(p.id, hoje), n = r?.n || 0, tutor1 = (p.tutor_nome || "").split(" ")[0];
  const st = env ? `${ic("check")} Resumo enviado às ${new Date(env).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
    : n ? `${n} ${n > 1 ? "coisas marcadas" : "coisa marcada"}${r.fotos ? ` · ${r.fotos} foto${r.fotos > 1 ? "s" : ""}` : ""} · falta avisar ${U.esc(tutor1 || "o tutor")}`
    : "Nada marcado ainda";
  const acao = env ? "Abrir o dia" : n ? "Continuar e avisar" : p.servico === "hosp" ? "Registrar o dia" : "Começar visita";
  return `<div class="vis-card${!env && tarde ? " pendente" : ""}${env ? " ok" : ""}">
    <a class="vis-card-top" href="#/proposta/${p.id}">
      <span class="vis-card-avs">${pets.slice(0, 3).map(x => `<span class="vis-av">${x.foto_path && fotos[x.foto_path] ? `<img src="${fotos[x.foto_path]}" alt="" loading="lazy">` : ic(U.iconePet(x))}</span>`).join("") || `<span class="vis-av">${U.PAW}</span>`}</span>
      <span class="vis-card-t"><b>${U.esc(nomes)}</b><small>${U.svcPill(p.servico)} ${U.esc(svc)}${p.tutor_nome ? " · " + U.esc(p.tutor_nome) : ""}</small></span></a>
    <p class="vis-card-st">${st}</p>
    <a class="btn ${env ? "soft" : "primary"} vis-card-b" href="#/diario/${p.id}">${ic(env ? "diario" : "check")} ${acao}</a></div>`;
}

// v2.27: sem o relatório de visita, o cartão de hoje só mostra quem é e abre o serviço
let NOMES = {}; // v2.30: nomes de quem cuida, para a etiqueta no cartão
function cardSimples(p, fotos, svc) {
  const pets = (p.proposta_pets || []).map(x => x.pets).filter(Boolean);
  const nomes = pets.map(x => x.nome).filter(Boolean).join(" e ") || p.tutor_nome || "Sem nome";
  return `<div class="vis-card"><a class="vis-card-top" href="#/proposta/${p.id}">
      <span class="vis-card-avs">${pets.slice(0, 3).map(x => `<span class="vis-av">${x.foto_path && fotos[x.foto_path] ? `<img src="${fotos[x.foto_path]}" alt="" loading="lazy">` : ic(U.iconePet(x))}</span>`).join("") || `<span class="vis-av">${U.PAW}</span>`}
      <span class="vis-card-t"><b>${U.esc(nomes)}</b><small>${U.svcPill(p.servico)} ${p.cuidador_email ? A.chipQuem(p, NOMES) + " " : ""}${U.esc(svc)}${p.tutor_nome ? " · " + U.esc(p.tutor_nome) : ""}</small></span></a></div>`;
}

export async function mount(root) {
  const hoje = U.today();
  const g = gestao();
  const h = new Date().getHours(); const saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  root.innerHTML = `<h1 class="pg">${saud}!</h1>
    <h2 class="sec">Hoje · ${U.fmtY(hoje)} <span class="count" id="cHoje"></span></h2><div id="hoje">${U.skeleton(2)}</div>
    ${g ? `<div class="kpis kpis-2" id="kpis">${'<div class="sk sk-kpi"></div>'.repeat(2)}</div>` : ""}
    <div id="anivs"></div>
    ${g ? `<div id="fu"></div><div id="pend"></div>` : ""}
    <h2 class="sec">Próximos 7 dias <span class="count" id="cProx"></span></h2><div id="prox">${U.skeleton(2)}</div>
    ${g ? `<a class="btn primary fab" href="#/proposta/nova">+ Nova proposta</a>` : ""}`;

  const set = await db.getSettings().catch(() => ({ follow_up_dias: 2 }));
  // tudo em paralelo
  const [res, ativos, prox, fus, rec] = await Promise.all([
    db.resumo(hoje).catch(() => null), db.propostasAtivas(hoje).catch(() => []),
    db.propostasProximas(hoje, 7).catch(() => []), g ? db.propostasEnviadas().catch(() => []) : [],
    g ? db.propostasParaReconfirmar(hoje, U.addDays(hoje, 7)).catch(() => []) : [],
  ]);
  const r = res || {};
  // v2.21: saíram "Serviços hoje" e "Próximos 7 dias" (repetiam as listas desta mesma tela). Ficam só os números que não aparecem aqui.
  if (g) U.$("#kpis", root).innerHTML = `
    <a class="kpi" href="#/propostas/aguardando" id="kAguard"><span>Propostas em aberto</span><b>${r.aguardando ?? "—"}</b><small>${U.brl(r.aguardando_valor || 0)} em propostas</small></a>
    <a class="kpi" href="#/financeiro"><span>A receber</span><b>${U.brl(r.a_receber || 0)}</b><small>recebido no mês: ${U.brl(r.recebido_mes || 0)}</small></a>`;

  const paths = [...ativos, ...prox].flatMap(p => (p.proposta_pets || []).map(x => x.pets?.foto_path)).filter(Boolean);
  const fotos = await db.fotoUrls(paths).catch(() => ({}));
  const svcHoje = p => p.servico === "hosp" ? (p.data_inicio === hoje ? "chega hoje" : p.data_fim === hoje ? "vai embora hoje" : "hospedado") : p.servico === "visitas" ? "visita hoje" : p.servico === "banho" ? "banho" : "rotina";
  U.$("#cHoje", root).textContent = ativos.length;
  const reg = DIARIO_ATIVO ? await db.diarioHoje(ativos.map(p => p.id), hoje).catch(() => ({})) : {};
  const tarde = new Date().getHours() >= 17;
  if (ativos.some(p => p.cuidador_email)) NOMES = await A.nomesQuem().catch(() => ({}));
  U.$("#hoje", root).innerHTML = ativos.length ? `<div class="vis-cards">${ativos.map(p => cardVisita(p, fotos, reg[p.id], svcHoje(p), hoje, tarde)).join("")}</div>` : `<div class="empty">Nenhum serviço hoje. Dia de descanso? 😌</div>`;
  U.$("#cProx", root).textContent = prox.length;
  // v2.21: prévia curta; a lista completa fica na Agenda (antes a mesma lista aparecia inteira nas duas telas)
  U.$("#prox", root).innerHTML = prox.length ? `<div class="list">${prox.slice(0, 4).map(p => itemProposta(p, fotos, `<b style="font-size:13px">${U.fmt(p.data_inicio)}</b>`)).join("")}</div>
    <a class="btn soft small ver-agenda" href="#/agenda" data-lista>${prox.length > 4 ? `Ver os ${prox.length} na Agenda` : "Abrir a Agenda"}</a>` : `<div class="empty">Nada confirmado para a próxima semana.</div>`;
  U.$("#prox [data-lista]", root)?.addEventListener("click", () => { try { localStorage.setItem("petlar_agenda_modo", "lista"); } catch { } });
  if (!g) return;
  const fl = A.fila(fus, rec, set);
  // "Propostas em aberto" conta só o que ainda está vivo (as paradas há mais de N dias ficam de fora)
  const vivas = fus.filter(p => p.status === "enviada" && !fl.antigas.includes(p));
  const kA = U.$("#kAguard", root);
  if (kA) kA.innerHTML = `<span>Propostas em aberto</span><b>${vivas.length}</b><small>${U.brl(vivas.reduce((a, p) => a + Number(p.valor_total || 0), 0))}${fl.antigas.length ? ` · ${fl.antigas.length} parada${fl.antigas.length > 1 ? "s" : ""}` : " em propostas"}</small>`;
  // v2.21: um atalho só para Propostas › A fazer (cobrar + serviço chegando), sem repetir a lista
  const lista = [...fl.chegando, ...fl.agora];
  const nomes = lista.slice(0, 3).map(p => (p.tutor_nome || p.numero || "").split(" ")[0]);
  U.$("#fu", root).innerHTML = lista.length ? `<a class="pend-card cobrar-card" href="#/propostas">${ic("cobrar")}<span><b>${U.plural(lista.length, "proposta pede mensagem", "propostas pedem mensagem")}</b><small>${fl.chegando.length ? `${fl.chegando.length} com serviço chegando · ` : ""}${U.esc(nomes.join(", "))}${lista.length > 3 ? ` e mais ${lista.length - 3}` : ""}</small></span>${ic("seta")}</a>` : "";
  if (admin()) { // lembrete da cópia semanal do banco
    const d = localStorage.getItem("petlar_copia_em"), dias = d ? Math.floor((Date.now() - new Date(d)) / 864e5) : null;
    if (dias === null || dias >= 7) { const el = U.$("#pend", root); el?.insertAdjacentHTML("beforebegin", `<a class="pend-card copia-card" href="#/config" data-copia>${ic("salvar")}<span><b>Fazer a cópia do banco</b><small>${dias === null ? "Ainda não foi feita neste aparelho" : `A última foi há ${dias} dias`}</small></span>${ic("seta")}</a>`);
      root.querySelector("[data-copia]")?.addEventListener("click", () => setTimeout(() => document.getElementById("cfCopia")?.scrollIntoView({ block: "start" }), 600)); }
  }
  if (g) db.pendencias().then(x => { const el = U.$("#pend", root);
    // só o que trava o trabalho: tutor sem WhatsApp, pet sem nome, proposta sem tutor ou sem data (fotos e raças ficam na própria tela)
    const T = { semWhats: ["tutor sem WhatsApp", "tutores sem WhatsApp"], semNome: ["pet sem nome", "pets sem nome"], semCliente: ["proposta sem tutor", "propostas sem tutor"], semData: ["orçamento sem data", "orçamentos sem data"] };
    const partes = db.PEND_URGENTES.filter(k => x[k].length).map(k => `${x[k].length} ${T[k][x[k].length > 1 ? 1 : 0]}`);
    if (el && partes.length) el.innerHTML = `<a class="pend-card" href="#/completar">${ic("marcado")}<span><b>Completar cadastros</b><small>${U.esc(partes.join(" · "))}</small></span>${ic("seta")}</a>`; }).catch(() => {});
  db.petsComAniversario().then(ps => {
    const prox = ps.map(p => ({ ...p, em: U.diasAteAniv(p.aniversario) })).filter(p => p.em != null && p.em <= 7).sort((a, b) => a.em - b.em);
    const el = U.$("#anivs", root); if (!el || !prox.length) return;
    el.innerHTML = `<h2 class="sec">Aniversários</h2><div class="list">${prox.map(p => `<a class="item" href="#/pet/${p.id}"><div class="av">${ic("estrela")}</div><div class="main"><div class="t">${U.esc(p.nome || "Pet")}${p.tutores?.nome ? ` <span class="muted" style="font-weight:400">· ${U.esc(p.tutores.nome)}</span>` : ""}</div>
      <div class="s">${p.em === 0 ? "<b>Hoje!</b>" : p.em === 1 ? "Amanhã" : `Em ${p.em} dias`} · ${U.esc(U.anivTexto(p.aniversario))}</div></div>
      ${p.em === 0 && p.tutores?.whatsapp ? `<span class="btn small soft" data-zap="${U.esc(U.waLink(p.tutores.whatsapp, `Oi, ${(p.tutores.nome || "").split(" ")[0]}! Hoje é aniversário ${/a$/i.test(p.nome || "") ? "da" : "do"} ${p.nome}! Muitas felicidades e muitos petiscos para ${/a$/i.test(p.nome || "") ? "ela" : "ele"}. Um beijo da Lari, Pet Lar`))}">${ic("conversa")} Parabéns</span>` : ""}</a>`).join("")}</div>`;
    el.addEventListener("click", e => { const z = e.target.closest("[data-zap]"); if (z) { e.preventDefault(); window.open(z.dataset.zap, "_blank", "noopener"); } });
  }).catch(() => {});
  // v2.21: o aviso de rascunhos saiu daqui (fica em Propostas › A fazer)
}
