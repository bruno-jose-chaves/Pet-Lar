// Ações rápidas sobre propostas, sem abrir a proposta: aceitar, recusar, cobrar no WhatsApp, adiar.
// Usado em Propostas, Cobrar e Hoje.
import * as U from "./ui.js";
import * as db from "./db.js";
import { ic } from "./icones.js";
import { DIARIO_ATIVO } from "./config.js";

// Separa as enviadas em: cobrar agora, recém-enviadas, adiadas e antigas (sem resposta há muito tempo)
export function agrupar(todas, fu = 2, exp = 15, fuSeg = 3) {
  const hoje = U.today(); const g = { agora: [], recentes: [], adiadas: [], antigas: [] };
  for (const p of todas.filter(x => x.status === "enviada")) {
    const dEnvio = U.diasDesde(p.enviada_em) ?? 0; const dUlt = U.diasDesde(p.cobrada_em || p.enviada_em) ?? 0;
    if (p.lembrar_em && p.lembrar_em > hoje) g.adiadas.push(p);
    else if (dEnvio >= exp) g.antigas.push(p);
    else if (dUlt >= (p.cobrancas ? fuSeg : fu) || (p.lembrar_em && p.lembrar_em <= hoje)) g.agora.push(p);
    else g.recentes.push(p);
  }
  g.adiadas.sort((a, b) => a.lembrar_em.localeCompare(b.lembrar_em));
  return g;
}

// v2.21 · fila única de propostas: cada proposta aparece em UM lugar só.
// "Serviço chegando" (faltam até {reconfirmar_dias} dias: recusou, venceu ou não respondeu) tem prioridade sobre "Cobrar agora".
export function fila(env, rec, set = {}) {
  const hoje = U.today(), jan = set.reconfirmar_dias ?? 2;
  const dAte = p => Math.round((new Date(p.data_inicio + "T12:00") - new Date(hoje + "T12:00")) / 864e5);
  const chegando = rec.filter(p => !p.reconfirmada_em && p.status !== "aceita" && p.data_inicio && dAte(p) <= jan);
  const ids = new Set(chegando.map(p => p.id));
  const g = agrupar(env.filter(p => !ids.has(p.id)), set.follow_up_dias || 2, set.expira_dias || 15, set.follow_up_dias_seg || 3);
  return { ...g, chegando, dAte, jan, aFazer: chegando.length + g.agora.length, aguardando: g.recentes.length + g.adiadas.length + g.antigas.length };
}

export const nomesPets = p => (p.proposta_pets || []).map(x => x.pets?.nome).filter(Boolean);
const primeiroNome = s => (s || "").trim().split(/\s+/)[0] || "";

// Mensagem de cobrança: o tom muda conforme quantas vezes já cobrou
export function msgCobranca(p) {
  const n = (p.cobrancas || 0) + 1;
  const oi = `Oi${p.tutor_nome ? ", " + primeiroNome(p.tutor_nome) : ""}!`;
  const pets = nomesPets(p); const quem = pets.length ? pets.join(" e ") : "seu pet";
  const quando = p.data_inicio ? ` (${U.periodo(p.data_inicio, p.data_fim)})` : "";
  const num = p.numero ? ` ${p.numero}` : "";
  if (n === 1) return `${oi} Tudo bem? 🐾\n\nPassando para saber se deu para ver a proposta${num} para ${quem}${quando}. Ficou alguma dúvida? Se quiser, já deixo as datas reservadas 😊`;
  if (n === 2) return `${oi} 🐾\n\nAs datas${quando || " que você pediu"} estão bem procuradas por aqui. Quer que eu segure para ${quem}? É só confirmar com o sinal que fica garantido 💛`;
  return `${oi} 🐾\n\nVou liberar na agenda as datas da proposta${num}. Se ainda tiver interesse, me chama que eu vejo se ainda tenho disponibilidade. Obrigada!`;
}

