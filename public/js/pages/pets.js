// Pets: ativos agora, próximos (confirmados) e todos
import * as U from "../ui.js";
import * as db from "../db.js";
import { gestao } from "../perfil.js";
import * as F from "../filtros.js";

export async function mount(root) {
  let aba = sessionStorage.getItem("petlar_aba_pets") || "ativos", q = "", items = [], mostrar = 30, esp = sessionStorage.getItem("petlar_pets_esp") || "";
  root.innerHTML = `<h1 class="pg">Clientes</h1>${U.secoes(U.secCli(gestao()), "pets")}
    <div class="chips" id="abas"><button class="chip" data-v="ativos">Com a gente agora</button><button class="chip" data-v="proximos">Próximos</button><button class="chip" data-v="todos">Todos</button></div>
    <div id="fbar"></div>
    <div class="toolbar" id="tb"><div class="grow search"><input type="text" id="q" aria-label="Buscar pet, raça ou tutor" placeholder="Pet, raça, tutor ou telefone" autocomplete="off"></div></div>
    <div class="chips hide" id="esp" aria-label="Espécie"><button class="chip" data-e="">Todos</button><button class="chip" data-e="cao">${"Cães"}</button><button class="chip" data-e="gato">Gatos</button><button class="chip" data-e="outro">Exóticos</button></div>
    <div id="lista">${U.skeleton(4)}</div><div class="more" id="more"></div>
    ${gestao() ? `<a class="btn primary fab" href="#/pet/novo">+ Novo pet</a>` : ""}`;
  if (gestao()) db.pendencias().then(x => U.contarSecao(root, "completar", db.totalPendencias(x))).catch(() => {});
  const hojeS = U.today();
  const proxServ = p => (p.proposta_pets || []).map(x => x.propostas).filter(x => x && x.status === "aceita" && (x.data_fim || x.data_inicio || "") >= hojeS).sort((a, b) => String(a.data_inicio).localeCompare(String(b.data_inicio)))[0] || null;
  const filtros = F.criar(U.$("#fbar", root), { chave: "pets", aoMudar: () => load(), ordens: [
    { k: "az", t: "Nome de A a Z", v: p => (p.nome || "").trim() || null }, // sem nome vai para o fim
    { k: "recentes", t: "Adicionados recentemente", v: p => p.created_at || "", desc: true },
    { k: "servico", t: "Próximo serviço", v: p => proxServ(p)?.data_inicio || null },
    { k: "tutor", t: "Tutor de A a Z", v: p => p.tutores?.nome || p.tutor_nome || null },
  ], campos: [
    { k: "especie", rotulo: "Espécie", tipo: "opcoes", opcoes: [["cao", "Cão"], ["gato", "Gato"], ["outro", "Exótico"]] },
    { k: "porte", rotulo: "Porte", tipo: "opcoes", opcoes: [["P", "Pequeno"], ["M", "Médio"], ["G", "Grande"], ["GG", "Gigante"]] },
    { k: "situacao", rotulo: "Situação", tipo: "opcoes", opcoes: [["ativo", "Ativos"], ["inativo", "Inativos"]] },
    { k: "foto", rotulo: "Foto", tipo: "opcoes", opcoes: [["com", "Com foto"], ["sem", "Sem foto"]] },
    { k: "cuidados", rotulo: "Cuidados", tipo: "opcoes", opcoes: [["medicacao", "Toma remédio"], ["limitacoes", "Tem limitação"], ["reativo", "Reativo"]], dica: "Mostra quem tem qualquer um dos marcados" },
    { k: "tutor", rotulo: "Tutor", tipo: "texto", dica: "Parte do nome do tutor" },
  ] });
  const passa = (p, tutorNome) => { const v = filtros.valores;
    if (v.especie?.length && !v.especie.includes(p.especie)) return false;
    if (v.porte?.length && (p.especie !== "cao" || !v.porte.includes(p.porte))) return false;
    if (v.situacao?.length === 1 && (v.situacao[0] === "ativo") !== (p.ativo !== false)) return false;
    if (v.foto?.length === 1 && (v.foto[0] === "com") !== !!p.foto_path) return false;
    if (v.cuidados?.length && !v.cuidados.some(c => c === "reativo" ? p.reativo : !!(p[c] || "").trim())) return false;
    if (v.tutor && !U.casa(v.tutor, tutorNome)) return false;
    return true; };
  const sync = () => { U.$$("#abas .chip", root).forEach(c => c.classList.toggle("on", c.dataset.v === aba)); 
    U.$("#esp", root).classList.toggle("hide", aba !== "todos"); U.$$("#esp .chip", root).forEach(c => c.classList.toggle("on", c.dataset.e === esp)); };

  const petRow = (p, fotos, sub, extra = "") => `<a class="item" href="#/pet/${p.id}">
    <div class="av">${p.foto_path && fotos[p.foto_path] ? `<img src="${fotos[p.foto_path]}" alt="" loading="lazy">` : U.petAv(p.especie)}</div>
    <div class="main"><div class="t">${U.esc(p.nome || U.semNomePet(p))}</div><div class="s">${sub}</div></div><div class="r">${extra}</div></a>`;

  async function loadServicos(tipo) {
    const hoje = U.today();
    const props = tipo === "ativos" ? await db.propostasAtivas(hoje) : await db.propostasProximas(hoje, 60);
    let linhas = props.flatMap(p => (p.proposta_pets || []).map(x => x.pets).filter(Boolean).map(pet => ({ pet, p }))).filter(({ pet, p }) => passa(pet, p.tutor_nome));
    if (filtros.ordem !== "servico") linhas = filtros.ordenar(linhas.map(l => Object.assign(Object.create(l.pet), { _l: l, tutor_nome: l.p.tutor_nome, proposta_pets: [{ propostas: l.p }] }))).map(x => x._l);
    const fotos = await db.fotoUrls(linhas.map(l => l.pet.foto_path)).catch(() => ({}));
    U.$("#more", root).innerHTML = "";
    U.$("#lista", root).innerHTML = linhas.length ? `<div class="list">${linhas.map(({ pet, p }) =>
      petRow(pet, fotos, `${U.svcPill(p.servico)} ${U.esc(U.periodo(p.data_inicio, p.data_fim))} · ${U.esc(p.tutor_nome || "")}`, tipo === "proximos" ? `<b style="font-size:13px">${U.fmt(p.data_inicio)}</b>` : "")).join("")}</div>`
      : `<div class="empty">${filtros.ativos() ? "Nenhum pet com esses filtros." : tipo === "ativos" ? "Nenhum pet com a gente agora." : "Nenhum serviço confirmado nos próximos 60 dias."}<br><small>Os pets aparecem aqui quando a proposta é marcada como aceita.</small></div>`;
  }
  async function loadTodos(reset = true) {
    if (reset) { mostrar = 30; U.$("#lista", root).innerHTML = U.skeleton(5); const myQ = q;
      const r = await db.listPets({ q, page: 0, size: 1000, servicos: true }); if (myQ !== q) return;
      items = filtros.ordenar(r.data.filter(p => passa(p, p.tutores?.nome) && (!esp || p.especie === esp))); }
    const vis = items.slice(0, mostrar);
    const fotos = await db.fotoUrls(vis.map(p => p.foto_path)).catch(() => ({}));
    U.$("#lista", root).innerHTML = items.length ? `<p class="muted lista-n">${U.plural(items.length, "pet", "pets")}</p><div class="list">${vis.map(p => { const sv = proxServ(p);
      return petRow(p, fotos, `${U.esc(U.descPet(p))}${p.tutores?.nome ? " · " + U.esc(p.tutores.nome) : ""}`,
        `${sv ? `<span class="pill ${sv.servico}" title="Próximo serviço">${sv.data_inicio <= hojeS ? "agora" : U.fmt(sv.data_inicio)}</span>` : ""}${p.ativo === false ? '<span class="pill">inativo</span>' : ""}`); }).join("")}</div>`
      : `<div class="empty">${q || filtros.ativos() || esp ? "Nenhum pet com essa busca ou filtro." : "Nenhum pet cadastrado ainda."}</div>`;
    U.$("#more", root).innerHTML = items.length > mostrar ? `<button class="btn soft" id="bMore">Carregar mais (${items.length - mostrar})</button>` : "";
    const b = U.$("#bMore", root); if (b) b.onclick = () => { mostrar += 30; loadTodos(false); };
  }
  U.$("#esp", root).addEventListener("click", e => { const c = e.target.closest("[data-e]"); if (!c) return; esp = c.dataset.e; sessionStorage.setItem("petlar_pets_esp", esp); sync(); loadTodos(); });
  const load = () => { sync(); U.$("#lista", root).innerHTML = U.skeleton(4); (aba === "todos" ? loadTodos() : loadServicos(aba)).catch(() => { U.$("#lista", root).innerHTML = `<div class="empty">Não consegui carregar.</div>`; }); };
  U.$("#abas", root).addEventListener("click", e => { const c = e.target.closest(".chip"); if (!c) return; aba = c.dataset.v; sessionStorage.setItem("petlar_aba_pets", aba); load(); });
  // v2.30: a busca fica sempre à mostra; digitar procura em todos os pets
  U.$("#q", root).addEventListener("input", U.debounce(e => { q = e.target.value.trim(); if (q && aba !== "todos") { aba = "todos"; sessionStorage.setItem("petlar_aba_pets", aba); sync(); } loadTodos(); }, 300));
  load();
}
