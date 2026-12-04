// Visita (diário do pet): a Lari marca com um toque o que aconteceu (comeu, passeou, dormiu…), com foto e recado.
// No fim, "Terminar e avisar" monta o resumo com o link da página do tutor e abre o WhatsApp.
// Registrar vira parte do que ela já fazia (avisar o tutor), não uma tarefa a mais.
import * as U from "../ui.js";
import * as db from "../db.js";
import { ic } from "../icones.js";
import { prepararVideo } from "../video.js";

export const TIPOS = {
  comeu: [ic("comeu"), "Comeu", "🍽️"], agua: [ic("agua"), "Bebeu água", "💧"], passeio: [ic("passeio"), "Passeou", "🦮"], xixi: [ic("xixi"), "Fez xixi", "✅"], coco: [ic("coco"), "Fez cocô", "✅"],
  remedio: [ic("remedio"), "Tomou remédio", "💊"], dormiu: [ic("dormiu"), "Dormiu", "😴"], brincou: [ic("brincou"), "Brincou", "🎾"], banho: [ic("banho"), "Banho", "🛁"],
  chegou: [ic("chegou"), "Chegou", "🏠"], saiu: [ic("saiu"), "Foi para casa", "👋"], foto: [ic("foto"), "Foto", "📸"], video: [ic("video"), "Vídeo", "🎥"], nota: [ic("nota"), "Recado", "📝"],
};
const hora = iso => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

function reduzir(file, max = 1280) {
  return new Promise((res, rej) => {
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => b ? res(b) : rej(new Error("foto")), "image/jpeg", .82); }; img.src = r.result; };
    r.readAsDataURL(file);
  });
}

// junta registros iguais feitos no mesmo minuto para vários pets ("Bento e Nina comeram")
export function agrupar(regs, petsById) {
  const out = [];
  for (const r of regs) {
    const k = `${r.tipo}|${hora(r.criado_em)}|${r.nota || ""}|${r.foto_path || ""}`;
    const g = out.find(x => x.k === k);
    if (g && !r.foto_path) { g.pets.push(petsById[r.pet_id]); g.ids.push(r.id); }
    else out.push({ k, ...r, pets: [petsById[r.pet_id]], ids: [r.id] });
  }
  return out;
}
const nomePet = p => p?.nome || (p?.especie === "gato" ? "o gatinho" : p?.especie === "outro" && p?.raca ? "o " + p.raca.toLowerCase() : "o pet");
const nomeCurto = p => p?.nome || (p?.especie === "gato" ? "gatinho" : p?.especie === "outro" ? (p?.raca || "pet").toLowerCase() : "cãozinho");
const juntar = arr => arr.length <= 1 ? (arr[0] || "") : arr.slice(0, -1).join(", ") + " e " + arr[arr.length - 1];

export function relatorio(serv, pets, grupos, dia, link = "") {
  const oi = serv.tutor_nome ? `Oi, ${serv.tutor_nome.trim().split(/\s+/)[0]}!` : "Oi!";
  const quem = juntar(pets.map(nomePet));
  let t = `${oi} 🐾 Resumo de hoje ${pets.length > 1 ? "da turma" : "de " + quem} (${U.fmt(dia)}):\n`;
  for (const g of grupos) {
    const [, txt, ic] = TIPOS[g.tipo] || ["", g.tipo, "•"];
    const p = pets.length > 1 ? ` · ${juntar(g.pets.map(nomePet))}` : "";
    t += `\n${hora(g.criado_em)} ${ic} ${g.tipo === "nota" ? "" : txt}${p}${g.nota ? (g.tipo === "nota" ? g.nota : ` (${g.nota})`) : ""}`;
  }
  const nf = grupos.filter(g => g.foto_path).length;
  if (link) t += `\n\n${nf ? `📸 ${nf > 1 ? `As ${nf} fotos` : "A foto"} e o dia completo` : "O dia completo"} ${pets.length > 1 ? "deles" : /a$/i.test(pets[0]?.nome || "") ? "dela" : "dele"} estão aqui:\n${link}`;
  return t + `\n\nCom carinho, Lari 💛`;
}

// v2.18 · quando o resumo do dia foi mandado (fica no aparelho; a tela Hoje usa para lembrar)
const chaveResumo = (id, dia) => `petlar_resumo:${id}:${dia}`;
export const resumoEnviadoEm = (id, dia) => { try { return localStorage.getItem(chaveResumo(id, dia)); } catch { return null; } };
const marcarResumo = (id, dia) => { try { localStorage.setItem(chaveResumo(id, dia), new Date().toISOString()); } catch { } };