// Botões de uma linha. "compacto" = só ícones (lista de Propostas no celular)
export function botoes(p, { cobrar = true, compacto = false } = {}) {
  if (p.status !== "enviada" && p.status !== "rascunho") return "";
  const zap = cobrar && p.status === "enviada"
    ? `<a class="qa-b zap" data-qa="cobrar" data-id="${p.id}" href="${U.waLink(p.tutores?.whatsapp, msgCobranca(p))}" target="_blank" rel="noopener">${ic("conversa")} ${p.cobrancas ? `Lembrar (${p.cobrancas + 1}ª vez)` : "Cobrar"}</a>` : "";
  if (p.status === "rascunho") return `<div class="qa" data-qa-row="${p.id}"><a class="qa-b terminar" href="#/proposta/${p.id}/enviar">${ic("enviar")} Terminar e enviar</a></div>`; // L-08: rascunho só tem um caminho
  if (compacto) return `<div class="qa qa-c" data-qa-row="${p.id}">${zap}<button class="qa-b" data-qa="menu" data-id="${p.id}">${ic("check")} Respondeu?</button></div>`; // lista de Propostas: 2 botões em vez de 4
  return `<div class="qa" data-qa-row="${p.id}">
    <button class="qa-b ok" data-qa="aceita" data-id="${p.id}">${ic("check")} Aceitou</button>
    <button class="qa-b no" data-qa="recusada" data-id="${p.id}">${ic("x")} Recusou</button>
    ${zap}
    ${`<button class="qa-b" data-qa="adiar" data-id="${p.id}">${ic("relogio")} Adiar</button>`}
  </div>`;
}

// L-02: mensagem para quem recusou (ou não respondeu) e cujo serviço está chegando
export function msgReconfirmar(p) {
  const oi = `Oi${p.tutor_nome ? ", " + primeiroNome(p.tutor_nome) : ""}!`;
  const pets = nomesPets(p); const quem = pets.length ? pets.join(" e ") : "seu pet";
  const quando = p.data_inicio ? ` (${U.periodo(p.data_inicio, p.data_fim)})` : "";
  return `${oi} Tudo bem? 🐾\n\nLembrei que o cuidado do ${quem} está chegando${quando}. Deu certo com quem ia ficar com ele? Se precisar de mim, ainda consigo ver as datas 💛`;
}
export function botoesReconfirmar(p) {
  return `<div class="qa" data-qa-row="${p.id}">
    <a class="qa-b zap" data-qa="reconf" data-id="${p.id}" href="${U.waLink(p.tutores?.whatsapp, msgReconfirmar(p))}" target="_blank" rel="noopener">${ic("conversa")} Chamar</a>
    <button class="qa-b ok" data-qa="aceita" data-id="${p.id}">${ic("check")} Fechou</button>
    <button class="qa-b" data-qa="dispensar" data-id="${p.id}">${ic("x")} Resolveu sem a gente</button>
  </div>`;
}

// Opções de uma proposta com duas opções (resumo salvo pelo editor)
function opcoesDe(p, payload) {
  const ops = Array.isArray(p.opcoes) ? p.opcoes : Array.isArray(payload?.opcoes) ? payload.opcoes : null;
  return ops && ops.length === 2 ? ops : null;
}

function escolherOpcao(p, ops) {
  return new Promise(res => {
    const pr = Number(p.escolhida) || 1;
    const m = U.modal(`<h3>Qual opção ${U.esc(p.tutor_nome || "o cliente")} aceitou?</h3>
      <div class="acts">${ops.map(o => `<button class="btn ${o.n === pr ? "primary" : "soft"}" data-n="${o.n}">Opção ${o.n}: ${U.esc(o.titulo || U.SERVICOS[o.servico] || "")} · ${U.brl(o.valor_total)}</button>`).join("")}
      <button class="btn soft" data-close>Cancelar</button></div>`, { onClose: () => res(null) });
    m.el.addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (!b) return; const n = Number(b.dataset.n); res(ops.find(o => o.n === n)); m.close(); });
  });
}

