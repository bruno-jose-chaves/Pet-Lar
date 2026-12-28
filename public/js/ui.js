// Utilitários de interface e formatação (sem dependências)
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const brl = v => "R$ " + Math.round(Number(v) || 0).toLocaleString("pt-BR");
export const brl2 = v => { v = Number(v) || 0; return "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };

export function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
export const today = () => iso(new Date());
export function pd(s) { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); }
export function fmt(s) { const d = typeof s === "string" ? pd(s) : s; return d ? String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") : ""; }
export function fmtY(s) { const d = typeof s === "string" ? pd(s) : s; return d ? fmt(d) + "/" + d.getFullYear() : ""; }
export function periodo(a, b) { if (!a) return ""; if (!b || a === b) return fmt(a); return fmt(a) + " a " + fmt(b); }
// L-21: mensagem de erro padrão, sem texto técnico em inglês
export const erroTxt = (oque, e) => { const m = String(e?.message || "");
  if (!m || /fetch|network|load failed|timeout|offline/i.test(m)) return `Não consegui ${oque}. Confira a internet e tente de novo.`;
  if (/duplicate|violates|constraint|row-level|policy|jwt|permission|column|relation|syntax|undefined|null/i.test(m)) return `Não consegui ${oque}. Tente de novo; se repetir, avise o Bruno.`;
  return `Não consegui ${oque}: ${m}`; };
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export function addDays(s, n) { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); }
export function relTime(ts) {
  if (!ts) return ""; const diff = (Date.now() - new Date(ts).getTime()) / 1000;
  if (diff < 60) return "agora"; if (diff < 3600) return Math.floor(diff / 60) + " min";
  if (diff < 86400) return Math.floor(diff / 3600) + " h"; const d = Math.floor(diff / 86400); return d + (d > 1 ? " dias" : " dia");
}

export const SERVICOS = { visitas: "Visitas", pacote: "Pacote mensal", estendida: "Visita estendida", hosp: "Hospedagem", banho: "Banho em casa" };
export const STATUS = { rascunho: "Rascunho", enviada: "Enviada", aceita: "Aceita", recusada: "Recusada", expirada: "Expirada", cancelada: "Cancelada" };
export const PORTE_TXT = { P: "Pequeno", M: "Médio", G: "Grande", GG: "Gigante" };
export const ESPECIE = { cao: "Cão", gato: "Gato", outro: "Exótico" };
// "Cão médio" · "Gato" · "Calopsita" (exótico mostra o bicho, que fica no campo raça)
export const tipoPet = p => p?.especie === "gato" ? "Gato" : p?.especie === "outro" ? (((p.raca || "").trim().replace(/^./, c => c.toUpperCase())) || "Exótico") : ("Cão " + (PORTE_TXT[p?.porte] || "").toLowerCase()).trim();
export const iconePet = p => p?.especie === "gato" ? "gato" : p?.especie === "outro" ? "exotico" : "cao";
export const descPet = p => [tipoPet(p), p?.especie === "outro" ? "" : p?.raca].filter(Boolean).join(" · ");
export const semNomePet = p => p?.especie === "gato" ? "Gato sem nome" : p?.especie === "outro" ? "Exótico sem nome" : "Cão sem nome";
export const pill = st => `<span class="pill ${st}">${STATUS[st] || st}</span>`;
export const svcPill = sv => `<span class="pill ${sv}">${SERVICOS[sv] || sv}</span>`;

