// v2.24 · telas de quem cuida (papel "cuidador"): Agenda com entradas e saídas, Pets e A receber.
// Tudo vem de uma função do banco (cuidador_servicos) que só devolve os serviços em que a pessoa foi escalada,
// com o primeiro nome do tutor e SEM telefone. Quem cuida não lê nenhuma tabela direto.
import * as U from "../ui.js";
import * as db from "../db.js";
import * as H from "../historico.js";
import { ic } from "../icones.js";
import { perfil } from "../perfil.js";

const ESP = p => p?.especie === "gato" ? "gato" : p?.especie === "outro" ? "exotico" : "cao";
const nomeDia = d => { const t = U.pd(d).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" }); return t.replace(/^./, c => c.toUpperCase()); };
const nomesPets = s => (s.pets || []).map(p => p.nome || (p.especie === "gato" ? "gatinho" : "cãozinho")).join(" e ") || "Pet";
const CAMPOS = [["alimentacao", "O que come e quando"], ["medicacao", "Remédios"], ["comportamento", "Jeitinho e comportamento"], ["limitacoes", "Saúde e cuidados"], ["observacoes", "Observações"], ["veterinario", "Veterinário"]];

export async function mount(root, ctx = {}) {
  const [sec, id] = ctx.params || [];
  root.innerHTML = U.skeleton(4);
  let servs = [];
  try { servs = await db.cuidadorServicos(); }
  catch { root.innerHTML = `<div class="empty">Não consegui carregar. Confira a internet e tente de novo.</div>`; return; }
  const fotos = await db.fotoUrls(servs.flatMap(s => (s.pets || []).map(p => p.foto_path))).catch(() => ({}));
  const av = p => `<span class="vis-av">${p?.foto_path && fotos[p.foto_path] ? `<img src="${fotos[p.foto_path]}" alt="" loading="lazy">` : ic(ESP(p))}</span>`;
  const avs = s => `<span class="vis-card-avs">${(s.pets || []).slice(0, 3).map(av).join("") || `<span class="vis-av">${U.PAW}</span>`}</span>`;
  const hoje = U.today(), amanha = U.addDays(hoje, 1);
  const fim = s => s.data_fim || s.data_inicio;
  const linha = (s, extra = "") => `<a class="item eq-item" href="#/equipe/servico/${s.id}">${avs(s)}
    <div class="main"><div class="t">${U.esc(nomesPets(s))}</div><div class="s">${U.svcPill(s.servico)} ${U.esc(U.periodo(s.data_inicio, s.data_fim))}${s.tutor ? ` · tutor: ${U.esc(s.tutor)}` : ""}</div>
    ${s.servico !== "hosp" && (s.bairro || s.cidade) ? `<div class="s">${U.esc([s.bairro, s.cidade].filter(Boolean).join(", "))}</div>` : ""}</div>${extra ? `<div class="r">${extra}</div>` : ""}</a>`;

  // ---------- detalhe de um serviço ----------
  if (sec === "servico") {
    const s = servs.find(x => x.id === id);
    if (!s) { root.innerHTML = `<a class="backlink" href="#/equipe">‹ Agenda</a><div class="empty">Serviço não encontrado.</div>`; return; }
    root.innerHTML = `<a class="backlink" href="#/equipe">‹ Agenda</a>
      <header class="vis-head">${avs(s)}<div><h1 class="pg vis-tit">${U.esc(nomesPets(s))}</h1><div class="muted">${U.svcPill(s.servico)} ${U.esc(U.periodo(s.data_inicio, s.data_fim))}</div></div></header>
      <div class="panel eq-info">
        ${s.tutor ? `<p><b>Tutor:</b> ${U.esc(s.tutor)}</p>` : ""}
        ${s.servico !== "hosp" && s.endereco ? `<p><b>Endereço:</b> ${U.esc([s.endereco, s.bairro, s.cidade].filter(Boolean).join(", "))}</p>` : s.servico === "hosp" ? `<p><b>Onde:</b> hospedagem (o pet fica com a gente)</p>` : ""}
        ${s.recado ? `<p class="eq-recado">${ic("nota")} ${U.esc(s.recado)}</p>` : ""}
        ${s.repasse != null ? `<p><b>Você recebe:</b> ${U.brl2(s.repasse)} ${s.repasse_pago_em ? `<span class="pill aceita">pago em ${U.fmt(s.repasse_pago_em)}</span>` : `<span class="pill enviada">a receber</span>`}</p>` : ""}
        <p class="muted" style="margin:6px 0 0">Dúvida sobre o pet ou o tutor? Fale com a Larissa.</p>
      </div>
      <h2 class="sec">Ficha ${(s.pets || []).length > 1 ? "dos pets" : "do pet"}</h2>
      ${(s.pets || []).map(p => `<a class="item eq-item" href="#/equipe/pet/${p.id}">${av(p)}<div class="main"><div class="t">${U.esc(p.nome || "Pet")}</div><div class="s">${U.esc(U.descPet(p))}</div></div>${ic("seta")}</a>`).join("")}`;
    return;
  }

  // ---------- ficha de um pet ----------
  if (sec === "pet") {
    const meus = servs.filter(s => (s.pets || []).some(p => p.id === id));
    const p = meus[0]?.pets.find(x => x.id === id);
    if (!p) { root.innerHTML = `<a class="backlink" href="#/equipe/pets">‹ Pets</a><div class="empty">Pet não encontrado.</div>`; return; }
    const prox = meus.filter(s => fim(s) >= hoje).sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
    root.innerHTML = `<a class="backlink" href="#/equipe/pets">‹ Pets</a>
      <header class="vis-head"><span class="vis-avs">${av(p)}</span><div><h1 class="pg vis-tit">${U.esc(p.nome || "Pet")}</h1><div class="muted">${U.esc(U.descPet(p))}${meus[0].tutor ? ` · tutor: ${U.esc(meus[0].tutor)}` : ""}</div></div></header>
      ${p.reativo ? `<div class="warn">${ic("alerta")} Reativo: atenção com outros cães e pessoas.</div>` : ""}
      ${p.especie === "cao" ? `<p class="muted">${p.passeia === false ? "Não passeia." : "Passeia."}</p>` : ""}
      ${(() => { const tem = CAMPOS.filter(([k]) => String(p[k] ?? "").trim()), falta = CAMPOS.filter(([k]) => !String(p[k] ?? "").trim()); // v2.30
        return `<div class="panel eq-ficha">${tem.length ? tem.map(([k, l]) => `<div class="eq-campo"><b>${l}</b><p>${U.esc(p[k])}</p></div>`).join("") : `<p class="muted" style="margin:0">A ficha ainda não tem os cuidados anotados.</p>`}
          ${falta.length && tem.length ? `<p class="muted eq-falta">Ainda sem: ${falta.map(([, l]) => l.toLowerCase()).join(", ")}.</p>` : ""}</div>
          ${falta.length ? `<p class="muted" style="margin:6px 2px 0">Dúvida sobre ${U.esc(p.nome || "o pet")}? Fale com a Larissa.</p>` : ""}`; })()}
      ${prox.length ? `<h2 class="sec">Próximos cuidados</h2><div class="list">${prox.map(s => linha(s)).join("")}</div>` : ""}`;
    return;
  }

  // ---------- Pets ----------
  if (sec === "pets") {
    const mapa = new Map();
    for (const s of servs) for (const p of s.pets || []) { const a = mapa.get(p.id); const ref = fim(s) >= hoje ? s.data_inicio : "9" + s.data_inicio;
      if (!a || ref < a.ref) mapa.set(p.id, { p, s, ref }); }
    const lista = [...mapa.values()].sort((a, b) => a.ref.localeCompare(b.ref));
    root.innerHTML = `<h1 class="pg">Pets</h1><p class="muted" style="margin-top:-4px">Os pets dos cuidados com você. Toque para ver a ficha.</p>
      ${lista.length ? `<div class="list">${lista.map(({ p, s }) => `<a class="item eq-item" href="#/equipe/pet/${p.id}">${av(p)}<div class="main"><div class="t">${U.esc(p.nome || "Pet")}</div>
        <div class="s">${U.esc(U.descPet(p))}${s.tutor ? ` · tutor: ${U.esc(s.tutor)}` : ""}</div><div class="s">${fim(s) >= hoje ? `próximo: ${U.esc(U.periodo(s.data_inicio, s.data_fim))}` : `último: ${U.esc(U.periodo(s.data_inicio, s.data_fim))}`}</div></div>${ic("seta")}</a>`).join("")}</div>`
        : `<div class="empty">Ainda não tem pet com você. Quando a Larissa te escalar num cuidado, ele aparece aqui.</div>`}`;
    return;
  }

  // ---------- A receber ----------
  if (sec === "receber") {
    // v2.25: a mesma conta que a Larissa vê: cuidados já feitos + reembolsos − adiantamentos. Só o que ELA recebe (nunca o valor do cliente).
    const lancs = await db.listLancamentos().catch(() => []);
    const com = servs.map(s => ({ p: s, v: s.repasse == null ? null : Number(s.repasse) }));
    const c = db.contaPessoa(com, lancs, hoje);
    const pagos = com.filter(x => x.v != null && x.p.repasse_pago_em).sort((a, b) => b.p.repasse_pago_em.localeCompare(a.p.repasse_pago_em));
    const quitados = lancs.filter(l => l.quitado_em);
    // v2.30: tudo o que já foi acertado fora os Pix de adiantamento (cuidados dados como pagos + reembolsos quitados), desde o início
    const recMes = pagos.reduce((a, x) => a + x.v, 0)
      + quitados.filter(l => l.tipo === "reembolso").reduce((a, l) => a + Number(l.valor), 0);
    const item = (x, txt) => linha(x.p, `<div class="v">${U.brl2(x.v)}</div><small class="muted">${txt}</small>`);
    // v2.35 · o mesmo "100% pago / faltam R$ x" que a Larissa vê
    const cob = db.coberturaPix(c);
    const itemS = (x, fut) => { const st = db.situacaoCuidado(x, cob, fut);
      return linha(x.p, `<div class="v">${U.brl2(x.v)}</div><small class="rep-sit ${st.cls}">${st.pct === 100 && st.coberto ? (fut ? "100% adiantado" : "100% recebido") : st.coberto ? `${st.pct}% recebido<br>${st.sub}` : fut ? "quando terminar" : "a receber"}</small>`); };
    const itemL = l => `<div class="item"><div class="main"><div class="t">${db.lancadoJaPago(l) ? "Pago à parte" : l.tipo === "reembolso" ? "Reembolso" : "Pix"}${l.descricao ? ` · ${U.esc(l.descricao)}` : ""}</div><div class="s">${U.fmt(l.data)}${l.quitado_em ? ` · acertado ${U.fmt(l.quitado_em)}` : ""}</div></div>
      <div class="r"><div class="v ${l.tipo === "adiantamento" ? "neg" : ""}">${l.tipo === "adiantamento" ? "− " : "+ "}${U.brl2(l.valor)}</div></div></div>`;
    const sec = (t, l) => l ? `<h2 class="sec">${t}</h2><div class="list">${l}</div>` : "";
    // v2.37 · A receber em duas vistas: Agora (a conta de hoje) e Por mês (quanto recebeu em cada mês)
    const kpis = `<div class="kpis kpis-2"><div class="kpi"><span>${c.falta >= 0 ? "Falta receber" : "Recebido a mais"}</span><b>${U.brl2(Math.abs(c.falta))}</b><small>de ${U.brl2(c.tTotal)} combinados</small></div>
      <div class="kpi"><span>Já recebido</span><b>${U.brl2(c.tAdiant)}</b><small>${c.adiant.length ? U.plural(c.adiant.length, "Pix", "Pix") : "nenhum Pix ainda"}${recMes ? ` · além de ${U.brl2(recMes)} acertados` : ""}</small></div></div>`;
    const pixGrupo = c.adiant.length ? `<h2 class="sec">Pix recebidos</h2><details class="rep-grupo" ${c.adiant.length <= 3 ? "open" : ""}><summary><span>${U.plural(c.adiant.length, "Pix", "Pix")}<small>já abatendo dos cuidados acima</small></span><b>${U.brl2(c.tAdiant)}</b></summary><div class="list">${c.adiant.map(itemL).join("")}</div></details>` : "";
    const agora = () => `${c.tTotal || c.tAdiant ? `<div class="panel"><table class="rep-tab"><tbody>
        <tr><th>Total combinado</th><td>${U.brl2(c.tTotal)}</td></tr>
        <tr class="sub"><th>· já feitos</th><td>${U.brl2(c.tFeitos)}</td></tr><tr class="sub"><th>· próximos</th><td>${U.brl2(c.tFut)}</td></tr>
        ${c.tReemb ? `<tr class="sub"><th>· reembolsos</th><td>${U.brl2(c.tReemb)}</td></tr>` : ""}
        <tr><th>Já recebido</th><td class="neg">− ${U.brl2(c.tAdiant)}</td></tr>
        <tr class="tot"><th>${c.falta >= 0 ? "Falta receber" : "Recebido a mais"}</th><td>${U.brl2(Math.abs(c.falta))}</td></tr></tbody></table></div>` : ""}
      ${sec("Cuidados já feitos", c.feitos.map(x => itemS(x, false)).join(""))}
      ${sec("Reembolsos", c.reemb.map(itemL).join(""))}
      ${pixGrupo}
      ${sec("Próximos cuidados", c.futuros.map(x => itemS(x, true)).join(""))}
      ${sec("Já recebido", [...pagos.slice(0, 20).map(x => item(x, `pago ${U.fmt(x.p.repasse_pago_em)}`)), ...quitados.slice(0, 10).map(itemL)].join(""))}`;
    const nomeServ = p => U.esc((p.pets || []).map(x => x.nome).filter(Boolean).join(" e ") || (p.tutor ? `pet de ${p.tutor}` : "Serviço"));
    const porMes = () => {
      const h = db.historicoPessoa(com.map(x => ({ p: { ...x.p, proposta_pets: (x.p.pets || []).map(pt => ({ pets: pt })), tutor_nome: x.p.tutor }, v: x.v })), lancs, hoje);
      return h.meses.length ? H.htmlHistorico(h, { eu: true, titulo: "Desde o início", link: p => `#/equipe/servico/${p.id}`, nomeServ }) : `<div class="empty">Ainda não tem cuidados nem Pix para mostrar por mês.</div>`;
    };
    const pintarRec = () => { const v = localStorage.getItem("petlar_eq_rec_vista") === "mes" ? "mes" : "agora";
      root.innerHTML = `<h1 class="pg">A receber</h1>${kpis}
        <div class="chips rep-vista" id="recVista" role="tablist"><button class="chip ${v === "agora" ? "on" : ""}" data-vista="agora" role="tab">Agora</button><button class="chip ${v === "mes" ? "on" : ""}" data-vista="mes" role="tab">Por mês</button></div>
        ${v === "mes" ? porMes() : agora()}
        ${!com.some(x => x.v != null) && !lancs.length ? `<div class="empty">Nenhum valor combinado ainda. Quando a Larissa definir quanto você recebe por um cuidado, aparece aqui.</div>` : ""}
        <p class="muted">Os valores são combinados com a Larissa em cada cuidado.</p>`; };
    pintarRec();
    root.addEventListener("click", e => { const b = e.target.closest("#recVista [data-vista]"); if (!b) return; try { localStorage.setItem("petlar_eq_rec_vista", b.dataset.vista); } catch { } pintarRec(); });
    return;
  }

  // ---------- Agenda (início) ----------
  const ativos = servs.filter(s => s.data_inicio <= hoje && fim(s) >= hoje);
  const futuros = servs.filter(s => s.data_inicio > hoje).sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
  const avisos = [];
  for (const s of servs) {
    if (s.data_inicio === hoje) avisos.push([0, "entra", "Entra hoje", s]);
    if (fim(s) === hoje && s.servico === "hosp") avisos.push([1, "sai", "Sai hoje", s]);
    if (s.data_inicio === amanha) avisos.push([2, "entra", "Entra amanhã", s]);
    if (fim(s) === amanha && s.servico === "hosp") avisos.push([3, "sai", "Sai amanhã", s]);
  }
  avisos.sort((a, b) => a[0] - b[0]);
  const porDia = {}; for (const s of futuros) (porDia[s.data_inicio] ||= []).push(s);
  // v2.29 · Lista ou Calendário (o mês com os cachorros de cada dia; toque no dia para ver quem está)
  let modoAg = localStorage.getItem("petlar_eq_modo") || "lista";
  const SEM = ["D", "S", "T", "Q", "Q", "S", "S"];
  const noDia = d => servs.filter(x => x.data_inicio && x.data_inicio <= d && fim(x) >= d);
  let mesV = hoje.slice(0, 7), diaSel = hoje;
  function calendario() {
    const [ano, mes] = mesV.split("-").map(Number), prim = new Date(ano, mes - 1, 1), ini = new Date(ano, mes - 1, 1 - prim.getDay());
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const cel = []; for (let i = 0; i < 42; i++) { const d = new Date(ini); d.setDate(ini.getDate() + i); cel.push(d); }
    while (cel.length > 35 && cel.slice(-7).every(d => d.getMonth() !== mes - 1)) cel.splice(-7);
    const lista = noDia(diaSel);
    const tituloMes = prim.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, c => c.toUpperCase());
    return `<div class="eq-cal panel">
      <div class="eq-cal-top"><button class="btn soft small" data-mes="-1" aria-label="Mês anterior">‹</button><b>${tituloMes}</b><button class="btn soft small" data-mes="1" aria-label="Próximo mês">›</button></div>
      <div class="eq-cal-grade">${SEM.map(x => `<span class="eq-cal-dow">${x}</span>`).join("")}
      ${cel.map(d => { const k = iso(d), l = noDia(k), fora = d.getMonth() !== mes - 1;
        const ent = l.filter(x => x.data_inicio === k).length, sai = l.filter(x => fim(x) === k && x.servico === "hosp").length;
        return `<button class="eq-cal-d ${fora ? "fora" : ""} ${k === hoje ? "hoje" : ""} ${k === diaSel ? "sel" : ""} ${l.length ? "tem" : ""}" data-dia="${k}" aria-label="${U.fmt(k)}: ${l.length ? U.plural(l.length, "cuidado", "cuidados") : "nada"}">
          <span class="n">${d.getDate()}</span>${l.length ? `<span class="q">${l.reduce((a, x) => a + Math.max(1, (x.pets || []).length), 0)}</span>` : ""}
          ${ent || sai ? `<span class="es">${ent ? `<i class="e"></i>` : ""}${sai ? `<i class="s"></i>` : ""}</span>` : ""}</button>`; }).join("")}</div>
      <p class="eq-cal-leg"><b class="eq-n">3</b> pets no dia <i class="e"></i> entra <i class="s"></i> sai</p></div>
      <h2 class="sec">${nomeDia(diaSel)} <span class="count">${lista.length || ""}</span></h2>
      ${lista.length ? `<div class="list">${lista.map(x => linha(x, `<small class="muted">${x.data_inicio === diaSel ? "entra" : fim(x) === diaSel && x.servico === "hosp" ? "sai" : x.servico === "hosp" ? `até ${U.fmt(fim(x))}` : ""}</small>`)).join("")}</div>` : `<div class="empty">Nenhum cuidado neste dia.</div>`}`;
  }
  const pintarAg = () => {
    U.$("#eqCorpo", root).innerHTML = modoAg === "cal" ? calendario() : listaHtml;
    U.$$("#eqModo .chip", root).forEach(c => c.classList.toggle("on", c.dataset.m === modoAg));
  };
  const primeiro = (perfil.nome || "").trim().split(" ")[0];
  root.innerHTML = `<h1 class="pg">Oi${primeiro ? ", " + U.esc(primeiro) : ""}!</h1>
    ${avisos.length ? `<div class="eq-avisos">${avisos.map(([, t, l, s]) => `<a class="eq-aviso ${t}" href="#/equipe/servico/${s.id}">${ic(t === "entra" ? "chegou" : "saiu")}<span><b>${l}: ${U.esc(nomesPets(s))}</b><small>${U.esc(U.SERVICOS[s.servico] || "")}${s.tutor ? ` · tutor: ${U.esc(s.tutor)}` : ""}</small></span>${ic("seta")}</a>`).join("")}</div>` : ""}
    <div class="chips" id="eqModo"><button class="chip" data-m="lista">Lista</button><button class="chip" data-m="cal">Calendário</button></div>
    <div id="eqCorpo"></div>`;
  var listaHtml = `
    <h2 class="sec">Hoje · ${U.fmt(hoje)} <span class="count">${ativos.length || ""}</span></h2>
    ${ativos.length ? `<div class="list">${ativos.map(s => linha(s, s.servico === "hosp" ? `<small class="muted">${fim(s) === hoje ? "sai hoje" : `até ${U.fmt(fim(s))}`}</small>` : "")).join("")}</div>` : `<div class="empty">Nenhum cuidado com você hoje.</div>`}
    <h2 class="sec">Próximos</h2>
    ${futuros.length ? Object.entries(porDia).map(([d, l]) => `<h3 class="eq-dia">${nomeDia(d)}</h3><div class="list">${l.map(s => linha(s)).join("")}</div>`).join("") : `<div class="empty">Nada marcado por enquanto.</div>`}`;
  pintarAg();
  if (!primeiro) document.addEventListener("petlar:perfil", () => { const n = (perfil.nome || "").trim().split(" ")[0]; const h = root.querySelector("h1.pg"); if (n && h && root.isConnected) h.textContent = `Oi, ${n}!`; }, { once: true });
  root.addEventListener("click", e => {
    const m = e.target.closest("[data-m]"); if (m) { modoAg = m.dataset.m; localStorage.setItem("petlar_eq_modo", modoAg); pintarAg(); return; }
    const mm = e.target.closest("[data-mes]"); if (mm) { const [a, b] = mesV.split("-").map(Number); const d = new Date(a, b - 1 + Number(mm.dataset.mes), 1); mesV = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; pintarAg(); return; }
    const dd = e.target.closest("[data-dia]"); if (dd) { diaSel = dd.dataset.dia; if (diaSel.slice(0, 7) !== mesV) mesV = diaSel.slice(0, 7); pintarAg(); }
  });
}
