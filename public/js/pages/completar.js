// C-02 · Completar cadastros: tudo o que falta (principalmente nos orçamentos importados) numa tela só,
// com edição ali mesmo: WhatsApp do tutor, nome e raça do pet, foto, cliente e datas das propostas.
import * as U from "../ui.js";
import * as db from "../db.js";
import { ic } from "../icones.js";
import { enquadrar } from "../recorte.js";

const SEC = [
  ["semWhats", "Tutores sem WhatsApp", "Sem o número não dá para mandar orçamento, cobrança nem o link da área do tutor."],
  ["semNome", "Pets sem nome", "Normal quando o cliente só pediu preço. Preencha quando souber, ou toque em “não sei” para tirar da lista."],
  ["semCliente", "Propostas sem tutor", "Abra e escolha o tutor (ou cadastre)."],
  ["semRaca", "Pets sem raça", ""],
  // v2.14: um tipo por vez (botões no alto), "não sei" tira o item da lista neste aparelho
  ["semFoto", "Pets sem foto", "A foto aparece no orçamento, no diário e na área do tutor."],
  ["semData", "Orçamentos sem data", "Sem data o serviço não entra na agenda nem no Hoje."],
];

export async function mount(root) {
  const topo = `<h1 class="pg">Clientes</h1>${U.secoes(U.secCli(true), "completar")}<a class="pend-card fx-entrada" href="#/fichas"><span class="fx-ico">${ic("pets")}</span><span><b>Fichas dos pets que vêm ficar aqui</b><small>Um pet por vez, só o que falta, com foto</small></span></a>`;
  root.innerHTML = `${topo}<div class="sk" style="height:120px"></div>`;
  const x = await db.pendencias();
  let total = db.totalPendencias(x);
  const nomeTutor = p => p.tutores?.nome ? ` <span class="muted">· ${U.esc(p.tutores.nome)}</span>` : "";
  const linhas = {
    semCliente: p => `<a class="item" href="#/proposta/${p.id}"><div class="main"><div class="t">${U.esc(p.numero || "Proposta")} · ${U.esc(U.SERVICOS[p.servico] || "")}</div><div class="s">${U.esc(p.tutor_nome || "sem nome")} · ${U.brl(p.valor_total)}</div></div><span class="btn soft small">Abrir</span></a>`,
    semWhats: t => `<form class="item cp-f" data-tutor="${t.id}"><div class="main"><div class="t"><a href="#/tutor/${t.id}">${U.esc(t.nome)}</a></div>
      <input name="whatsapp" inputmode="tel" placeholder="(47) 9 9999-9999" aria-label="WhatsApp de ${U.esc(t.nome)}"></div><button class="btn primary small">Salvar</button></form>`,
    semNome: p => `<form class="item cp-f" data-pet="${p.id}" data-campo="nome"><div class="main"><div class="t">${U.esc(U.descPet(p))}${nomeTutor(p)}</div>
      <input name="nome" placeholder="Nome do pet" aria-label="Nome do pet"></div><button class="btn primary small">Salvar</button></form>`,
    semRaca: p => `<form class="item cp-f" data-pet="${p.id}" data-campo="raca"><div class="main"><div class="t"><a href="#/pet/${p.id}">${U.esc(p.nome)}</a>${nomeTutor(p)}</div>
      <input name="raca" placeholder="${p.especie === "gato" ? "Ex.: SRD, Siamês" : p.especie === "outro" ? "Ex.: calopsita, peixe, hamster" : "Ex.: SRD, Shih-tzu"}" aria-label="Raça de ${U.esc(p.nome)}"></div><button class="btn primary small">Salvar</button></form>`,
    semFoto: p => `<div class="item"><div class="av">${U.petAv(p.especie)}</div><div class="main"><div class="t"><a href="#/pet/${p.id}">${U.esc(p.nome || "Pet sem nome")}</a>${nomeTutor(p)}</div></div>
      <button class="btn soft small" data-foto="${p.id}">${ic("camera")} Pôr foto</button></div>`,
    semData: p => `<a class="item" href="#/proposta/${p.id}"><div class="main"><div class="t">${U.esc(p.tutor_nome || "")} · ${U.esc(U.SERVICOS[p.servico] || "")}</div><div class="s">${U.esc(p.numero || "")} · ${U.pill(p.status)}</div></div><span class="btn soft small">Pôr datas</span></a>`,
  };
  const CURTO = { semWhats: "WhatsApp", semNome: "Nome do pet", semCliente: "Sem tutor", semRaca: "Raça", semFoto: "Foto", semData: "Data" };
  const naoSei = (k, id) => k === "semCliente" ? "" : `<button class="x cp-ns" type="button" data-ns="${k}" data-id="${id}" title="Tirar da lista">não sei</button>`;
  let aba = sessionStorage.getItem("petlar_cp_aba"); if (!SEC.some(([k]) => k === aba && x[k].length)) aba = (SEC.find(([k]) => x[k].length) || SEC[0])[0];
  const pintarCp = () => {
    total = db.totalPendencias(x);
    const ign = Object.values(db.ignorados()).reduce((a, l) => a + l.length, 0);
    root.innerHTML = `${topo}
    <p class="muted" style="margin-top:-4px">${total ? `Faltam <b>${total}</b> informações. Preencha aqui mesmo: some da lista assim que salva.` : "Tudo completo."}</p>
    ${total ? `<div class="chips cp-abas" role="tablist">${SEC.filter(([k]) => x[k].length).map(([k]) => `<button class="chip ${k === aba ? "on" : ""}" role="tab" aria-selected="${k === aba}" data-cpaba="${k}">${CURTO[k]} <b>${x[k].length}</b></button>`).join("")}</div>` : ""}
    ${SEC.filter(([k]) => k === aba && x[k].length).map(([k, t, d]) => `<h2 class="sec">${t} <span class="count">${x[k].length}</span></h2>${d ? `<p class="muted" style="margin:-6px 0 8px">${d}</p>` : ""}
      <div class="list cp-list" data-sec="${k}">${x[k].map(it => linhas[k](it).replace(/<\/(form|div|a)>$/, m => naoSei(k, it.id) + m)).join("")}</div>`).join("")}
    ${total ? "" : `<div class="empty">${ic("check")} Nenhum cadastro incompleto.</div>`}
    ${ign ? `<p class="muted" style="margin-top:16px">${U.plural(ign, "item marcado", "itens marcados")} como “não sei”. <button class="btn soft small" id="cpVolta">Mostrar de novo</button></p>` : ""}
    <input type="file" id="cpFile" accept="image/*" hidden>`;
    U.contarSecao(root, "completar", total);
  };
  pintarCp();
  root.addEventListener("click", e => {
    const t = e.target.closest("[data-cpaba]"); if (t) { aba = t.dataset.cpaba; sessionStorage.setItem("petlar_cp_aba", aba); pintarCp(); return; }
    const ns = e.target.closest("[data-ns]"); if (ns) { e.preventDefault(); db.ignorar(ns.dataset.ns, ns.dataset.id); x[ns.dataset.ns] = x[ns.dataset.ns].filter(i => i.id !== ns.dataset.id); pintarCp(); U.toast("Tirado da lista"); return; }
    if (e.target.closest("#cpVolta")) { try { localStorage.removeItem("petlar_cp_ignorar"); } catch { } location.reload(); }
  });
  const tirarDoX = el => { const sec = el.closest(".cp-list")?.dataset.sec; const id = el.dataset.tutor || el.dataset.pet || el.querySelector?.("[data-foto]")?.dataset.foto; if (sec && id) x[sec] = x[sec].filter(i => i.id !== id); };
  const tirar = el => { tirarDoX(el); total = db.totalPendencias(x); const lista = el.closest(".cp-list"); el.remove(); if (lista && !lista.children.length) pintarCp(); };
  root.addEventListener("submit", async e => {
    const f = e.target.closest(".cp-f"); if (!f) return; e.preventDefault();
    const inp = f.querySelector("input"); const v = inp.value.trim(); if (!v) { inp.focus(); return; }
    const b = f.querySelector("button"); b.disabled = true;
    try {
      if (f.dataset.tutor) { if (v.replace(/\D/g, "").length < 10) { U.toast("Confira o número com DDD."); b.disabled = false; return; } await db.saveTutor({ id: f.dataset.tutor, whatsapp: v }); }
      else await db.savePet({ id: f.dataset.pet, [f.dataset.campo]: v });
      U.toast("Salvo"); tirar(f);
    } catch (err) { U.toast(U.erroTxt("salvar", err)); b.disabled = false; }
  });
  let alvo = null;
  root.addEventListener("click", e => { const b = e.target.closest("[data-foto]"); if (!b) return; alvo = b; U.$("#cpFile", root).click(); });
  root.addEventListener("change", async e => { if (e.target.id !== "cpFile") return;
    const file = e.target.files[0]; e.target.value = ""; if (!file || !alvo) return;
    const id = alvo.dataset.foto; alvo.disabled = true; alvo.textContent = "Enviando…";
    try { const blob = await enquadrar(file); if (!blob) { alvo.disabled = false; alvo.innerHTML = `${ic("camera")} Pôr foto`; return; } const path = await db.uploadFoto(id, blob); await db.savePet({ id, foto_path: path }); U.toast("Foto salva"); tirar(alvo.closest(".item")); }
    catch (err) { U.toast(U.erroTxt("enviar a foto", err)); alvo.disabled = false; alvo.innerHTML = `${ic("camera")} Pôr foto`; }
  });
}
