// v2.26 · Completar fichas: os pets das propostas aceitas, um cartão por vez (estilo "deslizar").
// Arrasta para a direita (ou toca em Preencher) para abrir só o que falta; para a esquerda (ou Depois) para pular.
import * as U from "../ui.js";
import * as db from "../db.js";
import { ic } from "../icones.js";
import { enquadrar } from "../recorte.js";

// o que conta para a ficha estar completa (porte só para cão; "não tem" também vale como preenchido)
const CAMPOS = [
  { k: "foto_path", t: "Foto" },
  { k: "nome", t: "Nome" },
  { k: "raca", t: "Raça", rotulo: p => p.especie === "outro" ? "Qual bicho?" : "Raça", ph: p => p.especie === "gato" ? "SRD, Siamês…" : p.especie === "outro" ? "Calopsita, hamster…" : "SRD, Shih-tzu…" },
  { k: "idade", t: "Idade", ph: () => "3 anos, 8 meses…" },
  { k: "porte", t: "Porte", so: p => p.especie !== "gato" && p.especie !== "outro" },
  { k: "alimentacao", t: "Alimentação", area: true, ph: () => "Ração, quanto e em que horários", rapido: ["Ração 2x ao dia", "Ração 3x ao dia", "Comida natural"] },
  { k: "medicacao", t: "Remédios", area: true, ph: () => "Qual, dose e horário", rapido: ["Não toma remédio"] },
  { k: "comportamento", t: "Comportamento", area: true, ph: () => "Como ele é com pessoas e outros bichos", rapido: ["Tranquilo", "Brincalhão", "Medroso", "Agitado", "Não gosta de outros cães"] },
  { k: "limitacoes", t: "Limitações / saúde", area: true, ph: () => "Alergias, problemas, cuidados", rapido: ["Nenhuma"] },
  { k: "veterinario", t: "Veterinário", ph: () => "Nome e telefone da clínica", rapido: ["Não informado"] },
];
const vale = (p, c) => !c.so || c.so(p);
const tem = (p, c) => !!String(p[c.k] ?? "").trim();
export const faltando = p => CAMPOS.filter(c => vale(p, c) && !tem(p, c));
const pct = p => { const cs = CAMPOS.filter(c => vale(p, c)); return Math.round(cs.filter(c => tem(p, c)).length / cs.length * 100); };

