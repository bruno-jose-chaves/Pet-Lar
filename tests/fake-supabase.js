// Supabase falso, em memória, para testar as telas sem tocar no banco real.
// Imita o subconjunto do PostgREST/Auth/Storage que o app usa (filtros, joins, contagem, triggers do banco).
(function () {
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Math.random().toString(36).slice(2));
  const nowISO = () => new Date().toISOString();
  const today = () => new Date().toISOString().slice(0, 10);
  const T = window.__FAKE_DB = window.__FAKE_DB || {
    settings: [{ id: 1, pix_chave: null, pix_nome: "Larissa", pix_cidade: "BALNEARIO CAMBORIU", whatsapp: "(47) 99917-9091", instagram: "@petlar.bc", capacidade_hospedagem: 3, follow_up_dias: 2, expira_dias: 15 }],
    admins: [{ email: "teste@petlar.app", nome: "Teste", papel: window.__FAKE_PAPEL || "admin", created_at: nowISO() }],
    tutores: [], pets: [], propostas: [], proposta_pets: [], pagamentos: [], diario: [], tutor_acessos: [], avaliacoes: [], erros: [], repasse_lancamentos: [],
  };
  const STORE = window.__FAKE_STORE = window.__FAKE_STORE || {};
  window.__FAKE_LOG = window.__FAKE_LOG || [];

  // relações (embed) disponíveis
  const REL = {
    propostas: { proposta_pets: { t: "proposta_pets", many: true, fk: "proposta_id" }, tutores: { t: "tutores", one: "tutor_id" } },
    proposta_pets: { pets: { t: "pets", one: "pet_id" }, propostas: { t: "propostas", one: "proposta_id" } },
    pets: { tutores: { t: "tutores", one: "tutor_id" }, proposta_pets: { t: "proposta_pets", many: true, fk: "pet_id" } },
    tutores: { pets: { t: "pets", many: true, fk: "tutor_id" }, propostas: { t: "propostas", many: true, fk: "tutor_id" } },
    pagamentos: { propostas: { t: "propostas", one: "proposta_id" } },
  };
  function parseSel(s) { // "a,b,rel(x,y,rel2(z))" -> [{col}|{rel, sub}]
    const out = []; let i = 0, buf = "";
    while (i < s.length) {
      const c = s[i];
      if (c === "(") { let d = 1, j = i + 1; while (d) { if (s[j] === "(") d++; if (s[j] === ")") d--; j++; } out.push({ rel: buf.trim().replace("!inner", ""), sub: parseSel(s.slice(i + 1, j - 1)) }); buf = ""; i = j; if (s[i] === ",") i++; continue; }
      if (c === ",") { if (buf.trim()) out.push({ col: buf.trim() }); buf = ""; i++; continue; }
      buf += c; i++;
    }
    if (buf.trim()) out.push({ col: buf.trim() }); return out;
  }
  function project(table, row, sel) {
    const o = {};
    for (const s of sel) {
      if (s.col) {
        if (s.col === "*") { Object.assign(o, row); continue; }
        const m = s.col.match(/^(\w+):(\w+)->>?(\w+)$/); if (m) { const v = row[m[2]]?.[m[3]]; o[m[1]] = v === undefined ? null : (s.col.includes("->>") && v !== null && typeof v !== "string" ? String(v) : v); continue; }
        o[s.col] = row[s.col] ?? null; continue;
      }
      const r = REL[table][s.rel]; if (!r) throw { code: "PGRST200", message: "relação desconhecida " + s.rel };
      if (r.many) o[s.rel] = T[r.t].filter(x => x[r.fk] === row.id).map(x => project(r.t, x, s.sub));
      else { const x = T[r.t].find(y => y.id === row[r.one] || (r.t === "pets" && y.id === row.pet_id) || (r.t === "propostas" && y.id === row.proposta_id)); o[s.rel] = x ? project(r.t, x, s.sub) : null; }
    }
    return o;
  }
  const like = (v, p) => new RegExp("^" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i").test(String(v ?? ""));
  function trigInsert(t, r) {
    if (t === "propostas") {
      const ano = new Date().getFullYear(); const seq = Math.max(0, ...T.propostas.filter(p => p.ano === ano).map(p => p.seq)) + 1;
      Object.assign(r, { ano, seq, numero: "PL-" + ano + "-" + String(seq).padStart(3, "0"), status: r.status || "rascunho", valor_total: r.valor_total ?? 0, valor_cheio: r.valor_cheio ?? 0, payload: r.payload || {}, enviada_em: null, respondida_em: null });
    }
    if (t === "pets") Object.assign(r, { especie: r.especie || "cao", porte: r.porte || "P", passeia: r.passeia ?? true, ativo: r.ativo ?? true, reativo: r.reativo ?? false });
    if (t === "pagamentos") r.pago_em = r.pago_em ?? null;
  }
  function trigUpdate(t, old, r) {
    if (t === "propostas" && old.status === "aceita" && r.status !== "aceita") T.pagamentos = T.pagamentos.filter(g => g.proposta_id !== r.id || g.pago_em);
    if (t === "propostas" && old.status === "aceita" && r.status === "aceita" && Number(r.valor_total) !== Number(old.valor_total)) {
      const pago = T.pagamentos.filter(g => g.proposta_id === r.id && g.pago_em).reduce((a, g) => a + Number(g.valor), 0);
      T.pagamentos = T.pagamentos.filter(g => g.proposta_id !== r.id || (pago > 0 && g.pago_em));
      const base = { id: uid(), proposta_id: r.id, pago_em: null, forma: null, created_at: nowISO() };
      if (!pago) { const s = Math.round(Number(r.valor_total) / 2 * 100) / 100; T.pagamentos.push({ ...base, descricao: "Sinal (50%)", valor: s, vencimento: today() }, { ...base, id: uid(), descricao: "Saldo (50%)", valor: Number(r.valor_total) - s, vencimento: r.data_fim || r.data_inicio || today() }); }
      else if (Number(r.valor_total) - pago > 0) T.pagamentos.push({ ...base, descricao: "Saldo (ajustado)", valor: Number(r.valor_total) - pago, vencimento: r.data_fim || r.data_inicio || today() });
    }
    if (t === "propostas" && r.status !== old.status) {
      if (r.status === "enviada" && !r.enviada_em) r.enviada_em = nowISO();
      if (["aceita", "recusada"].includes(r.status)) r.respondida_em = nowISO();
      if (r.status === "aceita" && !T.pagamentos.some(g => g.proposta_id === r.id)) {
        const s = Math.round(Number(r.valor_total) / 2 * 100) / 100;
        T.pagamentos.push({ id: uid(), proposta_id: r.id, descricao: "Sinal (50%)", valor: s, vencimento: today(), pago_em: null, forma: null, created_at: nowISO() });
        T.pagamentos.push({ id: uid(), proposta_id: r.id, descricao: "Saldo (50%)", valor: Number(r.valor_total) - s, vencimento: r.data_fim || r.data_inicio || today(), pago_em: null, forma: null, created_at: nowISO() });
      }
    }
  }
  class Q {
    constructor(t) { this.t = t; this.f = []; this.op = "select"; this.sel = "*"; this.ord = []; }
    select(s = "*", o = {}) { if (this.op === "select") this.op = "select"; this.sel = s; this.count = o.count; this.head = o.head; this.ret = true; return this; }
    insert(v) { this.op = "insert"; this.val = Array.isArray(v) ? v : [v]; return this; }
    update(v) { this.op = "update"; this.val = v; return this; }
    delete() { this.op = "delete"; return this; }
    eq(c, v) { if (c.includes(".")) { const [rel, col] = c.split("."); this.f.push(r => { const x = rel === "propostas" ? T.propostas.find(y => y.id === r.proposta_id) : null; return !!x && String(x[col]) === String(v); }); return this; } this.f.push(r => r[c] === v || String(r[c]) === String(v)); return this; }
    neq(c, v) { this.f.push(r => r[c] !== v); return this; }
    lt(c, v) { this.f.push(r => r[c] != null && r[c] < v); return this; }
    lte(c, v) { this.f.push(r => r[c] != null && r[c] <= v); return this; }
    gt(c, v) { this.f.push(r => r[c] != null && r[c] > v); return this; }
    gte(c, v) { this.f.push(r => r[c] != null && r[c] >= v); return this; }
    is(c, v) { this.f.push(r => (r[c] ?? null) === v); return this; }
    not(c, op, v) { if (op === "is") this.f.push(r => (r[c] ?? null) !== v); else if (op === "in") { const l = String(v).replace(/[()]/g, "").split(","); this.f.push(r => !l.includes(String(r[c]))); } else this.f.push(r => r[c] !== v); return this; }
    in(c, vs) { this.f.push(r => vs.includes(r[c])); return this; }
    ilike(c, p) { this.f.push(r => like(r[c], p)); return this; }
    or(s) { const parts = s.split(",").map(x => x.split(".")); this.f.push(r => parts.some(([c, op, ...v]) => op === "ilike" && like(r[c], v.join(".")))); return this; }
    order(c, o = {}) { this.ord.push([c, o.ascending !== false]); return this; }
    range(a, b) { this.rng = [a, b]; return this; }
    limit(n) { this.lim = n; return this; }
    single() { this.one = true; return this; }
    maybeSingle() { this.one = true; this.talvez = true; return this; }
    then(res, rej) { const ms = window.__FAKE_ATRASO || 0; return (ms ? new Promise(r => setTimeout(r, ms)) : Promise.resolve()).then(() => this.run()).then(res, rej); } // __FAKE_ATRASO: simula rede lenta
    run() {
      window.__FAKE_LOG.push(this.t + ":" + this.op);
      if (window.__FAKE_FAIL && window.__FAKE_FAIL(this)) return { data: null, error: { message: "falha simulada" } };
      const rows = T[this.t]; if (!rows) return { data: null, error: { message: "tabela " + this.t } };
      let match = rows.filter(r => this.f.every(fn => fn(r)));
      // RLS simulada (v2.25): quem cuida só lê os próprios lançamentos e não escreve
      if (this.t === "repasse_lancamentos" && (T.admins.find(x => x.email === session.user.email) || {}).papel === "cuidador") {
        if (this.op !== "select") return { data: null, error: { message: "permissão" } };
        match = match.filter(r => r.cuidador_email === session.user.email);
      }
      let out;
      if (this.op === "insert") {
        out = this.val.map(v => { const r = { id: uid(), created_at: nowISO(), updated_at: nowISO(), ...JSON.parse(JSON.stringify(v)) }; if (this.t === "propostas" && r.criado_por === undefined) r.criado_por = "teste@petlar.app"; if (this.t === "tutor_acessos") { r.criado_em = r.criado_em || nowISO(); r.acessos = r.acessos ?? 0; r.expira_em = r.expira_em ?? new Date(Date.now() + 90 * 864e5).toISOString(); r.revogado_em = r.revogado_em ?? null; } if (this.t === "admins") { delete r.id; if (rows.some(a => a.email === r.email)) throw { message: "duplicate key" }; } if (this.t === "proposta_pets") delete r.id; trigInsert(this.t, r); rows.push(r); return r; });
      } else if (this.op === "update") {
        out = match.map(r => { const old = { ...r }; Object.assign(r, JSON.parse(JSON.stringify(this.val)), { updated_at: nowISO() }); trigUpdate(this.t, old, r); return r; });
      } else if (this.op === "delete") {
        match.forEach(r => rows.splice(rows.indexOf(r), 1));
        if (this.t === "propostas") match.forEach(p => { T.proposta_pets = T.proposta_pets.filter(x => x.proposta_id !== p.id); T.pagamentos = T.pagamentos.filter(x => x.proposta_id !== p.id); });
        if (this.t === "pets") match.forEach(p => { T.proposta_pets = T.proposta_pets.filter(x => x.pet_id !== p.id); });
        if (this.t === "tutores") match.forEach(t => { T.pets.forEach(p => { if (p.tutor_id === t.id) p.tutor_id = null; }); T.propostas.forEach(p => { if (p.tutor_id === t.id) p.tutor_id = null; }); });
        return { data: null, error: null };
      } else out = match;
      for (const [c, asc] of [...this.ord].reverse()) out = [...out].sort((a, b) => (a[c] ?? "") < (b[c] ?? "") ? (asc ? -1 : 1) : (a[c] ?? "") > (b[c] ?? "") ? (asc ? 1 : -1) : 0);
      const count = out.length;
      if (this.rng) out = out.slice(this.rng[0], this.rng[1] + 1);
      if (this.lim) out = out.slice(0, this.lim);
      if (this.head) return { data: null, count, error: null };
      let data = (this.ret || this.op === "select") ? out.map(r => project(this.t, r, parseSel(this.sel))) : null;
      if (this.one) { if (!data || data.length !== 1) { if (this.talvez && (!data || !data.length)) return { data: null, error: null }; return { data: null, error: { code: "PGRST116", message: "0 linhas" } }; } data = data[0]; }
      return { data, count: this.count ? count : null, error: null };
    }
  }
  const session = { access_token: "fake", user: { id: "u1", email: "teste@petlar.app", user_metadata: window.__FAKE_META || {} } };
  let logged = !window.__FAKE_LOGGED_OUT;
  const subs = [];
  function rpc(fn, args) {
    if (fn === "meu_papel") { const a = T.admins.find(x => x.email === session.user.email); return Promise.resolve({ data: a ? a.papel || "admin" : null, error: null }); }
    if (fn === "email_autorizado") return Promise.resolve({ data: T.admins.some(a => a.email === String(args.p_email).toLowerCase()), error: null });
    if (fn === "painel_resumo") {
      const d = args.p_hoje, ac = T.propostas.filter(p => p.status === "aceita");
      const dd = new Date(d); dd.setDate(dd.getDate() + 7); const d7 = dd.toISOString().slice(0, 10);
      const env = T.propostas.filter(p => p.status === "enviada"); const mes = d.slice(0, 7);
      return Promise.resolve({ error: null, data: {
        hospedados_hoje: ac.filter(p => p.servico === "hosp" && p.data_inicio <= d && (p.data_fim || p.data_inicio) >= d).length,
        servicos_hoje: ac.filter(p => p.data_inicio <= d && (p.data_fim || p.data_inicio) >= d).length,
        proximos_7: ac.filter(p => p.data_inicio > d && p.data_inicio <= d7).length,
        aguardando: env.length, aguardando_valor: env.reduce((a, p) => a + Number(p.valor_total), 0),
        a_receber: T.pagamentos.filter(g => !g.pago_em && ac.some(p => p.id === g.proposta_id)).reduce((a, g) => a + Number(g.valor), 0),
        recebido_mes: T.pagamentos.filter(g => g.pago_em && g.pago_em.slice(0, 7) === mes).reduce((a, g) => a + Number(g.valor), 0),
        follow_up: env.filter(p => p.enviada_em && Date.now() - new Date(p.enviada_em) > 2 * 86400000).length } });
    }
    // v2.24 · quem cuida (espelha as funções do banco)
    const papelAtual = () => (T.admins.find(x => x.email === session.user.email) || {}).papel || "admin";
    if (window.__FAKE_SEM_EQUIPE && /cuidador/.test(fn)) return Promise.resolve({ data: null, error: { message: "function not found" } });
    if (fn === "equipe_nomes") return Promise.resolve(papelAtual() === "cuidador" ? { data: [], error: null } : { data: T.admins.map(a => ({ email: a.email, nome: a.nome || a.email.split("@")[0] })), error: null });
    if (fn === "baixa_entregas") { // v2.37 · mesma regra da função do banco: sinal na reserva, restante depois da entrega
      window.__BAIXAS = (window.__BAIXAS || 0) + 1;
      if (window.__FAKE_SEM_BAIXA) return Promise.resolve({ data: null, error: { message: "function baixa_entregas does not exist" } });
      if (!["admin", "gestora"].includes(papelAtual())) return Promise.resolve({ data: 0, error: null });
      const hoje = new Date().toLocaleDateString("sv-SE"); let n = 0;
      T.pagamentos.forEach(g => { const p = T.propostas.find(x => x.id === g.proposta_id); if (!p || p.status !== "aceita" || g.pago_em || g.auto_em) return;
        const fim = p.data_fim || p.data_inicio, sinal = /sinal/i.test(g.descricao || "");
        if (sinal || fim < hoje) { g.pago_em = sinal ? (g.vencimento < hoje ? g.vencimento : hoje) : fim; g.forma = g.forma || "pix"; g.auto_em = hoje; n++; } });
      return Promise.resolve({ data: n, error: null }); }
    if (fn === "equipe_cuidadores") return Promise.resolve(["admin", "gestora"].includes(papelAtual())
      ? { data: T.admins.filter(a => a.papel === "cuidador").map(a => ({ email: a.email, nome: a.nome || a.email.split("@")[0] })), error: null } : { data: [], error: null });
    if (fn === "cuidador_servicos") {
      if (papelAtual() !== "cuidador") return Promise.resolve({ data: [], error: null });
      const lim = new Date(); lim.setDate(lim.getDate() - 60); const l = lim.toISOString().slice(0, 10);
      const rep = p => p.repasse_valor == null || p.repasse_valor === "" ? null : p.repasse_tipo === "pct" ? Math.round(Number(p.valor_total) * Number(p.repasse_valor)) / 100 : Number(p.repasse_valor);
      const out = T.propostas.filter(p => p.status === "aceita" && p.cuidador_email === session.user.email && ((p.data_fim || p.data_inicio || "9999") >= l || (!p.repasse_pago_em && p.repasse_tipo)))
        .sort((a, b) => String(a.data_inicio).localeCompare(String(b.data_inicio))).map(p => { const t = T.tutores.find(x => x.id === p.tutor_id) || {};
          return { id: p.id, numero: p.numero, servico: p.servico, data_inicio: p.data_inicio, data_fim: p.data_fim, tutor: String(t.nome || p.tutor_nome || "").trim().split(" ")[0] || null,
            endereco: p.servico !== "hosp" ? t.endereco || null : null, bairro: p.servico !== "hosp" ? t.bairro || null : null, cidade: p.cidade || t.cidade || null,
            recado: p.recado_cuidador || null, repasse: rep(p), repasse_pago_em: p.repasse_pago_em || null,
            pets: T.proposta_pets.filter(x => x.proposta_id === p.id).map(x => T.pets.find(pe => pe.id === x.pet_id)).filter(Boolean).map(pe => ({ id: pe.id, nome: pe.nome, especie: pe.especie, raca: pe.raca, porte: pe.porte, idade: pe.idade,
              passeia: pe.passeia, reativo: pe.reativo, foto_path: pe.foto_path, alimentacao: pe.alimentacao, medicacao: pe.medicacao, comportamento: pe.comportamento, limitacoes: pe.limitacoes, veterinario: pe.veterinario, observacoes: pe.observacoes })) }; });
      return Promise.resolve({ data: out, error: null });
    }
    if (fn === "busca_ids") { // v2.27: mesma ideia da função do banco (sem acento, pet, telefone)
      if (window.__FAKE_SEM_BUSCA) return Promise.resolve({ data: null, error: { message: "function not found" } });
      const nz = t => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), dg = t => String(t ?? "").replace(/\D/g, "");
      const q = nz(args.p_q).trim(), pal = q.split(/\s+/).filter(Boolean); let dq = dg(args.p_q); if (dq.length >= 12 && dq.startsWith("55")) dq = dq.slice(2);
      const tut = id => T.tutores.find(t => t.id === id) || {};
      const base = args.p_tipo === "propostas" ? T.propostas.map(p => ({ id: p.id, txt: nz([p.tutor_nome, p.numero, tut(p.tutor_id).nome, ...T.proposta_pets.filter(x => x.proposta_id === p.id).map(x => (T.pets.find(pe => pe.id === x.pet_id) || {}).nome)].join(" ")), fone: dg(tut(p.tutor_id).whatsapp) }))
        : args.p_tipo === "tutores" ? T.tutores.map(t => ({ id: t.id, txt: nz([t.nome, ...T.pets.filter(p => p.tutor_id === t.id).map(p => p.nome)].join(" ")), fone: dg(t.whatsapp) }))
        : T.pets.map(p => ({ id: p.id, txt: nz([p.nome, p.raca, tut(p.tutor_id).nome].join(" ")), fone: dg(tut(p.tutor_id).whatsapp) }));
      const quase = (w, txt) => txt.split(/[^a-z0-9]+/).some(x => x.length >= w.length - 1 && [...w].filter((c, i) => x[i] !== c).length <= 1 && Math.abs(x.slice(0, w.length).length - w.length) <= 1);
      const out = base.filter(b => pal.length && (pal.every(w => b.txt.includes(w) || (w.length >= 4 && quase(w, b.txt))) || (dq.length >= 4 && b.fone.includes(dq)))).map(b => ({ id: b.id, nota: 1 }));
      return Promise.resolve({ data: out, error: null });
    }
    if (fn === "uso_armazenamento") { const r = { foto: { tipo: "foto", arquivos: 0, bytes: 0 }, video: { tipo: "video", arquivos: 0, bytes: 0 } };
      for (const [k, v] of Object.entries(STORE)) { const t = /^data:video|\.(mp4|mov|webm)$/.test(String(v).slice(0, 12)) || /\.(mp4|mov|webm)$/.test(k) ? "video" : "foto"; r[t].arquivos++; r[t].bytes += Math.round(String(v).length * .75); }
      return Promise.resolve({ data: Object.values(r).filter(x => x.arquivos), error: null }); }
    return Promise.resolve({ data: null, error: { message: "rpc " + fn } });
  }
  const storage = { from: () => ({
    upload: async (path, blob) => { STORE[path] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); return { data: { path }, error: null }; },
    remove: async ps => { ps.forEach(p => delete STORE[p]); return { data: null, error: null }; },
    createSignedUrls: async ps => ({ data: ps.map(p => ({ path: p, signedUrl: STORE[p] || null })), error: null }),
    download: async p => STORE[p] ? { data: await (await fetch(STORE[p])).blob(), error: null } : { data: null, error: { message: "not found" } },
  }) };
  const auth = {
    getSession: async () => ({ data: { session: logged ? session : null } }),
    getUser: async () => ({ data: { user: logged ? session.user : null } }),
    onAuthStateChange: cb => { subs.push(cb); setTimeout(() => cb(logged ? "SIGNED_IN" : "INITIAL_SESSION", logged ? session : null), 0); return { data: { subscription: { unsubscribe() { } } } }; },
    signInWithPassword: async ({ email, password }) => { if (email === "teste@petlar.app" && password === "senha123") { logged = true; subs.forEach(c => c("SIGNED_IN", session)); return { data: { session }, error: null }; } return { data: null, error: { message: "Invalid login credentials" } }; },
    signOut: async () => { logged = false; subs.forEach(c => c("SIGNED_OUT", null)); return { error: null }; },
    signUp: async () => ({ data: { session: null, user: {} }, error: null }),
    resetPasswordForEmail: async () => ({ error: null }),
    updateUser: async (u) => { (window.__FAKE_UPDATES = window.__FAKE_UPDATES || []).push(u); if (u && u.data) session.user.user_metadata = { ...(session.user.user_metadata || {}), ...u.data }; return { data: { user: session.user }, error: null }; },
  };
  const functions = { invoke: async (name, { body } = {}) => { (window.__FAKE_FN = window.__FAKE_FN || []).push({ name, body }); return { data: { ok: true, criada: false }, error: null }; } };
  const rpcLenta = (fn, args) => { const ms = window.__FAKE_ATRASO || 0; return ms ? new Promise(r => setTimeout(r, ms)).then(() => rpc(fn, args)) : rpc(fn, args); }; // __FAKE_ATRASO também nas funções
  window.supabase = { createClient: () => ({ from: t => new Q(t), rpc: rpcLenta, storage, auth, functions }) };
})();