// Aceitar: confirma, escolhe a opção (se houver duas) e grava valores + status numa atualização só
export async function aceitar(p) {
  let row = { status: "aceita" }, petIds = null;
  const ops = opcoesDe(p);
  if (ops) {
    const o = await escolherOpcao(p, ops); if (!o) return false;
    const payload = await db.getPayload(p.id); payload.escolhida = o.n;
    row = { status: "aceita", servico: o.servico, valor_total: o.valor_total, valor_cheio: Math.max(o.valor_cheio || 0, o.valor_total), payload };
    if (o.data_inicio) Object.assign(row, { data_inicio: o.data_inicio, data_fim: o.data_fim || o.data_inicio });
    p.valor_total = o.valor_total; if (o.pet_ids?.length) petIds = o.pet_ids; // C-05: só os pets da opção escolhida
  } else {
    const ok = await U.confirmDialog(`${p.tutor_nome || "Cliente"} aceitou a proposta ${p.numero || ""} de ${U.brl(p.valor_total)}? O sinal e o saldo (50/50) vão para o Financeiro.`, { ok: "Sim, aceitou" });
    if (!ok) return false;
  }
  await db.atualizarProposta(p.id, row); if (petIds) await db.setPropostaPets(p.id, petIds); db.invalidate("lista");
  U.toast(`Aceita! Sinal de ${U.brl(Number(p.valor_total) / 2)} lançado no Financeiro.`, 4000);
  confirmarNoWhats(p).catch(() => {});
  return true;
}
// v2.14 · depois do aceite: mensagem de confirmação com o link da área do tutor (diário com fotos, ficha do pet, Pix)
export async function confirmarNoWhats(p) {
  const whats = p.tutores?.whatsapp || p.tutor_whats; if (!p.tutor_id || !whats) return;
  let a = await db.acessoTutor(p.tutor_id).catch(() => null);
  if (!a) a = await db.criarAcessoTutor(p.tutor_id).catch(() => null);
  const link = a?.token ? db.linkPortal(a.token) : "";
  const nome = (p.tutor_nome || "").split(" ")[0], pets = nomesPets(p).join(" e ");
  const msg = `Oi${nome ? ", " + nome : ""}! Tudo confirmado ✅ ${pets ? `Vou adorar cuidar de ${pets}` : "Vou adorar cuidar do seu pet"}${p.data_inicio ? ` (${U.periodo(p.data_inicio, p.data_fim)})` : ""}. 🐾` +
    (link ? `\n\nNeste link você ${DIARIO_ATIVO ? "acompanha o diário com fotos, " : ""}confere a ficha do pet e vê os pagamentos:\n${link}` : "");
  const m = U.modal(`<h3>Avisar ${U.esc(nome || "o cliente")}?</h3><p class="muted" style="margin:-4px 0 10px">Mensagem de confirmação${link ? " com o link da área do tutor" : ""}.</p>
    <pre class="msg-prev">${U.esc(msg)}</pre>
    <div class="acts"><a class="btn wa" href="${U.waLink(whats, msg)}" target="_blank" rel="noopener" data-close>Abrir WhatsApp</a><button class="btn soft" data-close>Agora não</button></div>`);
  return m;
}

// Liga os cliques de uma lista. getP(id) devolve a proposta; depois(p, acao) atualiza a tela.
export function ligar(container, getP, depoisTela) {
  const depois = (p, acao) => { depoisTela(p, acao); window.dispatchEvent(new Event("petlar:propostas")); };
  container.addEventListener("click", async e => {
    const b = e.target.closest("[data-qa]"); if (!b) return;
    const p = getP(b.dataset.id); if (!p) return;
    let acao = b.dataset.qa;
    if (acao === "menu") { e.preventDefault(); acao = await escolherResposta(p); if (!acao) return; }
    if (acao === "cobrar") { // o link abre o WhatsApp; aqui só registra a cobrança
      const set = await db.getSettings().catch(() => ({}));
      const n = (p.cobrancas || 0) + 1; const lembrar = U.addDays(U.today(), n === 1 ? (set.follow_up_dias || 2) : (set.follow_up_dias_seg || 3));
      try { await db.registrarCobranca(p.id, n, lembrar); Object.assign(p, { cobrancas: n, cobrada_em: new Date().toISOString(), lembrar_em: lembrar }); U.toast(`Cobrança ${n} registrada. Lembro de novo em ${U.fmt(lembrar)}.`); depois(p, acao); }
      catch { U.toast("Abri o WhatsApp, mas não consegui registrar a cobrança."); }
      return;
    }
    if (acao === "reconf") { // abre o WhatsApp; aqui só marca como reconfirmada
      try { await db.marcarReconfirmada(p.id); p.reconfirmada_em = new Date().toISOString(); U.toast("Registrado. Saiu da lista."); depois(p, acao); } catch { U.toast("Abri o WhatsApp, mas não consegui registrar."); }
      return;
    }
    e.preventDefault();
    b.disabled = true;
    try {
      if (acao === "aceita") { if (await aceitar(p)) { p.status = "aceita"; depois(p, acao); } }
      else if (acao === "recusada") {
        const antes = p.status; p.status = "recusada"; depois(p, acao);
        try { await db.atualizarProposta(p.id, { status: "recusada" }); db.invalidate("lista"); }
        catch { p.status = antes; depois(p, "erro"); U.toast("Não consegui mudar. Confira a internet."); return; }
        U.toastAcao(`${p.tutor_nome || "Proposta"}: recusada`, "Desfazer", async () => {
          await db.atualizarProposta(p.id, { status: antes }); p.status = antes; db.invalidate("lista"); depois(p, "desfeito"); U.toast("Desfeito");
        });
      }
      else if (acao === "dispensar") { // v2.20: o tutor resolveu com outra pessoa → vai para Recusadas (antes só saía desta lista)
        const antes = p.status, vira = ["enviada", "expirada"].includes(antes) ? "recusada" : antes;
        await db.atualizarProposta(p.id, { status: vira, reconfirmada_em: new Date().toISOString() }); db.invalidate("lista");
        p.status = vira; p.reconfirmada_em = new Date().toISOString(); depois(p, acao);
        U.toastAcao(`${p.tutor_nome || "Proposta"}: foi para Recusadas`, "Desfazer", async () => {
          await db.atualizarProposta(p.id, { status: antes, reconfirmada_em: null }); p.status = antes; p.reconfirmada_em = null; db.invalidate("lista"); depois(p, "desfeito"); U.toast("Desfeito");
        });
      }
      else if (acao === "adiar") {
        const d = await escolherAdiar(); if (!d) return;
        await db.atualizarProposta(p.id, { lembrar_em: d }); p.lembrar_em = d; db.invalidate("lista");
        U.toast(`Combinado: lembro de cobrar em ${U.fmtY(d)}.`); depois(p, acao);
      }
    } finally { b.disabled = false; }
  });
}