export async function mount(root) {
  root.innerHTML = `<h1 class="pg">Fichas dos pets</h1><div class="sk" style="height:460px;border-radius:24px"></div>`;
  let lista;
  try { lista = await db.petsDasAceitas(); } catch { root.innerHTML = `<h1 class="pg">Fichas dos pets</h1><div class="empty">Não consegui carregar. Confira a internet.</div>`; return; }
  const fotos = await db.fotoUrls(lista.map(x => x.pet.foto_path)).catch(() => ({}));
  let modo = sessionStorage.getItem("petlar_fichas_modo") || "faltando";
  let quem = sessionStorage.getItem("petlar_fichas_quem") || ""; // "" todos · "veio" já ficaram aqui · "nao" ainda não vieram
  // "Depois" manda o pet para o fim da fila; ele volta depois que você passar pelos outros (fica lembrado enquanto o app estiver aberto)
  let pulados = new Set(JSON.parse(sessionStorage.getItem("petlar_fichas_pulados") || "[]")), feitasAgora = 0, idx = 0;
  const guardarPulados = () => sessionStorage.setItem("petlar_fichas_pulados", JSON.stringify([...pulados]));
  const doGrupo = x => quem === "" || (quem === "veio" ? x.jaVeio : !x.jaVeio);
  const fila = () => lista.filter(doGrupo).filter(x => modo === "todas" || faltando(x.pet).length);
  const completas = () => lista.filter(x => !faltando(x.pet).length).length;

  root.innerHTML = `<h1 class="pg">Fichas dos pets</h1>
    <p class="muted fx-dica">Arraste → para preencher, ← para depois (vai para o fim da fila).</p>
    <div class="fx-topo"><div class="fx-prog"><div class="fx-bar"><i id="fxBar"></i></div><span id="fxCont"></span></div>
      <div class="chips" id="fxModo"><button class="chip" data-modo="faltando">Faltando</button><button class="chip" data-modo="todas">Todas</button></div></div>
    <div class="chips chips-quebra fx-quem" id="fxQuem"><button class="chip" data-quem="">Todos</button><button class="chip" data-quem="veio">Já ficaram aqui</button><button class="chip" data-quem="nao">Ainda não vieram</button></div>
    <div class="fx-deck" id="fxDeck"></div>
    <div class="fx-acts" id="fxActs"><button class="fx-b nao" data-acao="depois" aria-label="Deixar para depois">${ic("x")}<span>Depois</span></button>
      <button class="fx-b sim" data-acao="preencher" aria-label="Preencher a ficha">${ic("nota")}<span>Preencher</span></button></div>
    <input type="file" id="fxFile" accept="image/*" hidden>`;

  const svcTxt = x => { const h = U.today(), f = x.fim || x.ini;
    if (!x.ini) return U.SERVICOS[x.servico] || "";
    const quando = x.ini > h ? (Math.round((U.pd(x.ini) - U.pd(h)) / 864e5) === 1 ? "chega amanhã" : `chega em ${U.fmt(x.ini)}`) : f >= h ? "está com a gente" : `esteve em ${U.fmt(x.ini)}`;
    return `${U.SERVICOS[x.servico] || ""} · ${quando}`; };
  const cartao = (x, atras = false) => {
    const p = x.pet, falta = faltando(p), foto = p.foto_path && fotos[p.foto_path];
    return `<article class="fx-card ${atras ? "atras" : ""}" data-pet="${p.id}" ${atras ? 'aria-hidden="true"' : ""}>
      <div class="fx-foto ${foto ? "" : "sem"}">${foto ? `<img src="${foto}" alt="Foto de ${U.esc(p.nome || "pet")}" draggable="false">` : `<div class="fx-paw">${U.petAv(p.especie)}</div>`}
        ${!atras && !foto ? `<button class="fx-cam" data-foto="${p.id}">${ic("camera")} Pôr foto</button>` : ""}
        <span class="fx-stamp sim">Preencher</span><span class="fx-stamp nao">Depois</span></div>
      <div class="fx-info"><div class="fx-nome">${U.esc(p.nome || "Pet sem nome")}<small>${U.esc(U.descPet(p) || "")}${p.idade ? ` · ${U.esc(U.idadeTxt(p.idade))}` : ""}</small></div>
        <div class="fx-tutor">${ic("tutores")} <span>Tutor: <b>${U.esc(p.tutores?.nome || "sem tutor")}</b></span></div>
        <div class="fx-sub">${U.esc(svcTxt(x))}${x.jaVeio ? ` <span class="fx-tag veio">já ficou aqui</span>` : ` <span class="fx-tag nao">ainda não veio</span>`}</div>
        <div class="fx-pct"><div class="fx-bar"><i style="width:${pct(p)}%"></i></div><b>${pct(p)}%</b></div>
        ${falta.length ? `<div class="fx-falta">${falta.map(c => `<span>${c.t}</span>`).join("")}</div>` : `<div class="fx-ok">${ic("check")} Ficha completa</div>`}</div>
    </article>`;
  };
  function pintar() {
    const f = fila(), tot = lista.length, ok = completas();
    U.$("#fxBar", root).style.width = (tot ? ok / tot * 100 : 0) + "%";
    const nPul = f.filter(x => pulados.has(x.pet.id)).length;
    U.$("#fxCont", root).innerHTML = `<b>${ok} de ${tot}</b> fichas completas${feitasAgora ? ` · ${feitasAgora} agora 🎉` : ""}${nPul ? ` · ${nPul} para depois` : ""}`;
    U.$$("#fxModo .chip", root).forEach(c => c.classList.toggle("on", c.dataset.modo === modo));
    U.$$("#fxQuem .chip", root).forEach(c => { const k = c.dataset.quem; c.classList.toggle("on", k === quem);
      const n = lista.filter(x => k === "" || (k === "veio" ? x.jaVeio : !x.jaVeio)).filter(x => modo === "todas" || faltando(x.pet).length).length;
      c.innerHTML = `${{ "": "Todos", veio: "Já ficaram aqui", nao: "Ainda não vieram" }[k]} <b class="ch-n">${n}</b>`; });
    const resto = f.filter(x => !pulados.has(x.pet.id));
    if (idx >= resto.length) idx = 0;
    const deck = U.$("#fxDeck", root), acts = U.$("#fxActs", root);
    if (!resto.length) {
      acts.classList.add("hide");
      deck.innerHTML = `<div class="fx-fim">${!lista.length ? `<b>Nenhum pet nas propostas aceitas ainda.</b>`
        : !f.length ? `<span class="fx-festa">🎉</span><b>Todas as fichas estão completas!</b><p class="muted">Quando entrar uma proposta nova, o pet aparece aqui.</p>`
        : `<b>Você passou por todas.</b><p class="muted">${U.plural(f.length, "ficha ainda está incompleta", "fichas ainda estão incompletas")} (as que você deixou para depois).</p><button class="btn primary" data-recomecar>Ver as que deixei para depois</button>`}
        ${modo === "faltando" && lista.length ? `<button class="btn soft" data-modo="todas" style="margin-top:8px">Ver todas as fichas</button>` : ""}</div>`;
      return;
    }
    acts.classList.remove("hide");
    deck.innerHTML = (resto[idx + 1] ? cartao(resto[idx + 1], true) : "") + cartao(resto[idx]);
    ligarArraste(deck.querySelector(".fx-card:not(.atras)"));
  }
  const atual = () => fila().filter(x => !pulados.has(x.pet.id))[idx];
  function sair(dir, depois) {
    const card = U.$(".fx-card:not(.atras)", root); if (!card) return depois();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return depois();
    card.style.transition = "transform .28s ease, opacity .28s ease";
    card.style.transform = `translateX(${dir * 120}%) rotate(${dir * 16}deg)`; card.style.opacity = "0";
    setTimeout(depois, 260);
  }
  function depois() { const x = atual(); if (!x) return; sair(-1, () => { pulados.add(x.pet.id); guardarPulados(); pintar(); }); }
  function preencher() { const x = atual(); if (x) abrirForm(x); }
  function ligarArraste(card) {
    if (!card) return; let x0 = null, dx = 0, id = null;
    card.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; x0 = e.clientX; dx = 0; id = e.pointerId; card.setPointerCapture(id); card.style.transition = "none"; });
    card.addEventListener("pointermove", e => { if (x0 === null || e.pointerId !== id) return; dx = e.clientX - x0;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.classList.toggle("vai-sim", dx > 40); card.classList.toggle("vai-nao", dx < -40); });
    const fim = e => { if (x0 === null) return; x0 = null; card.classList.remove("vai-sim", "vai-nao");
      if (dx > 90) { card.style.transition = "transform .2s ease"; card.style.transform = ""; preencher(); }
      else if (dx < -90) depois();
      else { card.style.transition = "transform .2s ease"; card.style.transform = ""; } };
    card.addEventListener("pointerup", fim); card.addEventListener("pointercancel", fim);
  }

  // ---------- formulário só com o que falta ----------
  function campoHtml(p, c) {
    const v = p[c.k] ?? "", rot = c.rotulo ? c.rotulo(p) : c.t;
    if (c.k === "foto_path") return `<div class="fx-f fx-f-foto"><span class="fx-lbl">Foto</span><button type="button" class="btn soft" data-foto="${p.id}">${ic("camera")} ${p.foto_path ? "Trocar foto" : "Pôr foto"}</button></div>`;
    if (c.k === "porte") return `<div class="fx-f"><span class="fx-lbl">Porte</span><div class="chips fx-porte">${[["P", "Pequeno"], ["M", "Médio"], ["G", "Grande"], ["GG", "Gigante"]].map(([k, t]) => `<button type="button" class="chip ${p.porte === k ? "on" : ""}" data-porte="${k}">${t}</button>`).join("")}</div></div>`;
    const inp = c.area ? `<textarea name="${c.k}" rows="2" placeholder="${U.esc(c.ph ? c.ph(p) : "")}">${U.esc(v)}</textarea>` : `<input type="text" name="${c.k}" value="${U.esc(v)}" placeholder="${U.esc(c.ph ? c.ph(p) : "")}" autocomplete="off">`;
    return `<label class="fx-f"><span class="fx-lbl">${rot}</span>${inp}${c.rapido ? `<span class="chips fx-rap">${c.rapido.map(r => `<button type="button" class="chip" data-rap="${c.k}" data-v="${U.esc(r)}">${U.esc(r)}</button>`).join("")}</span>` : ""}</label>`;
  }
  function abrirForm(x) {
    const p = x.pet; const falta = faltando(p); let todos = !falta.length;
    const corpo = () => (todos ? CAMPOS.filter(c => vale(p, c)) : falta).map(c => campoHtml(p, c)).join("");
    const m = U.modal(`<h3>${U.esc(p.nome || "Pet sem nome")}</h3><p class="muted" style="margin-top:-6px">${falta.length ? `${falta.length > 1 ? "Faltam" : "Falta"} ${U.plural(falta.length, "item", "itens")}. Preencha o que souber.` : "Ficha completa. Dá para ajustar qualquer campo."}</p>
      <form id="fxForm"><div id="fxCampos">${corpo()}</div>
      ${falta.length ? `<button type="button" class="btn soft small" data-todos>Mostrar os outros campos</button>` : ""}
      <div class="acts"><button class="btn primary" type="submit">Salvar</button><button class="btn soft" type="button" data-close>Fechar</button></div>
      <a class="muted fx-link" href="#/pet/${p.id}" data-close>Abrir a ficha inteira</a></form>`);
    const form = m.el.querySelector("form");
    m.el.addEventListener("click", e => {
      const ft = e.target.closest("[data-foto]"); if (ft) { alvo = ft.dataset.foto; U.$("#fxFile", root).click(); return; }
      const r = e.target.closest("[data-rap]");
      if (r) { const el = form.elements[r.dataset.rap]; const v = r.dataset.v;
        el.value = r.dataset.rap === "comportamento" && el.value.trim() && !el.value.includes(v) ? `${el.value.trim()}, ${v.toLowerCase()}` : v; el.focus(); return; }
      const pt = e.target.closest("[data-porte]");
      if (pt) { p._porte = pt.dataset.porte; m.el.querySelectorAll("[data-porte]").forEach(b => b.classList.toggle("on", b === pt)); return; }
      if (e.target.closest("[data-todos]")) { guardar(); todos = true; m.el.querySelector("#fxCampos").innerHTML = corpo(); e.target.closest("[data-todos]").remove(); return; }
    });
    const rascunho = {};
    const guardar = () => { for (const el of form.querySelectorAll("input[name],textarea[name]")) rascunho[el.name] = el.value; };
    form.addEventListener("input", guardar);
    form.addEventListener("submit", async ev => {
      ev.preventDefault(); guardar();
      const v = {};
      for (const [k, val] of Object.entries(rascunho)) { const t = val.trim(); if (t !== String(p[k] ?? "")) v[k] = t || null; }
      if (p._porte && p._porte !== p.porte) v.porte = p._porte;
      const bt = form.querySelector("[type=submit]");
      if (!Object.keys(v).length) { m.close(); return; }
      bt.disabled = true;
      try { const antes = faltando(p).length; await db.savePet({ id: p.id, ...v }); Object.assign(p, v); delete p._porte;
        m.close(); const agora = faltando(p).length;
        if (antes && !agora) { feitasAgora++; U.toast(`Ficha de ${p.nome || "pet"} completa! 🎉`);
          const card = U.$(".fx-card:not(.atras)", root); if (card) card.classList.add("completou");
          setTimeout(() => sair(1, () => { if (modo === "todas") pulados.add(p.id); pintar(); }), 650); }
        else { U.toast(agora ? `Salvo. ${agora > 1 ? "Faltam" : "Falta"} ${U.plural(agora, "item", "itens")}.` : "Salvo"); pintar(); } }
      catch (err) { bt.disabled = false; U.toast(U.erroTxt("salvar", err)); }
    });
  }

  // ---------- foto (no cartão ou no formulário) ----------
  let alvo = null;
  root.addEventListener("click", e => {
    const f = e.target.closest("[data-foto]"); if (f) { alvo = f.dataset.foto; U.$("#fxFile", root).click(); return; }
    const a = e.target.closest("[data-acao]"); if (a) { a.dataset.acao === "depois" ? depois() : preencher(); return; }
    const md = e.target.closest("[data-modo]"); if (md) { modo = md.dataset.modo; sessionStorage.setItem("petlar_fichas_modo", modo); idx = 0; pintar(); return; }
    const qm = e.target.closest("[data-quem]"); if (qm) { quem = qm.dataset.quem; sessionStorage.setItem("petlar_fichas_quem", quem); idx = 0; pintar(); return; }
    if (e.target.closest("[data-recomecar]")) { pulados = new Set(); guardarPulados(); idx = 0; pintar(); }
  });
  U.$("#fxFile", root).addEventListener("change", async e => {
    const file = e.target.files[0]; e.target.value = ""; if (!file || !alvo) return;
    const x = lista.find(i => i.pet.id === alvo); if (!x) return;
    try { const blob = await enquadrar(file); if (!blob) return;
      U.toast("Enviando a foto…"); const path = await db.uploadFoto(x.pet.id, blob); await db.savePet({ id: x.pet.id, foto_path: path });
      x.pet.foto_path = path; Object.assign(fotos, await db.fotoUrls([path]).catch(() => ({})));
      document.querySelectorAll(".modal [data-foto]").forEach(b => { b.innerHTML = `${ic("camera")} Trocar foto`; });
      U.toast(faltando(x.pet).length ? "Foto salva" : `Ficha de ${x.pet.nome || "pet"} completa! 🎉`); pintar(); }
    catch (err) { U.toast(U.erroTxt("enviar a foto", err)); }
  });
  pintar();
}