export const PAW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 8.5C3.6 9.5 3.2 13 4.3 15.2c1.4-.4 2.2-2.6 2.2-4.8z" fill="#B88A66"/><path d="M18.8 8.5c1.6 1 2 4.5.9 6.7-1.4-.4-2.2-2.6-2.2-4.8z" fill="#B88A66"/><circle cx="12" cy="13" r="6.5" fill="#EBD2B7"/><ellipse cx="12" cy="15.6" rx="3.1" ry="2.4" fill="#F9EFE3"/><ellipse cx="12" cy="14.3" rx="1.3" ry=".9" fill="#5A3B2A"/><circle cx="9.5" cy="11.9" r=".85" fill="#5A3B2A"/><circle cx="14.5" cy="11.9" r=".85" fill="#5A3B2A"/><path d="M12 15.2v1.1M10.6 16.7c.5.5 2.3.5 2.8 0" fill="none" stroke="#5A3B2A" stroke-width=".8" stroke-linecap="round"/></svg>`;
// v2.39 · sem foto, a ilustração segue a espécie (antes era sempre o cachorro)
export const PAW_GATO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.4 5.2l4.4 4.3-4.6 2.3z" fill="#B88A66"/><path d="M18.6 5.2l-4.4 4.3 4.6 2.3z" fill="#B88A66"/><path d="M6.4 7.3l2 2-2.1 1z M17.6 7.3l-2 2 2.1 1z" fill="#E9B9A0"/><circle cx="12" cy="13.4" r="6.6" fill="#EBD2B7"/><ellipse cx="12" cy="15.8" rx="2.7" ry="2" fill="#F9EFE3"/><ellipse cx="9.4" cy="12.3" rx=".75" ry="1" fill="#5A3B2A"/><ellipse cx="14.6" cy="12.3" rx=".75" ry="1" fill="#5A3B2A"/><path d="M11.1 14.5h1.8l-.9 1z" fill="#5A3B2A"/><path d="M12 15.5v.5M10.9 16.5c.5.4 1.7.4 2.2 0M8.4 15.3H5.6M8.5 16.3l-2.6.7M15.6 15.3h2.8M15.5 16.3l2.6.7" fill="none" stroke="#5A3B2A" stroke-width=".55" stroke-linecap="round"/></svg>`;
export const PAW_EXO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.3 7.4c-.9-1.9-.4-3.7 1.2-4.6-.3 1.6.3 2.8 1.2 3.8M13.1 7c.3-1.7 1.4-2.7 2.9-2.8-.8 1-1.1 2.1-1.1 3.2" fill="none" stroke="#C9A24A" stroke-width="1.2" stroke-linecap="round"/><circle cx="12" cy="13.3" r="6.6" fill="#F2DFA6"/><circle cx="8.6" cy="14.6" r="1.35" fill="#E59A73"/><circle cx="15.4" cy="14.6" r="1.35" fill="#E59A73"/><circle cx="9.8" cy="12" r=".85" fill="#5A3B2A"/><circle cx="14.2" cy="12" r=".85" fill="#5A3B2A"/><path d="M10.8 13.3h2.4l-1.2 2.4z" fill="#B88A66"/></svg>`;
export const petAv = especie => especie === "gato" ? PAW_GATO : especie === "outro" ? PAW_EXO : PAW;
export const USER = `<svg viewBox="0 0 24 24" fill="none" stroke="#6E7F63" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c1.3-3.6 4-5.4 7-5.4s5.7 1.8 7 5.4"/></svg>`;

export function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

export function toast(msg, ms = 3000) {
  document.querySelectorAll(".toast").forEach(x => x.remove());
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}

