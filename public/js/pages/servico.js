// Serviço confirmado: quem, quando, onde e os cuidados.
// Assistente: sem valores. Gestão (v2.12): é assim que abre uma proposta aceita, com valores, pagamentos e "Editar proposta".
import * as U from "../ui.js";
import { DIARIO_ATIVO } from "../config.js";
import * as db from "../db.js";
import { ic } from "../icones.js";
import { gestao } from "../perfil.js";

export async function mount(root, { params }) {
  let p;
  try { p = await db.getServico(params[0]); }
  catch { root.innerHTML = `<a class="backlink" href="#/agenda">‹ Agenda</a><div class="empty">Este serviço não está disponível para o seu acesso.</div>`; return; }
  const pets = (p.proposta_pets || []).map(x => x.pets).filter(Boolean);
  const fotos = await db.fotoUrls(pets.map(x => x.foto_path)).catch(() => ({}));
  const t = p.tutores || {};
  const end = [t.endereco, t.bairro, t.cidade].filter(Boolean).join(", ");
  const linha = (k, v) => v ? `<div><span>${k}</span><b>${U.esc(v)}</b></div>` : "";
  const G = gestao();
  const [val, parc, rep, equipe] = G ? await Promise.all([db.valoresProposta(p.id).catch(() => null), db.pagamentosDaProposta(p.id).catch(() => []),
    db.repasseDaProposta(p.id).catch(() => null), db.equipeCuidadores().catch(() => [])]) : [null, [], null, []];
  // v2.24 · quem cuida deste serviço e quanto recebe (interno)
  const nomeCuid = e => (equipe.find(c => c.email === e) || {}).nome || U.apelido(e);
  const vRep = db.valorRepasse(rep);
  const quemCuida = G && rep ? `<div class="panel cuidador-box" id="quemCuida"><h4>${ic("pets")} Quem cuida</h4>
      ${rep.cuidador_email ? `<p style="margin:4px 0"><b>${U.esc(nomeCuid(rep.cuidador_email))}</b>${vRep != null ? ` recebe <b>${U.brl2(vRep)}</b>${rep.repasse_tipo === "pct" ? ` (${Number(rep.repasse_valor)}%)` : ""} · fica para a Pet Lar <b>${U.brl2(Number(val?.valor_total || 0) - vRep)}</b>` : " · valor do repasse ainda não definido"}</p>
        ${vRep != null ? `<div class="row-actions">${rep.repasse_pago_em ? `<span class="pill aceita">pago em ${U.fmt(rep.repasse_pago_em)}</span><button class="btn soft small" data-rep="desfazer">Desfazer</button>` : `<button class="btn soft small" data-rep="pagar">${ic("check")} Paguei à parte</button>`}</div>` : ""}`
        : `<p class="muted" style="margin:4px 0">Ninguém escalado. A própria Larissa cuida?</p>`}
      <a class="btn soft small" href="#/proposta/${p.id}/editar" style="margin-top:8px">${rep.cuidador_email ? "Mudar quem cuida ou o valor" : "Escolher quem cuida"}</a></div>` : "";
  const hoje = U.today(), pago = parc.filter(g => g.pago_em).reduce((a, g) => a + Number(g.valor), 0), falta = parc.filter(g => !g.pago_em).reduce((a, g) => a + Number(g.valor), 0);
  const valores = G && val ? `<div class="panel serv-val"><h3>Valores</h3>
      <div class="serv-total"><span>Total</span><b>${U.brl2(val.valor_total)}</b></div>
      ${parc.map(g => `<div class="parc ${g.pago_em ? "ok" : g.vencimento && g.vencimento < hoje ? "venc" : ""}"><span>${U.esc(String(g.descricao).replace(/\s*\(50%\)/, ""))} <b>${U.brl2(g.valor)}</b></span><span>${g.pago_em ? `pago ${U.fmt(g.pago_em)} ✓` : `${g.vencimento && g.vencimento < hoje ? "venceu" : "vence"} ${U.fmt(g.vencimento)}`}</span></div>`).join("")}
      <div class="fin-pe"><span>${falta ? `Falta <b>${U.brl2(falta)}</b>` : pago ? "<b>Tudo pago ✓</b>" : ""}</span>${falta ? `<a class="btn soft small" href="#/financeiro">Registrar no Financeiro</a>` : ""}</div></div>` : "";
  root.innerHTML = `<a class="backlink" href="${G ? "#/propostas" : "#/agenda"}">‹ ${G ? "Propostas" : "Agenda"}</a>
    <h1 class="pg">${U.esc(pets.map(x => x.nome).filter(Boolean).join(" e ") || p.tutor_nome || "Serviço")}</h1>
    <p class="muted" style="margin-top:-6px">${U.svcPill(p.servico)} ${U.esc(U.periodo(p.data_inicio, p.data_fim) || "sem data")} · ${U.esc(p.numero || "")}</p>
    ${G ? `<p class="serv-st">${U.pill(p.status)} serviço confirmado</p>` : ""}
    <div class="row-actions" style="margin-bottom:12px">${DIARIO_ATIVO ? `<a class="btn primary" href="#/diario/${p.id}">${ic("diario")} Abrir diário</a>` : ""}${G ? `<a class="btn soft" href="#/proposta/${p.id}/editar">${ic("nota")} Editar proposta</a>` : ""}</div>
    ${valores}
    ${quemCuida}
    <div class="grid2">
      <div>
        <h2 class="sec" style="margin-top:0">Pets</h2>
        <div class="list">${pets.map(x => `<a class="item" href="#/pet/${x.id}"><div class="av">${x.foto_path && fotos[x.foto_path] ? `<img src="${fotos[x.foto_path]}" alt="" loading="lazy">` : U.petAv(x.especie)}</div>
          <div class="main"><div class="t">${U.esc(x.nome || "Sem nome")}${x.reativo ? ' <span class="pill recusada">reativo</span>' : ""}</div>
          <div class="s" style="white-space:normal">${U.esc(U.descPet(x))}
          ${x.alimentacao ? "<br><b>Alimentação:</b> " + U.esc(x.alimentacao) : ""}${x.medicacao ? "<br><b>Remédio:</b> " + U.esc(x.medicacao) : ""}${x.limitacoes ? "<br><b>Atenção:</b> " + U.esc(x.limitacoes) : ""}${x.comportamento ? "<br><b>Comportamento:</b> " + U.esc(x.comportamento) : ""}</div></div></a>`).join("") || `<div class="empty">Sem pets ligados.</div>`}</div>
      </div>
      <div class="panel">
        <h3>Tutor</h3>
        <div class="ficha-l">${linha("Nome", t.nome || p.tutor_nome)}${linha("WhatsApp", t.whatsapp)}${linha("Endereço", end)}${linha("Acesso / observações", t.observacoes)}</div>
        <div class="row-actions">${t.whatsapp ? `<a class="btn wa small" href="${U.waLink(t.whatsapp, "")}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${end ? `<a class="btn soft small" href="https://maps.google.com/?q=${encodeURIComponent(end)}" target="_blank" rel="noopener">Mapa</a>` : ""}${t.id ? `<a class="btn soft small" href="#/tutor/${t.id}">Ficha</a>` : ""}</div>
        ${p.obs ? `<h3 style="margin-top:14px">Recado da proposta</h3><p style="white-space:pre-wrap;margin:0">${U.esc(p.obs)}</p>` : ""}
      </div>
    </div>`;
  root.querySelector("#quemCuida")?.addEventListener("click", async e => {
    const b = e.target.closest("[data-rep]"); if (!b) return;
    if (b.dataset.rep === "pagar" && !(await U.confirmDialog("Marcar como pago à parte? Use só para um Pix que você não lançou como adiantamento em Financeiro › Repasses (senão conta duas vezes).", { ok: "Paguei à parte" }))) return;
    b.disabled = true;
    try { if (b.dataset.rep === "pagar") await db.pagarAParte({ id: p.id, numero: p.numero, cuidador_email: rep.cuidador_email }, vRep, U.today()); else await db.desfazerPago(p.id); U.toast(b.dataset.rep === "pagar" ? "Marcado como pago à parte" : "Desfeito"); mount(root, { params }); }
    catch { b.disabled = false; U.toast("Não consegui salvar."); }
  });
}
