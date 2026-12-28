// Pet Lar · painel — roteador, login e moldura do app
import { $, esc, toast, modal, fmtFone } from "./ui.js";
import { perfil, gestao, cuidador, PAPEIS } from "./perfil.js";

import { ic } from "./icones.js";
import { DIARIO_ATIVO } from "./config.js";
const svg = k => ic(k);

// rota → módulo (cada tela é carregada só quando abre)
const ROUTES = [
  { re: /^#?\/?(hoje)?$/, mod: "hoje", nav: "hoje", title: "Hoje" },
  { re: /^#\/propostas(?:\/(aguardando))?$/, mod: "cobrar", nav: "propostas", title: "Propostas" }, // v2.21: A fazer · Aguardando
  { re: /^#\/propostas\/(todas)$/, mod: "propostas", nav: "propostas", title: "Propostas" },
  { re: /^#\/propostas\/aceitas$/, mod: "aceitas", nav: "propostas", title: "Propostas" }, // v2.25
  { re: /^#\/propostas\/aberto$/, ir: () => "#/propostas/aguardando" },
  { re: /^#\/proposta\/(nova|[\w-]+)(?:\/(duplicar|enviar|editar))?$/, mod: "proposta", nav: "propostas", title: "Proposta", wide: true },
  { re: /^#\/pets$/, mod: "pets", nav: "clientes", title: "Clientes" },
  { re: /^#\/pet\/(novo|[\w-]+)$/, mod: "pet", nav: "clientes", title: "Pet" },
  { re: /^#\/tutores$/, mod: "tutores", nav: "clientes", title: "Clientes" },
  { re: /^#\/tutor\/(novo|[\w-]+)$/, mod: "tutor", nav: "clientes", title: "Tutor" },
  { re: /^#\/agenda$/, mod: "agenda", nav: "agenda", title: "Agenda" },
  { re: /^#\/financeiro$/, mod: "financeiro", nav: "financeiro", title: "Financeiro" },
  { re: /^#\/config$/, mod: "config", nav: "mais", title: "Configurações" },
  { re: /^#\/ajuda$/, mod: "ajuda", nav: "mais", title: "Como usar" },
  { re: /^#\/cobrar(?:\/reconfirmar)?$/, ir: () => "#/propostas" }, // endereços antigos
  DIARIO_ATIVO ? { re: /^#\/diario\/([\w-]+)$/, mod: "diario", nav: "hoje", title: "Diário" }
    : { re: /^#\/diario\/([\w-]+)$/, ir: () => "#/proposta/" + location.hash.split("/")[2] }, // v2.27: relatório de visita em espera
  { re: /^#\/clientes$/, ir: () => { try { return localStorage.getItem("petlar_clientes_sec") || "#/tutores"; } catch { return "#/tutores"; } } },
  { re: /^#\/completar$/, mod: "completar", nav: "clientes", title: "Clientes" },
  { re: /^#\/fichas$/, mod: "fichas", nav: "clientes", title: "Fichas" }, // v2.26
  { re: /^#\/precos$/, mod: "precos", nav: "mais", title: "Tabela de preços" }, // v2.24
  // v2.24 · quem cuida (papel "cuidador"): só estas telas
  { re: /^#\/equipe$/, mod: "equipe", nav: "eagenda", title: "Agenda" },
  { re: /^#\/equipe\/(pets|receber)$/, mod: "equipe", nav: "e", title: "Pet Lar" },
  { re: /^#\/equipe\/(pet|servico)\/([\w-]+)$/, mod: "equipe", nav: "e", title: "Pet Lar" },
];
const SO_CUIDADOR_OK = new Set(["equipe", "config"]);
// telas só da gestão (admin e gestora); o banco também bloqueia
const SO_GESTAO = new Set(["propostas", "financeiro", "cobrar", "completar", "precos", "aceitas"]); // v2.30: Aceitas mostra valores

let current = null; // {destroy}
let session = null;
let navGuard = null;
let lastHash = location.hash; // função async que pode bloquear a saída (alterações não salvas)
export function setNavGuard(fn) { navGuard = fn; }
export function replaceHash(h) { history.replaceState(null, "", h); lastHash = h; }

function shell() {
  if (cuidador()) return shellCuidador();
  const g = gestao();
  // v2.16: 5 abas + Mais. Propostas reúne Respostas; Clientes reúne Tutores, Pets e Completar cadastros.
  const top = [["hoje", "Hoje"], g && ["propostas", "Propostas"], ["agenda", "Agenda"], ["clientes", "Clientes"], g && ["financeiro", "Financeiro"], g && ["precos", "Preços"], ["config", "Configurações"], ["ajuda", "Como usar"]].filter(Boolean);
  const bottom = g ? [["hoje", "Hoje"], ["propostas", "Propostas"], ["agenda", "Agenda"], ["clientes", "Clientes"], ["financeiro", "Financeiro"]] : [["hoje", "Hoje"], ["agenda", "Agenda"], ["clientes", "Clientes"]];
  const ico = k => svg(k === "clientes" ? "tutores" : k);
  document.body.classList.toggle("papel-assistente", !g);
  $("#root").innerHTML = `<div class="app">
    <header class="appbar">
      <a class="brand" href="#/hoje"><img src="/assets/avatar.webp" alt="" width="36" height="36"><img class="wm-img" src="/assets/wordmark.webp" alt="Pet Lar" width="106" height="24"></a>
      <span class="page-title" id="pageTitle"></span>
      <nav class="topnav" aria-label="Menu">${top.map(([k, t]) => `<a href="#/${k}" data-nav="${k}">${t}${k === "propostas" ? '<i class="badge-n hide" data-badge></i>' : ""}</a>`).join("")}</nav>
      <span class="sp"></span><span class="save-state" id="saveState"></span>
    </header>
    <main class="view" id="view"></main>
    <nav class="bottomnav" aria-label="Menu">
      ${bottom.map(([k, t]) => `<a href="#/${k}" data-nav="${k}">${ico(k)}<span>${t}</span>${k === "propostas" ? '<i class="badge-n hide" data-badge></i>' : ""}</a>`).join("")}
      <a href="#" data-nav="mais" id="navMais">${svg("mais")}<span>Mais</span></a>
    </nav></div>`;
  $("#navMais").addEventListener("click", e => {
    e.preventDefault();
    const m = modal(`<h3>Mais</h3><div class="acts">
      <a class="btn soft" href="#/fichas" data-close>${ic("pets")} Fichas dos pets</a>
      ${g ? `<a class="btn soft" href="#/precos" data-close>${ic("financeiro")} Tabela de preços</a>` : ""}
      <a class="btn soft" href="#/config" data-close>${ic("config")} Configurações</a>
      <a class="btn soft" href="#/ajuda" data-close>${ic("ajuda")} Como usar</a>
      <p class="muted" style="margin:4px 0 0;text-align:center">${esc(perfil.email || "")} · ${esc(PAPEIS[perfil.papel]?.nome || "")}</p>
      <button class="btn danger" data-sair>${ic("sair")} Sair</button></div>`);
    m.el.querySelector("[data-sair]").addEventListener("click", async () => { m.close(); await sair(); });
  });
}

// v2.24 · menu de quem cuida: Agenda, Pets e A receber (nada de propostas, clientes ou financeiro da Pet Lar)
function shellCuidador() {
  const itens = [["equipe", "eagenda", "agenda", "Agenda"], ["equipe/pets", "epets", "pets", "Pets"], ["equipe/receber", "ereceber", "financeiro", "A receber"]];
  document.body.classList.add("papel-assistente", "papel-cuidador");
  $("#root").innerHTML = `<div class="app">
    <header class="appbar">
      <a class="brand" href="#/equipe"><img src="/assets/avatar.webp" alt="" width="36" height="36"><img class="wm-img" src="/assets/wordmark.webp" alt="Pet Lar" width="106" height="24"></a>
      <span class="page-title" id="pageTitle"></span>
      <nav class="topnav" aria-label="Menu">${itens.map(([h, k, , t]) => `<a href="#/${h}" data-nav="${k}">${t}</a>`).join("")}<a href="#/config" data-nav="mais">Minha conta</a></nav>
      <span class="sp"></span><span class="save-state" id="saveState"></span>
    </header>
    <main class="view" id="view"></main>
    <nav class="bottomnav" aria-label="Menu">
      ${itens.map(([h, k, i, t]) => `<a href="#/${h}" data-nav="${k}">${svg(i)}<span>${t}</span></a>`).join("")}
      <a href="#" data-nav="mais" id="navMais">${svg("mais")}<span>Mais</span></a>
    </nav></div>`;
  $("#navMais").addEventListener("click", e => {
    e.preventDefault();
    const m = modal(`<h3>Mais</h3><div class="acts">
      <a class="btn soft" href="#/config" data-close>${ic("config")} Minha conta e senha</a>
      <p class="muted" style="margin:4px 0 0;text-align:center">${esc(perfil.email || "")} · ${esc(PAPEIS[perfil.papel]?.nome || "")}</p>
      <button class="btn danger" data-sair>${ic("sair")} Sair</button></div>`);
    m.el.querySelector("[data-sair]").addEventListener("click", async () => { m.close(); await sair(); });
  });
}

export async function sair() { const { sb } = await import("./db.js"); await sb.auth.signOut(); location.hash = "#/hoje"; }

// contador de "A fazer" no menu (cobrar resposta + serviço chegando)
let badgeT = 0;
async function atualizarBadge() {
  if (Date.now() - badgeT < 15000) return; badgeT = Date.now();
  try {
    const [db, A] = await Promise.all([import("./db.js"), import("./acoes.js")]);
    const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), ate = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const [set, todas, rec] = await Promise.all([db.getSettings(), db.propostasEnviadas(), db.propostasParaReconfirmar(hoje, ate).catch(() => [])]);
    const n = A.fila(todas, rec, set).aFazer; // v2.21: o número no menu é o mesmo de "A fazer"
    document.querySelectorAll("[data-badge]").forEach(b => { b.textContent = n; b.classList.toggle("hide", !n); });
  } catch { }
}
window.addEventListener("petlar:propostas", () => { badgeT = 0; atualizarBadge(); });
let aberturas = 0; // v2.33 · L-43
async function route() {
  const h = location.hash || "#/hoje";
  if (navGuard && h !== lastHash) {
    const ok = await navGuard(); if (!ok) { history.replaceState(null, "", lastHash); return; }
  }
  navGuard = null; lastHash = h;
  let r = ROUTES.find(x => x.re.test(h)) || ROUTES[0];
  if (r.ir) { location.replace(r.ir()); return; } // #/clientes → última seção usada
  const params = (h.match(r.re) || []).slice(1);
  if (cuidador() && !SO_CUIDADOR_OK.has(r.mod)) { location.replace("#/equipe"); return; } // quem cuida só vê as telas dela
  if (!cuidador() && r.mod === "equipe") { location.replace("#/hoje"); return; }
  if (!gestao() && SO_GESTAO.has(r.mod)) { location.replace("#/hoje"); return; }
  if (!gestao() && r.mod === "proposta" && (/\/nova$|\/enviar$|\/duplicar$/.test(location.hash))) { location.replace("#/hoje"); return; } // v2.30
  if (!gestao() && r.mod === "proposta") r = { ...r, mod: "servico", title: "Serviço", wide: false };
  if (current && current.destroy) { try { current.destroy(); } catch { } }
  current = null;
  document.body.classList.toggle("editing", r.mod === "proposta");
  const navAtual = r.mod === "equipe" ? (params[0] === "pets" || params[0] === "pet" ? "epets" : params[0] === "receber" ? "ereceber" : "eagenda") : r.nav;
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === navAtual));
  if (r.nav === "clientes" && ["tutores", "pets", "completar"].includes(r.mod)) try { localStorage.setItem("petlar_clientes_sec", "#/" + r.mod); } catch { }
  const mais = document.getElementById("navMais"); if (mais) mais.classList.toggle("on", !document.querySelector(".bottomnav a.on:not(#navMais)"));
  // v2.36 · L-44: cada tela ganha uma área principal nova. Ouvintes de toque e respostas atrasadas da tela anterior
  // ficam presos na área velha (fora da página) e não disparam nem escrevem na tela nova.
  const velha = $("#view"); if (!velha) return; // ainda na tela de entrar: o painel abre a rota depois do login
  const view = velha.cloneNode(false); velha.replaceWith(view);
  view.className = "view" + (r.wide ? " wide" : ""); $("#pageTitle").textContent = r.title; $("#saveState").textContent = "";
  seguirTitulo(view);
  view.innerHTML = `<div class="list" style="padding:${r.wide ? "18px" : "0"}"><div class="sk" style="height:34px;width:200px;margin:6px 0 10px"></div><div class="sk sk-item"></div><div class="sk sk-item"></div><div class="sk sk-item"></div></div>`;
  window.scrollTo(0, 0);
  if (gestao()) atualizarBadge();
  // v2.33 · L-43: trocar de tela rápido deixava a tela anterior (ainda carregando) escrever "Não consegui abrir esta tela"
  // por cima da nova. Cada abertura ganha um número; o que chega atrasado de uma abertura velha é ignorado.
  const minha = ++aberturas;
  try {
    const mod = await import(`./pages/${r.mod}.js`);
    if (minha !== aberturas || (location.hash !== h && !(h === "#/hoje" && !location.hash))) return; // trocou de rota enquanto carregava
    const c = await mod.mount(view, { params, session }) || null;
    if (minha !== aberturas) { try { c?.destroy?.(); } catch { } return; }
    current = c;
  } catch (e) {
    if (minha !== aberturas) return; // erro da tela que já foi trocada: não mostra por cima da nova
    console.error(e);
    view.innerHTML = `<div class="empty" style="margin:18px">Não consegui abrir esta tela.<br><small>${esc(e.message || e)}</small><br><button class="btn soft" onclick="location.reload()">Tentar de novo</button></div>`;
  }
}

// ---------- login ----------
function loginView(msg, err) {
  document.body.classList.remove("editing");
  $("#root").innerHTML = `<div class="login"><div class="box">
    <img src="/assets/logo-petlar.webp" alt="Pet Lar" width="210">
    <form id="fLogin" autocomplete="on">
      <label class="f">E-mail<input type="email" name="email" required autocomplete="username" inputmode="email" style="width:100%;min-height:46px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:16px"></label>
      <label class="f">Senha<input type="password" name="senha" required autocomplete="current-password" style="width:100%;min-height:46px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:16px"></label>
      <button class="btn primary" type="submit">Entrar</button>
      <div class="links"><button class="x" type="button" id="lPrimeiro">Primeiro acesso</button><button class="x" type="button" id="lEsqueci">Esqueci a senha</button></div>
      ${msg ? `<p class="msg ${err ? "err" : ""}">${esc(msg)}</p>` : ""}
    </form></div></div>`;
  const f = $("#fLogin");
  const val = () => ({ email: f.email.value.trim().toLowerCase(), senha: f.senha.value });
  f.addEventListener("submit", async e => {
    e.preventDefault(); const { email, senha } = val(); const b = f.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Entrando…";
    const { sb } = await import("./db.js");
    const { error } = await sb.auth.signInWithPassword({ email, password: senha });
    if (error) loginView(error.message.includes("confirm") ? "Confirme o e-mail antes de entrar (veja a caixa de entrada)." : "E-mail ou senha incorretos.", true);
  });
  $("#lPrimeiro").addEventListener("click", async () => {
    const { email, senha } = val();
    if (!email || senha.length < 8) { loginView("Para o primeiro acesso, digite seu e-mail e crie uma senha (mínimo 8 caracteres) e toque em “Primeiro acesso”.", true); return; }
    const { sb } = await import("./db.js");
    const { data: ok } = await sb.rpc("email_autorizado", { p_email: email });
    if (!ok) { loginView("Este e-mail ainda não tem acesso. Peça para incluir em Configurações.", true); return; }
    const { data, error } = await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: location.origin } });
    if (error) { loginView(error.message.includes("registered") ? "Este e-mail já tem cadastro. Use “Entrar” ou “Esqueci a senha”." : error.message, true); return; }
    if (!data.session) loginView("Pronto! Enviamos um link de confirmação para " + email + ". Toque nele e depois entre aqui com a senha.");
  });
  $("#lEsqueci").addEventListener("click", async () => {
    const { email } = val(); if (!email) { loginView("Digite seu e-mail e toque em “Esqueci a senha”.", true); return; }
    const { sb } = await import("./db.js");
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
    loginView("Se o e-mail tiver acesso, chega um link para criar uma nova senha.");
  });
}

function novaSenha() {
  const m = modal(`<h3>Criar nova senha</h3><form id="fNova"><label class="f">Nova senha<input type="password" name="s" minlength="8" required autocomplete="new-password"></label><div class="acts"><button class="btn primary">Salvar senha</button></div></form>`);
  m.el.querySelector("form").addEventListener("submit", async e => {
    e.preventDefault(); const { sb } = await import("./db.js");
    const { error } = await sb.auth.updateUser({ password: e.target.s.value });
    if (error) toast(error.message); else { toast("Senha alterada"); m.close(); }
  });
}

let started = false;
async function entrar(s) {
  const { sb } = await import("./db.js");
  const { data: papel, error } = await sb.rpc("meu_papel");
  if (error) throw error;
  perfil.email = s.user?.email || null; perfil.papel = papel || null;
  // v2.30: o próprio nome (cada pessoa lê a sua linha em admins), para cumprimentar pelo nome
  if (papel) sb.from("admins").select("nome").eq("email", (perfil.email || "").toLowerCase()).maybeSingle().then(r => { perfil.nome = r.data?.nome || null; document.dispatchEvent(new CustomEvent("petlar:perfil")); }, () => {});
  if (!papel) {
    $("#root").innerHTML = `<div class="login"><div class="box"><img src="/assets/logo-petlar.webp" alt="Pet Lar" width="180"><p class="msg err">O e-mail ${esc(perfil.email || "")} não tem mais acesso ao painel. Fale com o administrador.</p><button class="btn soft" id="bSairX">Sair</button></div></div>`;
    $("#bSairX").onclick = sair; return;
  }
  if (gestao()) await baixasDoDia(sb); // v2.37 · antes da primeira tela, para ela já vir com as baixas do dia
  shell(); route();
  if (s.user?.user_metadata?.trocar_senha) trocarProvisoria();
}
// v2.37 · regra da Pet Lar: sinal pago na reserva, restante pago na entrega. O banco dá essas baixas (função baixa_entregas);
// o painel pede uma vez por dia neste aparelho. Sem a função no banco (ou sem resposta em 2,5 s), segue sem travar.
async function baixasDoDia(sb) {
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }), k = "petlar_baixas_dia";
  try { if (localStorage.getItem(k) === hoje) return; } catch { }
  try {
    const r = await Promise.race([sb.rpc("baixa_entregas"), new Promise(res => setTimeout(() => res({ error: "sem resposta" }), 2500))]);
    if (!r.error) try { localStorage.setItem(k, hoje); } catch { }
  } catch { }
}
// A-04: entrou com senha provisória → precisa criar a própria senha antes de usar o painel
function trocarProvisoria() {
  const m = modal(`<h3>Crie a sua senha</h3><p class="muted" style="margin-top:0">Você entrou com uma senha provisória. Escolha uma senha só sua para continuar.</p>
    <form id="fTroca"><label class="f">Nova senha<input type="password" name="s" minlength="8" required autocomplete="new-password"></label>
    <label class="f">Repita a senha<input type="password" name="r" minlength="8" required autocomplete="new-password"></label>
    <div class="acts"><button class="btn primary">Salvar minha senha</button></div></form>`, { onClose: () => setTimeout(() => { if (!trocou) trocarProvisoria(); }, 0) });
  let trocou = false;
  m.el.querySelector("form").addEventListener("submit", async e => {
    e.preventDefault(); const p = e.target.s.value;
    if (p.length < 8) return toast("Mínimo 8 caracteres.");
    if (p !== e.target.r.value) return toast("As duas senhas não são iguais.");
    const { sb } = await import("./db.js");
    const { error } = await sb.auth.updateUser({ password: p, data: { trocar_senha: false } });
    if (error) return toast(error.message.includes("different") ? "Use uma senha diferente da provisória." : error.message);
    trocou = true; toast("Senha criada"); m.close();
  });
}
async function start() {
  const { sb } = await import("./db.js");
  sb.auth.onAuthStateChange((ev, s) => {
    session = s;
    if (ev === "PASSWORD_RECOVERY") { setTimeout(novaSenha, 300); }
    if (!s) { started = false; loginView(); return; }
    if (!started) { started = true; entrar(s).catch(e => { started = false; console.error(e); loginView("Não consegui carregar seu acesso. Verifique a internet e tente de novo.", true); }); }
  });
  const { data } = await sb.auth.getSession();
  session = data.session;
  if (!session) loginView();
}

export const VERSAO = "2.37";

// L-39 · no celular, o nome da tela na barra de cima só aparece quando o título grande da página sai da tela.
let obsTit = null, obsMut = null;
function seguirTitulo(view) {
  const t = $("#pageTitle"); obsTit?.disconnect(); obsMut?.disconnect(); t.classList.remove("sob-h1");
  let alvo = null;
  const ligar = () => {
    const h = view.querySelector("h1.pg"); if (h === alvo) return; alvo = h; obsTit?.disconnect(); t.classList.remove("sob-h1");
    if (!h || !("IntersectionObserver" in window)) return;
    obsTit = new IntersectionObserver(([e]) => t.classList.toggle("sob-h1", e.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
    obsTit.observe(h);
  };
  ligar(); obsMut = new MutationObserver(ligar); obsMut.observe(view, { childList: true, subtree: true });
}
// L-15: erros inesperados viram uma linha na tabela "erros" (no máximo 5 por visita, sem repetir)
{ const vistos = new Set();
  const reg = (mensagem, pilha) => { const k = String(mensagem).slice(0, 80); if (!started || vistos.has(k) || vistos.size >= 5) return; vistos.add(k); import("./db.js").then(d => d.registrarErro({ mensagem, pilha, versao: VERSAO })).catch(() => {}); };
  window.addEventListener("error", e => reg(e.message || "erro", e.error?.stack));
  window.addEventListener("unhandledrejection", e => reg(e.reason?.message || String(e.reason), e.reason?.stack)); }

window.addEventListener("hashchange", () => { if (started) route(); });
window.addEventListener("beforeunload", e => { if (navGuard && window.__dirty) { e.preventDefault(); e.returnValue = ""; } });
// supabase.js é carregado com defer; o módulo roda depois dele
// v2.30 · L-42b: durante uma publicação, o navegador pode receber o app.js antigo no endereço da versão nova
// e guardar assim por 1 ano. O app confere o próprio carimbo: se o dos imports não bate com o do endereço,
// baixa de novo (sem cache) e recarrega uma vez. Fora do ar (sem carimbo, como nos testes) não faz nada.
const ESTAMPA = () => import("./config.js");
function appVelho() {
  try {
    const noEndereco = new URL(import.meta.url).searchParams.get("v");
    const nosImports = (String(ESTAMPA).match(/\?v=([0-9a-f]{10})/) || [])[1];
    if (!noEndereco || !nosImports || noEndereco === nosImports) return false;
    const k = "petlar_recarregou_" + noEndereco;
    if (sessionStorage.getItem(k)) return false; // já tentou uma vez: segue com o que tem
    sessionStorage.setItem(k, "1");
    fetch(import.meta.url, { cache: "reload" }).catch(() => {}).finally(() => location.reload());
    return true;
  } catch { return false; }
}
if (!appVelho()) start().catch(e => { console.error(e); $("#root").innerHTML = `<div class="login"><div class="box"><p class="msg err">Sem conexão com o servidor. Verifique a internet e recarregue.</p></div></div>`; });

// v2.27 · telefone padronizado assim que sai do campo: (47) 99999-9999
document.addEventListener("focusout", e => {
  const el = e.target; if (!el.matches?.('input[inputmode="tel"], input[type="tel"], input[name="whatsapp"], input[data-k="tutorWhats"]')) return;
  const v = fmtFone(el.value); if (v !== el.value) { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
});

// v2.29 · mostrar a senha: todo campo de senha (login, primeiro acesso, nova senha) ganha um olho para ver o que foi digitado
function olhoSenha(el) {
  if (el.dataset.olho) return; el.dataset.olho = "1";
  const w = document.createElement("span"); w.className = "senha-w"; el.parentNode.insertBefore(w, el); w.appendChild(el);
  const b = document.createElement("button"); b.type = "button"; b.className = "senha-olho"; b.setAttribute("aria-label", "Mostrar a senha"); b.setAttribute("aria-pressed", "false");
  b.innerHTML = svg("olho"); w.appendChild(b);
  b.addEventListener("click", () => { const ver = el.type === "password"; el.type = ver ? "text" : "password";
    b.setAttribute("aria-label", ver ? "Esconder a senha" : "Mostrar a senha"); b.setAttribute("aria-pressed", String(ver)); b.classList.toggle("on", ver); el.focus(); });
}
const procurarSenhas = r => r.querySelectorAll?.('input[type="password"]:not([data-olho])').forEach(olhoSenha);
procurarSenhas(document);
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.('input[type="password"]')) olhoSenha(n); else procurarSenhas(n); } })
  .observe(document.documentElement, { childList: true, subtree: true });

