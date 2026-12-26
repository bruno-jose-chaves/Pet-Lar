// Configurações: Pix, contato, capacidade, quem tem acesso e conta
import * as U from "../ui.js";
import * as db from "../db.js";
import { sair, VERSAO } from "../app.js";
import { pixPayload, pixQR } from "../pix.js";
import { perfil, gestao, admin, PAPEIS } from "../perfil.js";
import { ic } from "../icones.js";

export async function mount(root) {
  const [s, admins, user] = await Promise.all([db.getSettings().catch(() => ({})), admin() ? db.listAdmins().catch(() => []) : [], db.sb.auth.getUser().then(r => r.data.user)]);
  const G = gestao(), A = admin();
  const temEquipe = A ? await db.equipeOk() : true; // v2.24: "Quem cuida" só aparece quando o banco já aceita
  const optPapel = sel => Object.entries(PAPEIS).filter(([k]) => temEquipe || k !== "cuidador" || k === sel).map(([k, v]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${v.nome}</option>`).join("");
  root.addEventListener("click", e => { const a = e.target.closest("[data-ir]"); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.ir)?.scrollIntoView({ behavior: U.suave(), block: "start" }); });
  const PADRAO = { capacidade_hospedagem: 3, follow_up_dias: 2, follow_up_dias_seg: 3, reconfirmar_dias: 2, expira_dias: 15 }; // campo vazio mostra o valor que o painel já usa
  for (const [k, v] of Object.entries(PADRAO)) if (s[k] == null || s[k] === "") s[k] = v;
  const f = (k, label, type = "text", ph = "", hint = "") => `<label class="f">${label}${hint ? ` <span class="hint">${hint}</span>` : ""}<input type="${type}" name="${k}" value="${U.esc(s[k] ?? "")}" placeholder="${ph}"></label>`;
  // v2.14 · atalhos para cada parte (a tela é longa no celular)
  const atalhos = [G && ["cfPix", "Pix"], G && ["cfContato", "Contato"], G && ["cfOper", "Operação"], A && ["cfAcesso", "Acessos"], A && ["cfCopia", "Cópia do banco"], ["cfConta", "Minha conta"]].filter(Boolean);
  root.innerHTML = `<h1 class="pg">Configurações</h1>
  <nav class="chips cf-atalhos" aria-label="Ir para">${atalhos.map(([id, t]) => `<a class="chip" href="#${id}" data-ir="${id}">${t}</a>`).join("")}</nav>
    <div class="grid2">
      ${G ? `<form class="panel" id="fS">
        <h3 id="cfPix">Pix das propostas</h3>
        ${f("pix_chave", "Chave Pix", "text", "CPF, e-mail, celular ou chave aleatória", "Com a chave preenchida, o PDF ganha o QR Code do sinal e a mensagem leva o Pix copia e cola.")}
        <div class="row">${f("pix_nome", "Nome do recebedor")}${f("pix_cidade", "Cidade")}</div>
        <div id="pixTeste"></div>
        <h3 style="margin-top:16px" id="cfContato">Contato no PDF</h3>
        <div class="row">${f("whatsapp", "WhatsApp", "tel")}${f("instagram", "Instagram")}</div>
        <h3 style="margin-top:16px" id="cfOper">Operação</h3>
        <div class="row">${f("capacidade_hospedagem", "Máx. de hóspedes por dia em cada casa", "number")}${f("follow_up_dias", "1ª cobrança após (dias)", "number")}</div>
        <div class="row">${f("follow_up_dias_seg", "Demais cobranças a cada (dias)", "number")}${f("reconfirmar_dias", "Reconfirmar quantos dias antes do serviço", "number")}</div>
        ${f("expira_dias", "Considerar “sem resposta” depois de (dias)", "number")}
        <button class="btn primary" type="submit">Salvar</button>
      </form>` : `<div class="panel"><h3>Seu acesso: ${U.esc(PAPEIS[perfil.papel]?.nome || "")}</h3><p class="muted" style="margin:0">${U.esc(PAPEIS[perfil.papel]?.desc || "")}</p><p class="muted">Contato da Pet Lar: ${U.esc(s.whatsapp || "")} · ${U.esc(s.instagram || "")}</p></div>`}
      <div>
        ${A ? `<div class="panel"><h3 id="cfAcesso">Quem tem acesso</h3>
          <div class="list" id="adm">${admins.map(a => `<div class="item" style="background:#fff;flex-wrap:wrap"><div class="main"><div class="t">${U.esc(a.nome || a.email)}${a.email === user?.email ? ' <span class="muted">(você)</span>' : ""}</div><div class="s">${U.esc(a.email)}</div></div>
            <select data-papel="${U.esc(a.email)}" aria-label="Nível de acesso" style="min-height:36px;border-radius:10px;border:1px solid var(--line);padding:4px 8px">${optPapel(a.papel || "gestora")}</select>
            <button class="x" data-editar="${U.esc(a.email)}" aria-label="Editar nome e e-mail de ${U.esc(a.nome || a.email)}">${ic("nota")} editar</button>
            ${a.email !== user?.email ? `<button class="x" data-senha="${U.esc(a.email)}">${ic("chave")} link de senha</button><button class="x" data-provisoria="${U.esc(a.email)}">${ic("chave")} senha provisória</button><button class="x" data-rm="${U.esc(a.email)}" aria-label="Remover acesso de ${U.esc(a.email)}">remover</button>` : ""}</div>`).join("")}</div>
          <p class="muted" style="margin:6px 0 0">O link de senha manda para a pessoa um e-mail com link para criar uma senha nova (serve para quem esqueceu a senha ou ainda não fez o primeiro acesso).</p>
          <form id="fA" style="margin-top:12px"><div class="row"><label class="f">Nome<input type="text" name="nome" placeholder="Larissa"></label><label class="f">E-mail<input type="text" name="email" inputmode="email" placeholder="email@exemplo.com"></label></div>
          <label class="f">Nível<select name="papel">${optPapel("gestora")}</select></label>
          <button class="btn soft" type="submit">Dar acesso</button>
          <p class="muted">Depois, a pessoa abre o site, digita o e-mail, cria uma senha e toca em “Primeiro acesso”.</p></form>
          <div class="niveis">${Object.values(PAPEIS).map(v => `<p><b>${v.nome}:</b> ${v.desc}</p>`).join("")}</div>
        </div>` : G ? `<div class="panel"><h3>Seu acesso: ${U.esc(PAPEIS[perfil.papel]?.nome || "")}</h3><p class="muted" style="margin:0">${U.esc(PAPEIS[perfil.papel]?.desc || "")} Para dar acesso a alguém, fale com o administrador.</p></div>` : ""}
        ${G ? `<div class="panel" style="margin-top:12px" id="armz"><h3>Fotos e vídeos guardados</h3><div class="sk" style="height:40px"></div></div>` : ""}
        ${A ? `<div class="panel" style="margin-top:12px" id="cfCopia"><h3>Cópia do banco</h3>
          <p class="muted" style="margin-top:0">Baixa um arquivo com todos os cadastros, propostas, pagamentos e diário (as fotos ficam de fora). Guarde na pasta do projeto, no notebook. Faça uma vez por semana: a tela Hoje lembra quando passar de 7 dias.</p>
          <p class="muted" id="copiaUlt"></p><button class="btn primary" id="bCopia" type="button">${ic("salvar")} Baixar cópia agora</button></div>` : ""}
        <div class="panel" style="margin-top:12px"><h3 id="cfConta">Minha conta</h3><p class="muted" style="margin-top:0">${U.esc(user?.email || "")}</p>
          <form id="fP"><label class="f">Nova senha<input type="password" name="s" minlength="8" autocomplete="new-password"></label><div class="row-actions"><button class="btn soft" type="submit">Trocar senha</button><button class="btn danger" type="button" id="bSair">Sair</button></div></form>
        </div>
        ${G ? `<div class="panel" style="margin-top:12px" id="erros"></div>` : ""}
        <div class="panel" style="margin-top:12px"><h3>Sobre</h3><p class="muted" style="margin:0">Pet Lar · painel v${VERSAO} · tabela de preços v2.4 · <a href="#/ajuda">Como usar</a><br>Dados no Supabase (São Paulo) · site na Cloudflare</p></div>
      </div>
    </div>`;
  async function testePix() {
    const box = U.$("#pixTeste", root); const ch = U.$("[name=pix_chave]", root).value.trim();
    if (!ch) { box.innerHTML = ""; return; }
    const payload = pixPayload({ chave: ch, nome: U.$("[name=pix_nome]", root).value, cidade: U.$("[name=pix_cidade]", root).value, valor: 1, txid: "TESTE" });
    const url = await pixQR(payload, 4);
    box.innerHTML = `<div class="item" style="background:#fff;margin-bottom:10px"><img src="${url}" alt="QR de teste" style="width:84px;height:84px"><div class="main"><div class="t">Teste: Pix de R$ 1,00</div><div class="s" style="white-space:normal">Pague pelo app do banco para conferir se cai na conta certa.</div></div></div>`;
  }
  if (G) {
  testePix();
  U.$("[name=pix_chave]", root).addEventListener("input", U.debounce(testePix, 500));
  U.$("#fS", root).addEventListener("submit", async e => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.target));
    v.capacidade_hospedagem = Number(v.capacidade_hospedagem) || 3; v.follow_up_dias = Number(v.follow_up_dias) || 2; v.follow_up_dias_seg = Number(v.follow_up_dias_seg) || 3; v.reconfirmar_dias = Number(v.reconfirmar_dias) || 2; v.expira_dias = Number(v.expira_dias) || 15;
    for (const k of ["pix_chave", "pix_nome", "pix_cidade", "whatsapp", "instagram"]) v[k] = String(v[k]).trim() || null;
    try { await db.saveSettings(v); U.toast("Configurações salvas"); } catch (err) { U.toast(U.erroTxt("salvar", err)); }
  });
  }
  if (A) {
  U.$("#fA", root).addEventListener("submit", async e => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.target));
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) { U.toast("E-mail inválido."); return; }
    try { await db.addAdmin(v.email, v.nome.trim() || null, v.papel); U.toast("Acesso liberado"); mount(root); } catch (err) { U.toast(err.message.includes("duplicate") ? "Esse e-mail já tem acesso." : err.message); }
  });
  U.$("#adm", root).addEventListener("click", async e => {
    const b = e.target.closest("[data-rm]"); if (!b) return;
    if (!(await U.confirmDialog("Remover o acesso de " + b.dataset.rm + "?", { ok: "Remover", danger: true }))) return;
    try { await db.removeAdmin(b.dataset.rm); U.toast("Acesso removido"); } catch (err) { U.toast(err.message); } mount(root);
  });
  U.$("#adm", root).addEventListener("click", async e => {
    const b = e.target.closest("[data-senha]"); if (!b) return;
    const email = b.dataset.senha;
    if (!(await U.confirmDialog(`Mandar para ${email} um link para criar uma senha nova?`, { ok: "Mandar link" }))) return;
    b.disabled = true;
    try { await db.linkNovaSenha(email); U.toast(`Link enviado para ${email} . Ele vale por 1 hora.`, 4500); }
    catch (err) { U.toast(/rate|limit|seconds/i.test(err.message || "") ? "Muitos e-mails em pouco tempo. Espere alguns minutos e tente de novo." : "Não consegui mandar: " + err.message, 4500); }
    finally { b.disabled = false; }
  });
  U.$("#adm", root).addEventListener("click", e => {
    const b = e.target.closest("[data-provisoria]"); if (!b) return;
    const email = b.dataset.provisoria;
    const m = U.modal(`<h3>Senha provisória</h3><p class="muted" style="margin-top:0">Para <b>${U.esc(email)}</b>. A pessoa entra com esta senha e o painel pede para ela criar uma nova na hora.</p>
      <form id="fProv"><label class="f">Senha provisória<input name="s" value="${db.gerarSenha()}" minlength="8" maxlength="72" autocomplete="off" spellcheck="false" required></label>
      <div class="acts"><button class="btn primary" type="submit">${ic("chave")} Definir senha</button><button class="btn soft" type="button" data-nova>Gerar outra</button><button class="btn soft" type="button" data-close>Cancelar</button></div></form>`);
    m.el.querySelector("[data-nova]").onclick = () => { m.el.querySelector("[name=s]").value = db.gerarSenha(); };
    m.el.querySelector("form").addEventListener("submit", async ev => {
      ev.preventDefault(); const senha = ev.target.s.value.trim(); if (senha.length < 8) { U.toast("Mínimo 8 caracteres."); return; }
      const bt = ev.target.querySelector("[type=submit]"); bt.disabled = true;
      try {
        const r = await db.senhaProvisoria(email, senha);
        const txt = `Seu acesso ao painel da Pet Lar:\n${location.origin}\nE-mail: ${email}\nSenha provisória: ${senha}\nAo entrar, o painel pede para você criar sua senha.`;
        m.el.innerHTML = `<h3>Pronto</h3><p>${r.criada ? "Conta criada" : "Senha trocada"} para <b>${U.esc(email)}</b>. Passe para a pessoa:</p>
          <div class="kv"><span>Endereço</span><b>${U.esc(location.origin)}</b><span>Senha provisória</span><b class="senha-prov">${U.esc(senha)}</b></div>
          <div class="acts"><button class="btn primary" data-cp>${ic("copiar")} Copiar mensagem</button><a class="btn soft" href="${U.waLink("", txt)}" target="_blank" rel="noopener">${ic("conversa")} Mandar no WhatsApp</a><button class="btn soft" data-close>Fechar</button></div>`;
        m.el.querySelector("[data-cp]").onclick = async () => { await U.copyText(txt); U.toast("Mensagem copiada"); };
      } catch (err) { bt.disabled = false; U.toast(err.message, 4500); }
    });
  });
  // v2.26 · editar nome e e-mail de quem tem acesso
  U.$("#adm", root).addEventListener("click", e => {
    const b = e.target.closest("[data-editar]"); if (!b) return;
    const a = admins.find(x => x.email === b.dataset.editar); if (!a) return;
    const eu = a.email === user?.email;
    const m = U.modal(`<h3>Editar acesso</h3>
      <form id="fEd"><label class="f">Nome<input name="nome" value="${U.esc(a.nome || "")}" maxlength="80" placeholder="Nome"></label>
      <label class="f">E-mail<input name="email" inputmode="email" value="${U.esc(a.email)}" ${eu ? "disabled" : ""} autocomplete="off" spellcheck="false"></label>
      ${eu ? `<p class="muted" style="margin-top:0">Seu próprio e-mail não dá para trocar por aqui.</p>` : `<p class="muted" style="margin-top:0">Se trocar o e-mail, a pessoa passa a entrar com o novo: ela toca em <b>Primeiro acesso</b> com o e-mail novo, ou você manda uma <b>senha provisória</b>. Os serviços e repasses dela continuam ligados.</p>`}
      <div class="acts"><button class="btn primary" type="submit">Salvar</button><button class="btn soft" type="button" data-close>Cancelar</button></div></form>`);
    m.el.querySelector("form").addEventListener("submit", async ev => {
      ev.preventDefault(); const f = ev.target; const nome = f.nome.value.trim() || null;
      const email = eu ? a.email : f.email.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { U.toast("Confira o e-mail."); return; }
      const bt = f.querySelector("[type=submit]"); bt.disabled = true;
      try { await db.editarAdmin(a.email, { nome, email }); U.toast(email !== a.email ? "Salvo. Agora ela entra com o e-mail novo." : "Salvo"); m.close(); mount(root); }
      catch (err) { bt.disabled = false; U.toast(/duplicate|unique/i.test(err.message || "") ? "Esse e-mail já tem acesso." : "Não consegui salvar: " + err.message, 4500); }
    });
  });
  U.$("#adm", root).addEventListener("change", async e => {
    const sel = e.target.closest("[data-papel]"); if (!sel) return;
    try { await db.setPapel(sel.dataset.papel, sel.value); U.toast("Nível alterado para " + PAPEIS[sel.value].nome); if (sel.dataset.papel === user?.email) setTimeout(() => location.reload(), 900); }
    catch (err) { U.toast(err.message.includes("administrador") ? "Precisa existir pelo menos um administrador." : err.message); mount(root); }
  });
  }
  U.$("#fP", root).addEventListener("submit", async e => {
    e.preventDefault(); const p = e.target.s.value; if (p.length < 8) { U.toast("Mínimo 8 caracteres."); return; }
    const { error } = await db.sb.auth.updateUser({ password: p }); U.toast(error ? error.message : "Senha alterada"); e.target.reset();
  });
  U.$("#bSair", root).onclick = sair;
  if (G) armazenamento();
  if (A) erros(); // mensagens técnicas: só para administrador
  if (A) {
    const ult = () => { const d = localStorage.getItem("petlar_copia_em"); U.$("#copiaUlt", root).textContent = d ? `Última cópia neste aparelho: ${new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}.` : "Nenhuma cópia feita neste aparelho ainda."; };
    ult();
    U.$("#bCopia", root).addEventListener("click", async e => {
      const b = e.currentTarget; b.disabled = true; const txt = b.innerHTML; b.textContent = "Preparando…";
      try {
        const c = await db.copiaDoBanco();
        const url = URL.createObjectURL(new Blob([JSON.stringify(c)], { type: "application/json" }));
        const a = Object.assign(document.createElement("a"), { href: url, download: `petlar-${U.today()}.json` }); document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        localStorage.setItem("petlar_copia_em", new Date().toISOString()); ult();
        U.toast(`Cópia baixada: ${c.contagem.tutores} tutores, ${c.contagem.pets} pets, ${c.contagem.propostas} propostas`, 4000);
      } catch (err) { U.toast("Não consegui gerar a cópia. Tente de novo."); }
      b.disabled = false; b.innerHTML = txt;
    });
  }
  async function erros() {
    const box = U.$("#erros", root); if (!box) return;
    const l = await db.errosRecentes().catch(() => null); if (!l) { box.innerHTML = ""; return; }
    box.innerHTML = `<h3>Erros do painel</h3>${l.length ? `<div class="list">${l.map(x => `<div class="item" style="background:#fff"><div class="main"><div class="t">${U.esc(x.mensagem || "")}</div><div class="s">${U.relTime(x.criado_em)} · ${U.esc(x.rota || "")} · v${U.esc(x.versao || "?")}</div></div></div>`).join("")}</div>${A ? `<button class="btn soft small" id="erLimpar" style="margin-top:8px">Limpar lista</button>` : ""}` : `<p class="muted" style="margin:0">Nenhum erro registrado. 🎉</p>`}`;
    const b = U.$("#erLimpar", box); if (b) b.onclick = async () => { await db.limparErros().catch(() => {}); erros(); };
  }
  async function armazenamento() {
    const box = U.$("#armz", root); if (!box) return;
    const LIM = 1024 ** 3; // plano grátis do Supabase: 1 GB
    let uso = []; try { uso = await db.usoArmazenamento(); } catch { box.innerHTML = `<h3>Fotos e vídeos guardados</h3><p class="muted">Não consegui medir agora.</p>`; return; }
    const de = t => uso.find(u => u.tipo === t) || { arquivos: 0, bytes: 0 };
    const f = de("foto"), v = de("video"), tot = Number(f.bytes) + Number(v.bytes), pct = Math.min(100, tot / LIM * 100);
    if (pct < 50) { box.remove(); return; } // L-32: vídeos pausados; o medidor só aparece quando o espaço aperta
    const mb = b => (Number(b) / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: b > 1e8 ? 0 : 1 }) + " MB";
    const antigos = await db.videosAntigos(90).catch(() => []);
    box.innerHTML = `<h3>Fotos e vídeos guardados</h3>
      <div class="armz-barra" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct.toFixed(0)}" aria-label="Espaço usado"><i style="width:${pct.toFixed(1)}%" class="${pct > 80 ? "alto" : ""}"></i></div>
      <p style="margin:6px 0 0"><b>${mb(tot)}</b> de 1 GB (${pct.toFixed(1).replace(".", ",")}%)</p>
      <p class="muted" style="margin:2px 0 0">${f.arquivos} foto${f.arquivos == 1 ? "" : "s"} · ${mb(f.bytes)} &nbsp; ${v.arquivos} vídeo${v.arquivos == 1 ? "" : "s"} · ${mb(v.bytes)}</p>
      ${pct > 80 ? `<p class="warn" style="margin-top:8px">${ic("alerta")} Espaço quase cheio. Apague vídeos antigos ou fale com o Bruno para aumentar o plano.</p>` : ""}
      ${antigos.length ? `<button class="btn soft small" id="bVidAnt" style="margin-top:10px">${ic("lixo")} Apagar ${antigos.length} vídeo${antigos.length > 1 ? "s" : ""} com mais de 90 dias</button>` : ""}`;
    U.$("#bVidAnt", box)?.addEventListener("click", async () => {
      if (!(await U.confirmDialog(`Apagar ${U.plural(antigos.length, "vídeo", "vídeos")} com mais de 90 dias? Eles somem do diário e da área do tutor. As fotos ficam.`, { ok: "Apagar vídeos", danger: true }))) return;
      try { const n = await db.apagarVideos(antigos); U.toast(`${U.plural(n, "vídeo apagado", "vídeos apagados")}`); armazenamento(); } catch (err) { U.toast(U.erroTxt("apagar", err)); }
    });
  }
}