// botões da visita, na ordem em que as coisas costumam acontecer
function botoesDoDia(serv, pets, dia) {
  const tem = f => pets.some(f);
  const b = [];
  if (serv.servico === "hosp" && dia === serv.data_inicio) b.push("chegou");
  b.push("comeu", "agua");
  if (tem(p => p.especie === "cao")) b.push("passeio");
  if (tem(p => p.especie !== "outro")) b.push("xixi", "coco");
  b.push("brincou", "dormiu");
  if (tem(p => p.medicacao) || serv.servico === "hosp") b.push("remedio");
  if (serv.servico === "hosp" && dia === serv.data_fim) b.push("saiu");
  return b;
}

export async function mount(root, { params }) {
  const id = params[0];
  let serv;
  try { serv = await db.getServicoBasico(id); }
  catch { root.innerHTML = `<a class="backlink" href="#/hoje">‹ Hoje</a><div class="empty">Serviço não encontrado.</div>`; return; }
  const pets = (serv.proposta_pets || []).map(x => x.pets).filter(Boolean);
  const petsById = Object.fromEntries(pets.map(p => [p.id, p]));
  const hoje = U.today();
  let dia = serv.data_inicio && hoje < serv.data_inicio ? serv.data_inicio : serv.data_fim && hoje > serv.data_fim ? serv.data_fim : hoje;
  let selPets = new Set(pets.map(p => p.id)); let regs = []; let fotos = {};
  const fotosPet = await db.fotoUrls(pets.map(p => p.foto_path)).catch(() => ({}));
  const tutor1 = (serv.tutor_nome || "").trim().split(/\s+/)[0];
  const hosp = serv.servico === "hosp";

  root.classList.add("visita-pg");
  root.innerHTML = `<a class="backlink" href="#/hoje">‹ Hoje</a>
    <header class="vis-head">
      <div class="vis-avs">${pets.map(p => `<span class="vis-av">${p.foto_path && fotosPet[p.foto_path] ? `<img src="${fotosPet[p.foto_path]}" alt="">` : ic(U.iconePet(p))}</span>`).join("")}</div>
      <div><h1 class="pg vis-tit">${U.esc(juntar(pets.map(p => nomeCurto(p))) || serv.tutor_nome || "Visita")}</h1>
      <div class="muted">${U.svcPill(serv.servico)} ${U.esc(U.periodo(serv.data_inicio, serv.data_fim))}${serv.tutor_nome ? " · " + U.esc(serv.tutor_nome) : ""}</div></div>
    </header>
    <div class="vis-dia"><button class="btn soft small" id="dPrev" aria-label="Dia anterior">‹</button><b id="dNome"></b><button class="btn soft small" id="dNext" aria-label="Próximo dia">›</button></div>
    ${pets.length > 1 ? `<div class="chips vis-pets" id="dPets"><span class="muted">Marcar para:</span>${pets.map(p => `<button class="chip on" data-pet="${p.id}">${U.esc(nomeCurto(p))}</button>`).join("")}</div>` : ""}
    <p class="vis-dica" id="dDica"></p>
    <div class="vis-grade" id="dBtns"></div>
    <div class="vis-mais">
      <button class="vis-larga" data-t="foto">${ic("camera")}<span><b>Foto ou vídeo</b><small>Aparece na página do tutor</small></span></button>
      <button class="vis-larga" data-t="nota">${ic("nota")}<span><b>Escrever um recado</b><small>Ex.: comeu tudo e dormiu no sofá</small></span></button>
    </div>
    <button class="vis-link" id="dLink">${ic("link")} Mandar só o link da página ${pets.length > 1 ? "dos pets" : /a$/i.test(pets[0]?.nome || "") ? "da " + U.esc(pets[0].nome) : pets[0]?.nome ? "do " + U.esc(pets[0].nome) : "do pet"}</button>
    <input type="file" accept="image/*,video/*" id="dFoto" class="hide">
    <h2 class="sec">O dia até agora <span class="count" id="dCount"></span></h2>
    <div id="dLista">${U.skeleton(3)}</div>
    <div class="vis-barra"><button class="btn primary vis-fim" id="dRel">${ic("enviar")} <span id="dRelTxt">Terminar e avisar ${U.esc(tutor1 || "o tutor")}</span></button></div>`;

  const nomeDia = () => { const d = U.pd(dia); const t = d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }); return dia === hoje ? "Hoje, " + t : t.replace(/^./, c => c.toUpperCase()); };
  function quandoRegistrar() { // hoje = agora; outro dia = meio-dia daquele dia (dá para ajustar a hora depois)
    if (dia === hoje) return new Date().toISOString();
    return new Date(dia + "T12:00:00").toISOString();
  }
  async function carregar() {
    U.$("#dNome", root).textContent = nomeDia();
    U.$("#dPrev", root).disabled = !!serv.data_inicio && dia <= serv.data_inicio;
    U.$("#dNext", root).disabled = (!!serv.data_fim && dia >= serv.data_fim) || dia >= hoje;
    U.$("#dLista", root).innerHTML = U.skeleton(3);
    try { regs = await db.diarioDoServico(id, dia); } catch { U.$("#dLista", root).innerHTML = `<div class="empty">Não consegui carregar.</div>`; return; }
    fotos = await db.fotoUrls(regs.map(r => r.foto_path)).catch(() => ({}));
    pintar();
  }
  function pintarBotoes() {
    const bs = botoesDoDia(serv, pets, dia);
    U.$("#dBtns", root).innerHTML = bs.map(t => { const r = [...regs].reverse().find(x => x.tipo === t);
      return `<button class="vis-b${r ? " feito" : ""}" data-t="${t}" aria-pressed="${!!r}"><span class="vis-b-ic">${r ? ic("check") : TIPOS[t][0]}</span><b>${TIPOS[t][1]}</b><small>${r ? hora(r.criado_em) : "toque quando fizer"}</small></button>`; }).join("");
    const feitos = bs.filter(t => regs.some(r => r.tipo === t)).length;
    U.$("#dDica", root).textContent = !regs.length ? (dia === hoje ? "Toque em cada coisa assim que acontecer. No fim, um botão manda tudo para o tutor." : "Registre o que aconteceu neste dia.")
      : `${feitos} de ${bs.length} marcados${regs.some(r => r.foto_path) ? " · com foto" : ""}`;
    const env = resumoEnviadoEm(id, dia);
    U.$("#dRelTxt", root).textContent = env ? `Resumo enviado às ${hora(env)} · mandar de novo` : `Terminar e avisar ${tutor1 || "o tutor"}`;
    U.$("#dRel", root).classList.toggle("enviado", !!env);
  }
  function pintar() {
    pintarBotoes();
    const gs = agrupar(regs, petsById);
    U.$("#dCount", root).textContent = gs.length || "";
    U.$("#dLista", root).innerHTML = gs.length ? `<div class="tl">${gs.map(g => { const [ic, txt] = TIPOS[g.tipo] || ["", g.tipo];
      const tag = g.tipo === "video" ? "div" : "button"; // vídeo tem controles próprios: não pode ficar dentro de um botão
      return `<${tag} class="tl-i" data-ids="${g.ids.join(",")}"${tag === "div" ? ' role="button" tabindex="0"' : ""}><span class="tl-h">${hora(g.criado_em)}</span><span class="tl-ic">${ic}</span>
        <span class="tl-t"><b>${g.tipo === "nota" ? "Recado" : txt}</b>${pets.length > 1 ? ` <span class="muted">· ${U.esc(juntar(g.pets.map(p => nomeCurto(p))))}</span>` : ""}${g.nota ? `<br><span>${U.esc(g.nota)}</span>` : ""}
        ${g.foto_path && fotos[g.foto_path] ? (g.tipo === "video" ? `<video src="${fotos[g.foto_path]}#t=0.1" controls playsinline preload="metadata"></video>` : `<img src="${fotos[g.foto_path]}" alt="" loading="lazy">`) : ""}</span></${tag}>`; }).join("")}</div>`
      : `<div class="empty">Nada marcado ${dia === hoje ? "hoje" : "neste dia"} ainda.</div>`;
  }
  async function registrar(tipo, extra = {}) {
    const alvos = [...selPets]; if (!alvos.length) { U.toast("Escolha pelo menos um pet."); return; }
    const quando = quandoRegistrar();
    const rows = alvos.map(pet_id => ({ pet_id, proposta_id: id, tipo, criado_em: quando, nota: extra.nota || null, foto_path: extra.foto_path || null }));
    try {
      const novos = await db.addDiario(rows); regs = regs.concat(novos).sort((a, b) => a.criado_em.localeCompare(b.criado_em));
      if (extra.foto_path) fotos = await db.fotoUrls(regs.map(r => r.foto_path)).catch(() => fotos);
      pintar();
      U.toastAcao(`${TIPOS[tipo][1]} · ${hora(quando)}`, "Desfazer", async () => { await db.deleteDiario(novos.map(r => r.id)); regs = regs.filter(r => !novos.some(n => n.id === r.id)); pintar(); });
    } catch { U.toast("Não consegui registrar. Confira a internet e tente de novo."); }
  }
  function pedirTexto(titulo, ph, valor = "") {
    return new Promise(res => {
      const m = U.modal(`<h3>${titulo}</h3><label class="f"><textarea id="dTxt" rows="3" placeholder="${U.esc(ph)}">${U.esc(valor)}</textarea></label>
        <div class="acts"><button class="btn primary" data-ok>Salvar</button><button class="btn soft" data-close>Cancelar</button></div>`, { onClose: () => res(null) });
      setTimeout(() => m.el.querySelector("#dTxt")?.focus(), 50);
      m.el.querySelector("[data-ok]").onclick = () => { const v = m.el.querySelector("#dTxt").value.trim(); res(v); m.close(); };
    });
  }
  async function tocar(b) {
    const t = b.dataset.t;
    if (t === "foto") { U.$("#dFoto", root).click(); return; }
    if (t === "nota") { const v = await pedirTexto("Recado", "Ex.: Comeu tudo e dormiu no sofá"); if (v) registrar("nota", { nota: v }); return; }
    if (t === "remedio") { const v = await pedirTexto("Remédio", "Qual remédio e dose (opcional)"); if (v !== null) registrar("remedio", { nota: v || null }); return; }
    b.classList.add("pulse"); setTimeout(() => b.classList.remove("pulse"), 400);
    registrar(t);
  }
  root.addEventListener("click", e => { const b = e.target.closest("#dBtns [data-t], .vis-mais [data-t]"); if (b) tocar(b); });
  U.$("#dFoto", root).addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (/^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name)) return enviarVideo(f);
    U.toast("Enviando foto…", 8000);
    try {
      const blob = await reduzir(f); const alvo = [...selPets][0] || pets[0]?.id;
      const path = await db.uploadFotoDiario(alvo, blob);
      const nota = await pedirTexto("Legenda da foto (opcional)", "Ex.: Hora do passeio na praia");
      const sel = selPets; selPets = new Set([alvo]); await registrar("foto", { foto_path: path, nota: nota || null }); selPets = sel;
    } catch { U.toast("Não consegui enviar a foto."); }
  });
  async function enviarVideo(f) {
    const alvo = [...selPets][0] || pets[0]?.id;
    U.toast("Preparando o vídeo… deixe a tela ligada", 60000);
    try {
      const v = await prepararVideo(f, pct => { const t = document.querySelector(".toast"); if (t) t.textContent = `Preparando o vídeo em Full HD… ${pct}% (deixe a tela ligada)`; });
      U.toast(`Enviando o vídeo (${(v.blob.size / 1048576).toFixed(1)} MB)…`, 60000);
      const path = await db.uploadVideoDiario(alvo, v.blob, v.tipo, v.ext);
      const nota = await pedirTexto("Legenda do vídeo (opcional)", "Ex.: Correndo na praia");
      const sel = selPets; selPets = new Set([alvo]); await registrar("video", { foto_path: path, nota: nota || null }); selPets = sel;
    } catch (err) { U.toast(err.message && !/^(video|Failed)/.test(err.message) ? err.message : "Não consegui enviar o vídeo.", 6000); }
  }
  U.$("#dLista", root).addEventListener("click", async e => {
    if (e.target.closest("video")) return;
    const it = e.target.closest("[data-ids]"); if (!it) return; const ids = it.dataset.ids.split(",");
    const r = regs.find(x => x.id === ids[0]); if (!r) return;
    const hh = hora(r.criado_em);
    const m = U.modal(`<h3>${TIPOS[r.tipo]?.[0] || ""} ${TIPOS[r.tipo]?.[1] || r.tipo}</h3>
      <div class="row"><label class="f">Hora<input type="time" id="eHora" value="${hh}"></label></div>
      <label class="f">Observação<textarea id="eNota" rows="2">${U.esc(r.nota || "")}</textarea></label>
      <div class="acts"><button class="btn primary" data-salvar>Salvar</button><button class="btn danger" data-apagar>Apagar</button><button class="btn soft" data-close>Fechar</button></div>`);
    m.el.addEventListener("click", async ev => {
      if (ev.target.closest("[data-salvar]")) {
        const [h, mi] = m.el.querySelector("#eHora").value.split(":").map(Number); const d = new Date(r.criado_em); const base = U.pd(dia); base.setHours(h || d.getHours(), mi ?? d.getMinutes(), 0, 0);
        const row = { criado_em: base.toISOString(), nota: m.el.querySelector("#eNota").value.trim() || null };
        try { await Promise.all(ids.map(i => db.updateDiario(i, row))); regs.forEach(x => { if (ids.includes(x.id)) Object.assign(x, row); }); regs.sort((a, b) => a.criado_em.localeCompare(b.criado_em)); pintar(); m.close(); U.toast("Atualizado"); }
        catch { U.toast("Não consegui salvar."); }
      } else if (ev.target.closest("[data-apagar]")) {
        try { await db.deleteDiario(ids); regs = regs.filter(x => !ids.includes(x.id)); pintar(); m.close(); U.toast("Apagado"); } catch { U.toast("Não consegui apagar."); }
      }
    });
  });
  const dp = U.$("#dPets", root);
  if (dp) dp.addEventListener("click", e => { const c = e.target.closest("[data-pet]"); if (!c) return; selPets.has(c.dataset.pet) ? selPets.delete(c.dataset.pet) : selPets.add(c.dataset.pet); c.classList.toggle("on"); });
  U.$("#dPrev", root).onclick = () => { dia = U.addDays(dia, -1); carregar(); };
  U.$("#dNext", root).onclick = () => { dia = U.addDays(dia, 1); carregar(); };
  // o link sozinho, a qualquer hora (ex.: no 1º dia, antes de ter o que contar)
  U.$("#dLink", root).onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true;
    const link = await db.linkTutorGarantido(serv.tutor_id).catch(() => ""); btn.disabled = false;
    if (!link) { U.toast("Não consegui criar o link agora."); return; }
    const quem = juntar(pets.map(nomeCurto)) || "seu pet";
    const msg = `Oi${tutor1 ? ", " + tutor1 : ""}! 🐾 Aqui você acompanha ${quem} comigo: fotos, o que ${pets.length > 1 ? "eles fizeram" : "fez"} em cada dia e os recados. É só tocar, não precisa de senha:\n${link}\n\nEsse link é só seu 💛`;
    const whats = serv.tutores?.whatsapp;
    const m = U.modal(`<h3>Link da página</h3><pre class="msg-prev">${U.esc(msg)}</pre>
      <div class="acts">${whats ? `<a class="btn wa" href="${U.waLink(whats, msg)}" target="_blank" rel="noopener" data-close>${ic("conversa")} Mandar no WhatsApp</a>` : ""}
      <button class="btn soft" data-copiar>${ic("copiar")} Copiar link</button><a class="btn soft" href="${U.esc(link)}" target="_blank" rel="noopener">${ic("olho")} Ver como o tutor vê</a><button class="btn soft" data-close>Fechar</button></div>`);
    m.el.querySelector("[data-copiar]").onclick = async () => { await U.copyText(link); U.toast("Link copiado"); };
  };
  U.$("#dRel", root).onclick = async () => {
    const gs = agrupar(regs, petsById); if (!gs.length) { U.toast("Marque pelo menos uma coisa antes de avisar o tutor."); return; }
    const btn = U.$("#dRel", root); btn.disabled = true;
    const link = await db.linkTutorGarantido(serv.tutor_id).catch(() => "");
    btn.disabled = false;
    const txt = relatorio(serv, pets, gs, dia, link);
    const whats = serv.tutores?.whatsapp;
    const m = U.modal(`<h3>Avisar ${U.esc(tutor1 || "o tutor")}</h3>
      <p class="muted" style="margin:-4px 0 8px">Dá para mudar o texto antes de mandar.${link ? " O link leva para a página com as fotos." : ""}</p>
      <label class="f"><textarea id="dMsg" rows="10">${U.esc(txt)}</textarea></label>
      <div class="acts">${whats ? `<button class="btn wa" data-zap>${ic("conversa")} Mandar no WhatsApp</button>` : `<span class="muted">Este tutor está sem WhatsApp no cadastro.</span>`}
      <button class="btn soft" data-copiar>${ic("copiar")} Copiar texto</button><button class="btn soft" data-close>Fechar</button></div>`);
    m.el.addEventListener("click", async ev => {
      const msg = () => m.el.querySelector("#dMsg").value;
      if (ev.target.closest("[data-zap]")) { window.open(U.waLink(whats, msg()), "_blank", "noopener"); marcarResumo(id, dia); pintarBotoes(); m.close(); U.toast("Pronto! Resumo marcado como enviado."); }
      if (ev.target.closest("[data-copiar]")) { await U.copyText(msg()); marcarResumo(id, dia); pintarBotoes(); U.toast("Texto copiado"); }
    });
  };
  carregar();
}