// Aviso com botão (ex.: "Desfazer"). O botão some quando o aviso some.
export function toastAcao(msg, label, fn, ms = 6000) {
  document.querySelectorAll(".toast").forEach(x => x.remove());
  const t = document.createElement("div"); t.className = "toast acao"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg)}</span><button type="button">${esc(label)}</button>`;
  t.querySelector("button").addEventListener("click", () => { t.remove(); fn(); });
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}
export function diasDesde(iso) { if (!iso) return null; return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)); }

export function skeleton(n = 4, cls = "sk-item") { return `<div class="list">${Array.from({ length: n }, () => `<div class="sk ${cls}"></div>`).join("")}</div>`; }

// L-35 · prende o Tab dentro de uma janela aberta e devolve o foco a quem a abriu ao fechar.
const FOCAVEIS = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])';
export function prenderFoco(caixa) {
  const antes = document.activeElement;
  const itens = () => [...caixa.querySelectorAll(FOCAVEIS)].filter(e => e.offsetParent !== null || e === document.activeElement);
  const onKey = e => {
    if (e.key !== "Tab") return;
    const l = itens(); if (!l.length) { e.preventDefault(); caixa.focus(); return; }
    const i = l.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); l[l.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === l.length - 1)) { e.preventDefault(); l[0].focus(); }
  };
  if (!caixa.hasAttribute("tabindex")) caixa.setAttribute("tabindex", "-1");
  document.addEventListener("keydown", onKey, true);
  requestAnimationFrame(() => { const l = itens(); const alvo = l.find(e => !e.matches("[data-close],[data-v=x]")) || l[0] || caixa; if (!caixa.contains(document.activeElement)) alvo.focus({ preventScroll: true }); });
  return () => { document.removeEventListener("keydown", onKey, true); if (antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); };
}

// Modal simples. Retorna {el, close}. onClose opcional.
export function modal(html, { onClose } = {}) {
  const bg = document.createElement("div"); bg.className = "modal-bg";
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  const el = bg.querySelector(".modal"); const h = el.querySelector("h3,h2");
  if (h) { h.id ||= "mdl-" + Math.random().toString(36).slice(2, 8); el.setAttribute("aria-labelledby", h.id); }
  let soltar = () => {};
  const close = () => { if (!bg.isConnected) return; bg.remove(); document.removeEventListener("keydown", onKey); soltar(); onClose && onClose(); };
  const onKey = e => { if (e.key === "Escape") close(); };
  bg.addEventListener("click", e => { if (e.target === bg || e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(bg);
  soltar = prenderFoco(el);
  return { el, close };
}

export function confirmDialog(msg, { ok = "Confirmar", danger = false } = {}) {
  return new Promise(res => {
    const m = modal(`<h3>${esc(msg)}</h3><div class="acts"><button class="btn ${danger ? "danger" : "primary"}" data-ok>${esc(ok)}</button><button class="btn soft" data-close>Cancelar</button></div>`, { onClose: () => res(false) });
    m.el.querySelector("[data-ok]").addEventListener("click", () => { res(true); m.close(); });
  });
}

// Carrega um script uma vez só (bibliotecas pesadas só quando precisa)
const loaded = {};
export function loadScript(src) {
  return loaded[src] ||= new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error("Falha ao carregar " + src)); }; document.head.appendChild(s); });
}

export function blobToDataURL(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); }); }
export async function dataURLToBlob(u) { return (await fetch(u)).blob(); }

export function waLink(phone, text) {
  const d = String(phone || "").replace(/\D/g, "");
  const num = d ? (d.length <= 11 ? "55" + d : d) : "";
  return `https://wa.me/${num}?text=${encodeURIComponent(text || "")}`;
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok; }
}

// Compartilha arquivo (iPhone: tela de compartilhar → WhatsApp). Sem suporte: baixa.
export async function shareOrDownload(blob, name, type) {
  const file = new File([blob], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "shared"; }
    catch (e) { if (e && e.name === "AbortError") return "cancelled"; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
  return "downloaded";
}

// ---------- aniversário do pet: 'AAAA-MM-DD', ou '---MM-DD' quando não se sabe o ano (o ano vira '--') ----------
export function anivTexto(v) {
  const m = /^(\d{4}|--)-(\d{2})-(\d{2})$/.exec(v || ""); if (!m) return "";
  const dia = new Date(2000, Number(m[2]) - 1, Number(m[3])).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
  if (m[1] === "--") return dia;
  const n = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])), h = new Date();
  let meses = (h.getFullYear() - n.getFullYear()) * 12 + h.getMonth() - n.getMonth() - (h.getDate() < n.getDate() ? 1 : 0);
  const idade = meses < 0 ? "" : meses < 12 ? `${meses} ${meses === 1 ? "mês" : "meses"}` : `${Math.floor(meses / 12)} ${Math.floor(meses / 12) === 1 ? "ano" : "anos"}`;
  return `${dia} de ${m[1]}${idade ? ` (${idade})` : ""}`;
}
// dias até o próximo aniversário (0 = hoje)
export function diasAteAniv(v) {
  const m = /^(\d{4}|--)-(\d{2})-(\d{2})$/.exec(v || ""); if (!m) return null;
  const h = new Date(); h.setHours(0, 0, 0, 0);
  let a = new Date(h.getFullYear(), Number(m[2]) - 1, Number(m[3])); if (a < h) a = new Date(h.getFullYear() + 1, Number(m[2]) - 1, Number(m[3]));
  return Math.round((a - h) / 864e5);
}
// campos do formulário: dia, mês e ano (o ano pode ser "não sei")
export function anivCampos(v, nome = "aniv") {
  const m = /^(\d{4}|--)-(\d{2})-(\d{2})$/.exec(v || ""); const ano = m && m[1] !== "--" ? m[1] : "";
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const y = new Date().getFullYear(), op = (val, txt, sel) => `<option value="${val}"${sel ? " selected" : ""}>${txt}</option>`;
  return `<div class="aniv-sel">
    <select name="${nome}_d" aria-label="Dia">${op("", "Dia", !m)}${Array.from({ length: 31 }, (_, i) => op(String(i + 1).padStart(2, "0"), i + 1, m && Number(m[3]) === i + 1)).join("")}</select>
    <select name="${nome}_m" aria-label="Mês">${op("", "Mês", !m)}${MES.map((t, i) => op(String(i + 1).padStart(2, "0"), t, m && Number(m[2]) === i + 1)).join("")}</select>
    <select name="${nome}_a" aria-label="Ano">${op("", "Não sei o ano", !ano)}${Array.from({ length: 26 }, (_, i) => op(String(y - i), y - i, ano === String(y - i))).join("")}</select></div>`;
}
export function anivDoForm(fd, nome = "aniv") {
  const d = String(fd.get(nome + "_d") || ""), m = String(fd.get(nome + "_m") || ""), a = String(fd.get(nome + "_a") || "");
  if (!d || !m) return null;
  const dt = new Date(Number(a || 2000), Number(m) - 1, Number(d)); if (dt.getDate() !== Number(d)) return null; // ex.: 31 de abril
  return `${a || "--"}-${m}-${d}`;
}
// idade escrita só com número ("4") vira "4 anos"; texto livre ("8 meses") fica como está
export function idadeTxt(v) {
  const t = String(v ?? "").trim(); if (!t) return "";
  const m = /^(\d+)(?:[.,](\d+))?$/.exec(t); if (!m) return t;
  if (m[2]) return `${t.replace(".", ",")} anos`;
  return Number(m[1]) === 1 ? "1 ano" : `${m[1]} anos`;
}