function escolherResposta(p) {
  return new Promise(res => {
    const m = U.modal(`<h3>${U.esc(p.tutor_nome || "O cliente")} respondeu?</h3><p class="muted" style="margin:-4px 0 12px">${U.esc(p.numero || "")} · ${U.brl(p.valor_total)}</p><div class="acts">
      <button class="btn primary" data-r="aceita">${ic("check")} Aceitou</button><button class="btn soft" data-r="recusada">${ic("x")} Recusou</button>
      <button class="btn soft" data-r="adiar">${ic("relogio")} Ainda não: lembrar depois</button><button class="btn soft" data-close>Cancelar</button></div>`, { onClose: () => res(null) });
    m.el.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (!b) return; res(b.dataset.r); m.close(); });
  });
}

function escolherAdiar() {
  return new Promise(res => {
    const op = [[1, "Amanhã"], [3, "Daqui a 3 dias"], [7, "Daqui a 1 semana"], [15, "Daqui a 15 dias"]];
    const m = U.modal(`<h3>Lembrar de cobrar quando?</h3><div class="acts">${op.map(([d, t]) => `<button class="btn soft" data-d="${d}">${t} · ${U.fmt(U.addDays(U.today(), d))}</button>`).join("")}
      <label class="f" style="margin-top:6px">Outra data<input type="date" id="adOutra" min="${U.addDays(U.today(), 1)}"></label>
      <button class="btn primary" data-outra>Usar a data escolhida</button><button class="btn soft" data-close>Cancelar</button></div>`, { onClose: () => res(null) });
    m.el.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.d) { res(U.addDays(U.today(), Number(b.dataset.d))); m.close(); }
      else if (b.dataset.outra !== undefined) { const v = m.el.querySelector("#adOutra").value; if (!v) { U.toast("Escolha a data."); return; } res(v); m.close(); }
    });
  });
}

// v2.21 · seções da aba Propostas: A fazer (cobrar + serviço chegando) · Aguardando · Todas
export const SEC_PROP = [["afazer", "A fazer", "#/propostas"], ["aguardando", "Aguardando", "#/propostas/aguardando"], ["aceitas", "Aceitas", "#/propostas/aceitas"], ["todas", "Todas", "#/propostas/todas"]];
// v2.25 · quem cuida: nomes (gestão) e etiqueta nas listas. Sem ninguém escalado, quem cuida é a Larissa.
export const nomesQuem = () => Promise.all([db.equipeCuidadores().catch(() => []), db.nomesEquipe().catch(() => ({}))])
  .then(([eq, todos]) => ({ ...todos, ...Object.fromEntries(eq.map(c => [c.email, c.nome])) }));
export const nomeQuem = (email, nomes) => email ? (nomes[email] || email.split("@")[0]) : "Larissa";
export const chipQuem = (p, nomes, sempre = p?.status === "aceita") => p?.cuidador_email || sempre
  ? `<span class="pill quem ${p.cuidador_email ? "eq" : "lar"}" title="Quem cuida">${U.esc(nomeQuem(p.cuidador_email, nomes))}</span>` : "";
export async function contarSecoesProp(root) {
  try {
    const hoje = U.today();
    const [set, env, rec] = await Promise.all([db.getSettings(), db.propostasEnviadas(), db.propostasParaReconfirmar(hoje, U.addDays(hoje, 7)).catch(() => [])]);
    const f = fila(env, rec, set);
    U.contarSecao(root, "afazer", f.aFazer);
    U.contarSecao(root, "aguardando", f.aguardando);
    db.contarAcontecendo(hoje).then(n => U.contarSecao(root, "aceitas", n)).catch(() => {});
  } catch { }
}