// L-40 · rolagem suave só para quem não pediu "reduzir movimento"
export const suave = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

// v2.16 · seções dentro de uma aba (Propostas: Em aberto/Cobrar/Reconfirmar/Todas · Clientes: Tutores/Pets/Incompletos)
export function secoes(itens, atual, rotulo = "Seções") {
  return `<nav class="secoes" aria-label="${esc(rotulo)}">${itens.map(([k, t, href]) => `<a class="sec-b ${k === atual ? "on" : ""}" href="${href}" data-sec="${k}"${k === atual ? ' aria-current="page"' : ""}>${esc(t)}<b class="sec-n hide" data-secn="${k}"></b></a>`).join("")}</nav>`;
}
export function contarSecao(root, k, n) { const b = root.querySelector(`[data-secn="${k}"]`); if (b) { b.textContent = n; b.classList.toggle("hide", !n); } }
export const secCli = g => [["tutores", "Tutores", "#/tutores"], ["pets", "Pets", "#/pets"], ...(g ? [["completar", "Incompletos", "#/completar"]] : [])];

// ---------- v2.27 · busca sem acento e telefone padronizado ----------
// "Chloé" = "chloe"; "(47) 99643-0203" = "4799643 0203"
export const norm = t => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const digitos = t => String(t ?? "").replace(/\D/g, "");
// distância de edição pequena (para erro de digitação: "luis" acha "luiz")
function perto(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, dif = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++dif > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return dif + (a.length - i) + (b.length - j) <= 1;
}
// a busca bate se cada palavra aparece (ou quase, com 1 letra diferente) em algum dos textos, ou se os números do telefone batem
export function casa(q, ...textos) {
  const nq = norm(q).trim(); if (!nq) return true;
  let dq = digitos(q); if (dq.length >= 12 && dq.startsWith("55")) dq = dq.slice(2);
  const txt = norm(textos.filter(Boolean).join(" ")), pals = txt.split(/[^a-z0-9]+/).filter(Boolean);
  if (dq.length >= 4 && textos.some(t => digitos(t).includes(dq))) return true;
  return nq.split(/\s+/).every(w => txt.includes(w) || (w.length >= 4 && pals.some(p => perto(w, p) || (p.length > w.length && perto(w, p.slice(0, w.length))))));
}
// (47) 99999-9999 · tira +55, espaços e marcas invisíveis que vêm do WhatsApp
export function fmtFone(v) {
  const s = String(v ?? "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim(); let d = digitos(s);
  if (!d) return s;
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return s;
}
// v2.30 · quando não se sabe o nome de quem fez, mostra um apelido curto do e-mail ("larissatrindade@…" → "Larissatrindade" vira no máximo 12 letras)
export function apelido(email) {
  const p = String(email || "").split("@")[0].split(/[._\-0-9]+/).filter(Boolean)[0] || ""; if (!p) return "";
  const c = p.length > 12 ? p.slice(0, 11) + "…" : p; return c[0].toUpperCase() + c.slice(1);
}
