// Conexão com o Supabase + funções de dados (todas as consultas do app passam por aqui)
import { fmtFone as U_fmtFone, apelido as U_apelido, brl2 as U_brl2 } from "./ui.js";
const URL_SB = "https://jyzqcazwargpywjmayoh.supabase.co";
const KEY_SB = "sb_publishable_5VCBmavQviKh0GrvUWmp_A_3Z_HeARk"; // chave pública (segurança fica no RLS do banco)

// tempo-limite em toda chamada ao banco (evita tela travada em rede ruim)
const fetchTimeout = (input, init = {}) => {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  if (init.signal) init.signal.addEventListener("abort", () => ctrl.abort());
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(t));
};

export const sb = window.supabase.createClient(URL_SB, KEY_SB, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "petlar-auth" },
  global: { fetch: fetchTimeout },
});

function chk({ data, error, count }) { if (error) throw error; return count !== undefined && count !== null ? { data, count } : data; }

// ---------- cache curto em memória (evita chamadas repetidas) ----------
const cache = new Map();
export function cached(key, ms, fn) {
  const hit = cache.get(key); if (hit && Date.now() - hit.t < ms) return hit.p;
  const p = fn().catch(e => { cache.delete(key); throw e; }); cache.set(key, { t: Date.now(), p }); return p;
}
export function invalidate(prefix) { for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k); }

// ---------- configurações ----------
export const getSettings = () => cached("settings", 60000, async () => chk(await sb.from("settings").select("*").eq("id", 1).single()));
export async function saveSettings(v) { invalidate("settings"); return chk(await sb.from("settings").update(v).eq("id", 1).select().single()); }
export async function listAdmins() { return chk(await sb.from("admins").select("email,nome,papel,created_at").order("created_at")); }
export async function addAdmin(email, nome, papel = "gestora") { return chk(await sb.from("admins").insert({ email: email.trim().toLowerCase(), nome, papel })); }
export async function setPapel(email, papel) { return chk(await sb.from("admins").update({ papel }).eq("email", email)); }
export async function editarAdmin(email, v) { const r = chk(await sb.from("admins").update(v).eq("email", email).select("email").single()); invalidate("equipe"); invalidate("cuidadores"); return r; }
export async function removeAdmin(email) { return chk(await sb.from("admins").delete().eq("email", email)); }

// ---------- painel ----------
export async function resumo(hoje) { return chk(await sb.rpc("painel_resumo", { p_hoje: hoje })); }

const PROP_COLS = "id,numero,status,servico,tutor_id,tutor_nome,data_inicio,data_fim,cidade,valor_total,valor_cheio,resumo,enviada_em,created_at,updated_at,cuidador_email";
const PROP_PETS = "proposta_pets(pets(id,nome,especie,raca,porte,foto_path,ativo,medicacao,limitacoes,reativo))";

export async function propostasAtivas(dia) {
  return chk(await sb.from("propostas").select(`${PROP_COLS},${PROP_PETS}`).eq("status", "aceita").lte("data_inicio", dia).gte("data_fim", dia).order("data_inicio"));
}
export async function propostasPeriodo(ini, fim) {
  return chk(await sb.from("propostas").select(`${PROP_COLS},${PROP_PETS}`).eq("status", "aceita").lte("data_inicio", fim).gte("data_fim", ini).order("data_inicio"));
}
export async function propostasProximas(dia, dias = 7) {
  const lim = new Date(dia); lim.setDate(lim.getDate() + dias);
  return chk(await sb.from("propostas").select(`${PROP_COLS},${PROP_PETS}`).eq("status", "aceita").gt("data_inicio", dia).lte("data_inicio", lim.toISOString().slice(0, 10)).order("data_inicio"));
}
export async function followUps(dias) {
  const lim = new Date(Date.now() - dias * 86400000).toISOString();
  return chk(await sb.from("propostas").select("id,numero,tutor_nome,tutor_id,servico,valor_total,enviada_em,tutores(whatsapp)").eq("status", "enviada").lt("enviada_em", lim).order("enviada_em").limit(10));
}

// colunas das listas com ações rápidas (Propostas, Cobrar, Hoje)
export const PROP_LISTA = "id,numero,status,servico,tutor_id,tutor_nome,criado_por,data_inicio,data_fim,valor_total,valor_cheio,resumo,created_at,enviada_em,cobrancas,cobrada_em,lembrar_em,reconfirmada_em,cuidador_email,opcoes:payload->opcoes,escolhida:payload->escolhida,tutores(whatsapp),proposta_pets(pets(nome))";
// filtros da tela Propostas (f = { criado:{ini,fim}, servicoData:{ini,fim}, servicos:[], cidades:[], valor:{min,max} })
function filtrarPropostas(r, f = {}) {
  // Q-08: o dia é o de Balneário (hora local), não o de Greenwich
  if (f.criado?.ini) r = r.gte("created_at", new Date(f.criado.ini + "T00:00:00").toISOString());
  if (f.criado?.fim) r = r.lte("created_at", new Date(f.criado.fim + "T23:59:59.999").toISOString());
  if (f.servicoData?.fim) r = r.lte("data_inicio", f.servicoData.fim);
  if (f.servicoData?.ini) r = r.gte("data_fim", f.servicoData.ini);
  if (f.servicos?.length) r = r.in("servico", f.servicos);
  if (f.cidades?.length) r = r.in("cidade", f.cidades);
  if (f.autores?.length) r = r.in("criado_por", f.autores);
  if (f.valor?.min) r = r.gte("valor_total", Number(f.valor.min));
  if (f.valor?.max) r = r.lte("valor_total", Number(f.valor.max));
  return r;
}
// ordem (v2.14): recentes | antigas | valor_maior | valor_menor | az ; as demais a tela ordena (carregando tudo)
const ORD_PROP = { recentes: [["created_at", false]], antigas: [["created_at", true]], valor_maior: [["valor_total", false], ["created_at", false]], valor_menor: [["valor_total", true], ["created_at", false]], az: [["tutor_nome", true], ["created_at", false]] };
export async function listPropostas({ status, q, page = 0, size = 20, f, ordem = "recentes" } = {}) {
  let r = sb.from("propostas").select(PROP_LISTA, { count: "exact" });
  for (const [c, asc] of ORD_PROP[ordem] || ORD_PROP.recentes) r = r.order(c, { ascending: asc, nullsFirst: false });
  r = r.range(page * size, page * size + size - 1);
  if (status === "aberto") r = r.in("status", ["rascunho", "enviada"]);
  else if (status) r = r.eq("status", status);
  if (q) { const t = limpaQ(q); const ids = await buscaIds("propostas", t, 1000);
    if (ids) r = r.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]); else r = r.or(`tutor_nome.ilike.%${t}%,numero.ilike.%${t}%`); }
  return chk(await filtrarPropostas(r, f));
}
export async function contarStatus(status, f) {
  const r = await filtrarPropostas(sb.from("propostas").select("id", { count: "exact", head: true }).eq("status", status), f);
  return r.count || 0;
}
export async function getProposta(id) { return chk(await sb.from("propostas").select("*,proposta_pets(pet_id)").eq("id", id).single()); }
export async function insertProposta(row) { return chk(await sb.from("propostas").insert(row).select("id,numero,status,updated_at").single()); }
export async function updateProposta(id, row) { return chk(await sb.from("propostas").update(row).eq("id", id).select("id,numero,status,updated_at").single()); }
export async function propostaAtualizadaEm(id) { return (chk(await sb.from("propostas").select("updated_at").eq("id", id).maybeSingle()) || {}).updated_at || null; }
export async function deleteProposta(id) { return chk(await sb.from("propostas").delete().eq("id", id)); }
export async function setPropostaPets(id, petIds) {
  chk(await sb.from("proposta_pets").delete().eq("proposta_id", id));
  if (petIds.length) chk(await sb.from("proposta_pets").insert(petIds.map(pet_id => ({ proposta_id: id, pet_id }))));
}

// ---------- v2.27 · busca aproximada no banco (sem acento, pelo pet, por telefone em qualquer formato) ----------
// devolve os ids em ordem de relevância; null = o banco ainda não tem a função (usa a busca antiga)
export async function buscaIds(tipo, q, lim = 300) {
  const { data, error } = await sb.rpc("busca_ids", { p_tipo: tipo, p_q: q, p_lim: lim });
  if (error) return null; return data.map(r => r.id);
}
const limpaQ = q => String(q || "").replace(/[%,()]/g, " ").trim();

// ---------- tutores ----------
export async function searchTutores(q, limit = 6) {
  const t = limpaQ(q); const ids = await buscaIds("tutores", t, limit * 3);
  const COLS = "id,nome,whatsapp,cidade,pets(nome,especie,ativo)"; // v2.38 · os pets vêm junto, para conferir se é o mesmo cliente
  if (ids) { if (!ids.length) return []; const l = chk(await sb.from("tutores").select(COLS).in("id", ids)); return ids.map(i => l.find(x => x.id === i)).filter(Boolean).slice(0, limit); }
  return chk(await sb.from("tutores").select(COLS).ilike("nome", `%${t}%`).order("nome").limit(limit));
}
export async function listTutores({ q, page = 0, size = 30, comPropostas = false } = {}) {
  let r = sb.from("tutores").select(`id,nome,whatsapp,cidade,bairro,created_at,pets(id,nome,especie,foto_path)${comPropostas ? ",propostas(status,created_at,valor_total,data_inicio,servico)" : ""}`, { count: "exact" }).order("nome").range(page * size, page * size + size - 1);
  if (q) { const ids = await buscaIds("tutores", limpaQ(q)); if (ids) r = r.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]); else r = r.ilike("nome", `%${limpaQ(q)}%`); }
  return chk(await r);
}
export async function getTutor(id) { return chk(await sb.from("tutores").select("*").eq("id", id).single()); }
export async function tutorDetalhe(id) {
  const [tutor, pets, props] = await Promise.all([
    getTutor(id),
    sb.from("pets").select("id,nome,especie,raca,porte,foto_path,ativo").eq("tutor_id", id).order("nome").then(chk),
    sb.from("propostas").select("id,numero,status,servico,data_inicio,data_fim,valor_total,valor_cheio,resumo,created_at,enviada_em,respondida_em,proposta_pets(pets(id,nome))").eq("tutor_id", id).order("created_at", { ascending: false }).then(chk),
  ]);
  return { tutor, pets, props };
}
// mesmos 9 últimos dígitos = mesmo WhatsApp ("+55 47 99205-2303" = "47992052303")
export const chaveWhats = w => { let d = String(w || "").replace(/\D/g, ""); if (d.startsWith("55") && d.length >= 12) d = d.slice(2); return d.length >= 10 ? d.slice(-9) : ""; };
export async function tutorPorWhats(w) {
  const k = chaveWhats(w); if (!k) return null;
  const l = chk(await sb.from("tutores").select("id,nome,whatsapp,cidade").ilike("whatsapp", `%${k.slice(-4)}%`).order("created_at").limit(50));
  return l.find(t => chaveWhats(t.whatsapp) === k) || null;
}
export async function outrosComWhats(w, id) {
  const k = chaveWhats(w); if (!k) return [];
  const l = chk(await sb.from("tutores").select("id,nome,whatsapp").ilike("whatsapp", `%${k.slice(-4)}%`).limit(50));
  return l.filter(t => t.id !== id && chaveWhats(t.whatsapp) === k);
}
export async function saveTutor(t) {
  const { id, ...v } = t;
  if ("whatsapp" in v) v.whatsapp = v.whatsapp ? U_fmtFone(v.whatsapp) : v.whatsapp; // v2.27: telefone sempre no mesmo formato
  if (id) return chk(await sb.from("tutores").update(v).eq("id", id).select().single());
  return chk(await sb.from("tutores").insert(v).select().single());
}
export async function deleteTutor(id) { return chk(await sb.from("tutores").delete().eq("id", id)); }

// ---------- pets ----------
const PET_COLS = "id,tutor_id,nome,especie,raca,idade,porte,passeia,foto_path,alimentacao,medicacao,comportamento,limitacoes,veterinario,reativo,observacoes,ativo,atualizado_tutor_em,aniversario";
export async function petsDoTutor(tutorId) { return chk(await sb.from("pets").select(PET_COLS).eq("tutor_id", tutorId).order("nome")); }
export async function getPets(ids) { if (!ids.length) return []; return chk(await sb.from("pets").select(PET_COLS).in("id", ids)); }
export async function listPets({ q, page = 0, size = 30, servicos = false } = {}) {
  let r = sb.from("pets").select(`id,nome,especie,raca,porte,foto_path,ativo,tutor_id,medicacao,limitacoes,reativo,created_at,tutores(nome)${servicos ? ",proposta_pets(propostas(status,servico,data_inicio,data_fim))" : ""}`, { count: "exact" }).order("nome").range(page * size, page * size + size - 1);
  if (q) { const ids = await buscaIds("pets", limpaQ(q)); if (ids) r = r.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]); else r = r.ilike("nome", `%${limpaQ(q)}%`); }
  return chk(await r);
}
export async function petDetalhe(id) {
  const [pet, links] = await Promise.all([
    sb.from("pets").select(`${PET_COLS},tutores(id,nome,whatsapp)`).eq("id", id).single().then(chk),
    sb.from("proposta_pets").select("propostas(id,numero,status,servico,data_inicio,data_fim,valor_total)").eq("pet_id", id).then(chk),
  ]);
  return { pet, props: links.map(l => l.propostas).filter(Boolean).sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio))) };
}
export async function savePet(p) {
  const { id, ...v } = p;
  if (id) return chk(await sb.from("pets").update(v).eq("id", id).select(PET_COLS).single());
  return chk(await sb.from("pets").insert(v).select(PET_COLS).single());
}
export async function deletePet(id) { return chk(await sb.from("pets").delete().eq("id", id)); }

// ---------- fotos (armazenamento privado) ----------
export async function uploadFoto(petId, blob) {
  const path = `${petId}/${Date.now()}.jpg`;
  chk(await sb.storage.from("pets").upload(path, blob, { contentType: "image/jpeg", upsert: true, cacheControl: "604800" }));
  return path;
}
export async function removeFoto(path) { if (path) await sb.storage.from("pets").remove([path]); }
const urlCache = new Map();
export async function fotoUrls(paths) {
  const need = [...new Set(paths.filter(p => p && !urlCache.has(p)))];
  if (need.length) {
    const r = chk(await sb.storage.from("pets").createSignedUrls(need, 3600));
    r.forEach(x => x.signedUrl && urlCache.set(x.path, x.signedUrl));
  }
  return Object.fromEntries(paths.filter(Boolean).map(p => [p, urlCache.get(p)]));
}
export async function fotoDataURL(path) {
  const { data, error } = await sb.storage.from("pets").download(path); if (error) throw error;
  return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(data); });
}

// ---------- pagamentos ----------
const hojeLocal = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export async function pagamentosAbertos() {
  return chk(await sb.from("pagamentos").select("id,descricao,valor,vencimento,pago_em,forma,proposta_id,propostas!inner(numero,tutor_nome,servico,tutor_id,status,data_inicio,data_fim,tutores(whatsapp),proposta_pets(pets(nome)))").is("pago_em", null).eq("propostas.status", "aceita").order("vencimento"));
}
export async function pagamentosMes(ini, fim) {
  return chk(await sb.from("pagamentos").select("id,descricao,valor,vencimento,pago_em,forma,proposta_id,propostas(numero,tutor_nome,servico,proposta_pets(pets(nome)))").gte("pago_em", ini).lte("pago_em", fim).order("pago_em", { ascending: false }));
}
export async function pagamentosDaProposta(id) { return chk(await sb.from("pagamentos").select("*").eq("proposta_id", id).order("vencimento")); }
export async function marcarPago(id, forma = "pix", data = null) { return chk(await sb.from("pagamentos").update({ pago_em: data || hojeLocal(), forma }).eq("id", id)); }
// parcelas já pagas das propostas que ainda têm algo em aberto (para mostrar "Sinal pago ✓" junto)
export async function pagosDasPropostas(ids) {
  if (!ids.length) return [];
  return chk(await sb.from("pagamentos").select("id,descricao,valor,vencimento,pago_em,forma,proposta_id").in("proposta_id", ids).not("pago_em", "is", null));
}
// recebeu menos que a parcela: a parte paga fica registrada e o resto continua "a receber"
export async function receberParcela(g, valor, forma = "pix", data = null) {
  const v = Math.round(Number(valor) * 100) / 100, total = Number(g.valor);
  if (!(v > 0)) throw new Error("valor");
  if (v >= total) return marcarPago(g.id, forma, data);
  chk(await sb.from("pagamentos").update({ valor: v, pago_em: data || hojeLocal(), forma }).eq("id", g.id));
  return chk(await sb.from("pagamentos").insert({ proposta_id: g.proposta_id, descricao: `Restante · ${g.descricao}`.slice(0, 80), valor: Math.round((total - v) * 100) / 100, vencimento: g.vencimento }).select().single());
}
export async function desmarcarPago(id) { return chk(await sb.from("pagamentos").update({ pago_em: null, forma: null }).eq("id", id)); }
export async function receitaPorServico(ini, fim) {
  return chk(await sb.from("propostas").select("servico,valor_total,tutor_nome").eq("status", "aceita").gte("data_inicio", ini).lte("data_inicio", fim));
}

// histórico agrupado por cliente (tela Propostas → "Por cliente")
export async function propostasPorCliente() {
  const rows = chk(await sb.from("propostas").select("tutor_id,tutor_nome,status,valor_total,created_at").order("created_at", { ascending: false }).limit(2000));
  const m = new Map();
  for (const p of rows) {
    const k = p.tutor_id || "nome:" + (p.tutor_nome || "Sem tutor");
    const g = m.get(k) || { tutor_id: p.tutor_id, nome: p.tutor_nome || "Sem tutor", total: 0, aceitas: 0, recusadas: 0, valorAceito: 0, ultima: p.created_at };
    g.total++; if (p.status === "aceita") { g.aceitas++; g.valorAceito += Number(p.valor_total || 0); } if (p.status === "recusada") g.recusadas++;
    m.set(k, g);
  }
  return [...m.values()];
}
// serviço confirmado (visão da assistente: sem valores)
export async function getServico(id) {
  return chk(await sb.from("propostas").select("id,numero,servico,status,data_inicio,data_fim,cidade,tutor_id,tutor_nome,resumo,obs:payload->>obs,tutores(id,nome,whatsapp,endereco,bairro,cidade,observacoes),proposta_pets(pets(id,nome,especie,raca,porte,foto_path,alimentacao,medicacao,comportamento,limitacoes,reativo))").eq("id", id).single());
}

// ---------- ações rápidas e cobranças ----------
export async function propostasEnviadas() {
  return chk(await sb.from("propostas").select(PROP_LISTA).eq("status", "enviada").order("enviada_em", { ascending: true }).limit(500));
}
export async function getPayload(id) { return chk(await sb.from("propostas").select("payload").eq("id", id).single()).payload || {}; }
export async function atualizarProposta(id, row) { return chk(await sb.from("propostas").update(row).eq("id", id).select("id,status").single()); }
export async function statusEmLote(ids, status) { return chk(await sb.from("propostas").update({ status }).in("id", ids).select("id")); }
export async function registrarCobranca(id, n, lembrarEm) {
  return chk(await sb.from("propostas").update({ cobrancas: n, cobrada_em: new Date().toISOString(), lembrar_em: lembrarEm }).eq("id", id).select("id").single());
}
// L-02: propostas recusadas, vencidas ou ainda em aberto cujo serviço está chegando (ainda não reconfirmadas)
export async function propostasParaReconfirmar(de, ate) {
  return chk(await sb.from("propostas").select(PROP_LISTA).in("status", ["recusada", "expirada", "enviada"]).is("reconfirmada_em", null).gte("data_inicio", de).lte("data_inicio", ate).order("data_inicio").limit(200));
}
export async function marcarReconfirmada(id) { return chk(await sb.from("propostas").update({ reconfirmada_em: new Date().toISOString() }).eq("id", id).select("id").single()); }
export async function linkNovaSenha(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
  if (error) throw error; return true;
}

// ---------- diário do pet ----------
const DIA_COLS = "id,pet_id,proposta_id,tipo,nota,foto_path,criado_em,autor";
const limitesDia = dia => { const a = new Date(dia + "T00:00:00"), b = new Date(dia + "T23:59:59.999"); return [a.toISOString(), b.toISOString()]; };
export async function diarioDoServico(propostaId, dia) {
  const [a, b] = limitesDia(dia);
  return chk(await sb.from("diario").select(DIA_COLS).eq("proposta_id", propostaId).gte("criado_em", a).lte("criado_em", b).order("criado_em"));
}
// v2.18 · tela Hoje: quantos registros (e fotos) cada serviço de hoje já tem
export async function diarioHoje(propostaIds, dia) {
  if (!propostaIds.length) return {};
  const [a, b] = limitesDia(dia);
  const rs = chk(await sb.from("diario").select("proposta_id,tipo,foto_path").in("proposta_id", propostaIds).gte("criado_em", a).lte("criado_em", b));
  const out = {}; for (const r of rs) { const o = out[r.proposta_id] ||= { n: 0, fotos: 0 }; o.n++; if (r.foto_path) o.fotos++; } return out;
}
export async function diarioDoPet(petId, limit = 60) {
  return chk(await sb.from("diario").select(DIA_COLS).eq("pet_id", petId).order("criado_em", { ascending: false }).limit(limit));
}
export async function addDiario(rows) { return chk(await sb.from("diario").insert(rows).select(DIA_COLS)); }
export async function updateDiario(id, row) { return chk(await sb.from("diario").update(row).eq("id", id).select(DIA_COLS).single()); }
export async function deleteDiario(ids) { return chk(await sb.from("diario").delete().in("id", ids)); }
export async function uploadFotoDiario(petId, blob) {
  const path = `diario/${petId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await sb.storage.from("pets").upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error; return path;
}
export async function statusProposta(id) { const r = chk(await sb.from("propostas").select("status").eq("id", id).maybeSingle()); return r?.status || null; }
export async function valoresProposta(id) { return chk(await sb.from("propostas").select("valor_total,valor_cheio,enviada_em,respondida_em").eq("id", id).single()); }
export async function getServicoBasico(id) {
  return chk(await sb.from("propostas").select("id,numero,servico,status,data_inicio,data_fim,tutor_id,tutor_nome,tutores(whatsapp),proposta_pets(pets(id,nome,especie,foto_path,medicacao))").eq("id", id).single());
}
export async function fotoBlob(path) { const { data, error } = await sb.storage.from("pets").download(path); if (error) throw error; return data; }

// ---------- área do tutor (link pessoal) ----------
const ACESSO_COLS = "id,tutor_id,token,criado_em,expira_em,revogado_em,aceite_em,ultimo_acesso,acessos";
export function linkPortal(token) { return `${location.origin}/t/#${token}`; }
function novoToken() { const b = crypto.getRandomValues(new Uint8Array(24)); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
export async function acessoTutor(tutorId) {
  const r = chk(await sb.from("tutor_acessos").select(ACESSO_COLS).eq("tutor_id", tutorId).is("revogado_em", null).order("criado_em", { ascending: false }).limit(1));
  return r[0] || null;
}
export async function criarAcessoTutor(tutorId) {
  return chk(await sb.from("tutor_acessos").insert({ tutor_id: tutorId, token: novoToken() }).select(ACESSO_COLS).single());
}
// v2.18 · link do tutor sempre válido: cria se não existir e renova se estiver vencendo (usado no resumo da visita)
export async function linkTutorGarantido(tutorId) {
  if (!tutorId) return "";
  let a = await acessoTutor(tutorId).catch(() => null);
  if (!a) a = await criarAcessoTutor(tutorId).catch(() => null);
  else if (a.expira_em && new Date(a.expira_em) < new Date(Date.now() + 30 * 864e5)) await renovarAcessoTutor(a.id, 180).catch(() => {});
  return a?.token ? linkPortal(a.token) : "";
}
export async function renovarAcessoTutor(id, dias = 90) { return chk(await sb.from("tutor_acessos").update({ expira_em: new Date(Date.now() + dias * 86400000).toISOString() }).eq("id", id)); }
export async function revogarAcessoTutor(id) { return chk(await sb.from("tutor_acessos").update({ revogado_em: new Date().toISOString() }).eq("id", id)); }
export async function avaliacoesDoTutor(tutorId) { return chk(await sb.from("avaliacoes").select("proposta_id,nota,comentario,criado_em").eq("tutor_id", tutorId)); }

// ---------- L-15: registro de erros ----------
export async function registrarErro(e) {
  try { await sb.from("erros").insert({ origem: "painel", rota: String(location.hash || "").slice(0, 120), mensagem: String(e.mensagem || "").slice(0, 400), pilha: String(e.pilha || "").slice(0, 1500), versao: e.versao || null, agente: navigator.userAgent.slice(0, 160) }); } catch { /* sem rede: ignora */ }
}
export async function errosRecentes(n = 15) { return chk(await sb.from("erros").select("id,criado_em,rota,mensagem,versao").order("criado_em", { ascending: false }).limit(n)); }
export async function limparErros() { return chk(await sb.from("erros").delete().not("id", "is", null)); }

// ---------- A-04: senha provisória (só administrador; Edge Function admin-senha) ----------
export async function senhaProvisoria(email, senha) {
  const { data, error } = await sb.functions.invoke("admin-senha", { body: { email, senha } });
  if (error) { let m = error.message; try { m = (await error.context.json()).erro || m; } catch {} throw new Error(m); }
  if (data?.erro) throw new Error(data.erro);
  return data;
}
export function gerarSenha() { // fácil de ditar: sem letras parecidas (l, I, O, 0)
  const L = "abcdefghjkmnpqrstuvwxyz", N = "23456789", r = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  let s = ""; for (let i = 0; i < 6; i++) s += L[r(L.length)]; for (let i = 0; i < 4; i++) s += N[r(N.length)]; return s.slice(0, 4) + "-" + s.slice(4);
}

// ---------- C-02: cadastros para completar ----------
export async function pendencias() {
  const [tutores, pets, props] = await Promise.all([
    sb.from("tutores").select("id,nome,whatsapp").order("nome").then(chk),
    sb.from("pets").select("id,nome,especie,raca,porte,foto_path,ativo,tutor_id,tutores(nome)").order("nome").then(chk),
    sb.from("propostas").select("id,numero,status,servico,tutor_id,tutor_nome,data_inicio,valor_total").in("status", ["rascunho", "enviada", "aceita"]).order("created_at").then(chk),
  ]);
  const P = pets.filter(p => p.ativo !== false);
  const ig = ignorados(), fora = (k, l) => l.filter(x => !(ig[k] || []).includes(x.id)); // "não sei" (v2.14)
  const r = {
    semWhats: tutores.filter(t => !String(t.whatsapp || "").replace(/\D/g, "")),
    semNome: P.filter(p => !String(p.nome || "").trim()),
    semRaca: P.filter(p => String(p.nome || "").trim() && !String(p.raca || "").trim()),
    semFoto: P.filter(p => !p.foto_path),
    semCliente: props.filter(p => !p.tutor_id),
    semData: props.filter(p => p.tutor_id && !p.data_inicio && p.status !== "rascunho"),
  };
  for (const k of Object.keys(r)) r[k] = fora(k, r[k]);
  return r;
}
// itens de "Completar cadastros" que ela marcou como "não sei" (ficam fora da lista e da contagem, neste aparelho)
export function ignorados() { try { return JSON.parse(localStorage.getItem("petlar_cp_ignorar") || "{}") || {}; } catch { return {}; } }
export function ignorar(sec, id, sim = true) { const ig = ignorados(); const l = new Set(ig[sec] || []); sim ? l.add(id) : l.delete(id); ig[sec] = [...l]; try { localStorage.setItem("petlar_cp_ignorar", JSON.stringify(ig)); } catch { } }
// o que trava o trabalho (Hoje mostra só isso)
export const PEND_URGENTES = ["semCliente", "semWhats", "semNome", "semData"];
export function totalPendencias(x) { return Object.values(x).reduce((a, l) => a + l.length, 0); }

export async function uploadVideoDiario(petId, blob, tipo = "video/mp4", ext = "mp4") {
  const path = `diario/${petId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await sb.storage.from("pets").upload(path, blob, { contentType: tipo, upsert: false, cacheControl: "604800" });
  if (error) throw new Error(/size|large|exceed/i.test(error.message) ? "O vídeo é grande demais para enviar." : error.message); return path;
}
// medidor de armazenamento (plano grátis do Supabase: 1 GB)
export async function usoArmazenamento() { const { data, error } = await sb.rpc("uso_armazenamento"); if (error) throw error; return data || []; }
export async function videosAntigos(dias = 90) {
  const lim = new Date(Date.now() - dias * 864e5).toISOString();
  return chk(await sb.from("diario").select("id,foto_path").eq("tipo", "video").lt("criado_em", lim));
}
export async function apagarVideos(regs) {
  const paths = [...new Set(regs.map(r => r.foto_path).filter(Boolean))];
  for (let i = 0; i < paths.length; i += 100) await sb.storage.from("pets").remove(paths.slice(i, i + 100));
  if (regs.length) chk(await sb.from("diario").delete().in("id", regs.map(r => r.id)));
  return paths.length;
}

// quem é quem (e-mail → nome), para mostrar quem fez cada proposta
export const nomesEquipe = () => cached("equipe", 300000, async () => {
  const r = await sb.rpc("equipe_nomes"); // v2.30 (migração 20261226030000); se ainda não existir, usa a tabela
  const l = !r.error && Array.isArray(r.data) ? r.data : await listAdmins();
  return Object.fromEntries(l.map(a => [a.email.toLowerCase(), a.nome || U_apelido(a.email)]));
});
export async function petsComAniversario() { return chk(await sb.from("pets").select("id,nome,especie,aniversario,tutor_id,tutores(nome,whatsapp)").not("aniversario", "is", null).neq("ativo", false)); }

// v2.15 · cópia do banco pelo próprio painel (administrador): todas as tabelas num JSON baixado no aparelho
export const TABELAS_COPIA = ["tutores", "pets", "propostas", "proposta_pets", "pagamentos", "avaliacoes", "diario", "settings", "tutor_acessos", "admins", "erros"];
export async function copiaDoBanco() {
  const out = { gerado_em: new Date().toISOString(), projeto: "pet-lar", contagem: {} };
  for (const t of TABELAS_COPIA) {
    const linhas = [];
    for (let i = 0; ; i += 1000) { const { data, error } = await sb.from(t).select("*").range(i, i + 999); if (error) throw new Error(`${t}: ${error.message}`); linhas.push(...(data || [])); if (!data || data.length < 1000) break; }
    out[t] = linhas; out.contagem[t] = linhas.length;
  }
  return out;
}

// v2.24 · quem cuida (papel "cuidador"): só pela função do banco, que já filtra e esconde o telefone
export async function cuidadorServicos() { const { data, error } = await sb.rpc("cuidador_servicos"); if (error) throw error; return data || []; }
// gestão: lista de quem cuida, para escolher no orçamento
// null = o banco ainda não tem o recurso (migração 20261221120000 não aplicada)
export const equipeOk = () => equipeCuidadores().then(() => true, () => false);
export const equipeCuidadores = () => cached("cuidadores", 300000, async () => { const { data, error } = await sb.rpc("equipe_cuidadores"); if (error) throw error; return data || []; });
// gestão: repasses (quanto vai para quem cuida) dos serviços aceitos
export async function listRepasses() {
  return chk(await sb.from("propostas").select("id,numero,servico,data_inicio,data_fim,valor_total,tutor_nome,cuidador_email,repasse_tipo,repasse_valor,repasse_pago_em," + PROP_PETS)
    .eq("status", "aceita").not("cuidador_email", "is", null).order("data_inicio", { ascending: false }).limit(300));
}
// v2.33 · "Paguei à parte": o cuidado fica pago e o Pix fica registrado como adiantamento já descontado,
// para o histórico (Por mês, "Desde o início") saber todo o dinheiro que saiu. Desfazer tira os dois.
export async function pagarAParte(p, valor, quando) {
  await marcarRepasse(p.id, quando);
  if (valor > 0 && p.cuidador_email) await addLancamento({ cuidador_email: p.cuidador_email, tipo: "adiantamento", valor, descricao: `Pago à parte (${p.numero || "cuidado"})`, data: quando, quitado_em: quando, proposta_id: p.id });
}
export async function desfazerPago(id) {
  await marcarRepasse(id, null);
  const ls = chk(await sb.from("repasse_lancamentos").select("id,descricao").eq("proposta_id", id));
  for (const l of ls || []) if (ehAParte(l)) await delLancamento(l.id);
}
export const ehAParte = l => String(l?.descricao || "").startsWith("Pago à parte");
// v2.33 · quanto saiu para a pessoa: todo Pix (adiantamento, acerto, pago à parte) + reembolso lançado já pago no mesmo dia (ex.: Pacote 1)
// (a "Sobra do acerto" não é dinheiro novo: é o crédito que sobrou dos Pix já contados)
// (reembolso só conta aqui quando foi lançado já pago, depois do pagamento, como o Pacote 1; um reembolso acertado no mesmo dia já está no Pix do acerto)
export const lancadoJaPago = l => l.tipo === "reembolso" && !!l.quitado_em && l.quitado_em === l.data && (!l.created_at || String(l.created_at).slice(0, 10) > l.quitado_em);
export const saiuPara = l => (l.tipo === "adiantamento" && !String(l.descricao || "").startsWith("Sobra do acerto")) || lancadoJaPago(l);
// v2.34 · quanto dos Pix em aberto já cobre cada cuidado: primeiro os reembolsos, depois os cuidados do que terminou antes para o que termina depois
// v2.35 · a situação de um cuidado para mostrar: 100% pago / N% pago · faltam R$ x / a pagar
export function situacaoCuidado(x, cob, fut) {
  if (x.p.repasse_pago_em) return { pct: 100, cls: "ok", txt: "100% pago", sub: "", pago: true };
  const k = cob[x.p.id] || { coberto: 0, falta: x.v };
  if (k.falta <= 0.004) return { pct: 100, cls: "ok", txt: "100% pago", sub: fut ? "adiantado" : "com os Pix", coberto: true };
  if (k.coberto > 0.004) { const pct = Math.min(99, Math.floor(k.coberto / x.v * 100)); return { pct, cls: "falta", txt: `${pct}% pago`, sub: `faltam ${U_brl2(k.falta)}`, coberto: true }; }
  return { pct: 0, cls: fut ? "" : "falta", txt: fut ? "ainda vai acontecer" : "a pagar", sub: "" };
}
export function coberturaPix(c) {
  let pool = Math.round((c.tAdiant - c.tReemb) * 100) / 100; const out = {};
  const fim = x => x.p.data_fim || x.p.data_inicio || "";
  [...c.feitos, ...c.futuros].sort((a, b) => fim(a).localeCompare(fim(b)) || String(a.p.data_inicio).localeCompare(String(b.p.data_inicio))).forEach(x => {
    const cob = Math.max(0, Math.min(x.v, pool)); pool = Math.round((pool - cob) * 100) / 100;
    out[x.p.id] = { coberto: Math.round(cob * 100) / 100, falta: Math.round((x.v - cob) * 100) / 100 };
  });
  return out;
}
// v2.33 · histórico por mês: cada cuidado conta no mês em que termina; Pix e reembolsos no mês da data deles
export function historicoPessoa(servicos, lancs, hoje) {
  const ym = d => String(d || "").slice(0, 7), r2 = v => Math.round(v * 100) / 100;
  const M = {}; const mes = k => (M[k] = M[k] || { ym: k, cuidados: [], pets: {}, ganhou: 0, previsto: 0, reemb: 0, avulso: 0, avulsos: [], recebeu: 0, nPix: 0 });
  servicos.filter(x => x.v != null).forEach(x => {
    const fim = x.p.data_fim || x.p.data_inicio, m = mes(ym(fim)), feito = fim <= hoje;
    m.cuidados.push({ ...x, fim, feito });
    if (feito) m.ganhou += x.v; else m.previsto += x.v;
    (x.p.proposta_pets || []).forEach(pp => { if (pp.pets) m.pets[pp.pets.id || pp.pets.nome] = { ...pp.pets, rotulo: pp.pets.nome || (x.p.tutor_nome ? `pet de ${String(x.p.tutor_nome).split(" ")[0]}` : "pet sem nome") }; });
  });
  lancs.forEach(l => {
    const m = mes(ym(l.data));
    if (lancadoJaPago(l)) { m.avulso += Number(l.valor); m.avulsos.push(l); } // ex.: Pacote 1 (ajuda inicial, já pago)
    else if (l.tipo === "reembolso") m.reemb += Number(l.valor);
    if (saiuPara(l)) { m.recebeu += Number(l.valor); m.nPix++; }
  });
  const meses = Object.values(M).filter(m => m.ym).sort((a, b) => a.ym.localeCompare(b.ym));
  let acum = 0; const agoraYm = ym(hoje);
  meses.forEach(m => { ["ganhou", "previsto", "reemb", "avulso", "recebeu"].forEach(k => m[k] = r2(m[k]));
    m.futuro = m.ym > agoraYm; m.atual = m.ym === agoraYm;
    if (!m.futuro) { acum = r2(acum + m.ganhou + m.reemb + m.avulso - m.recebeu); m.saldoFim = acum; } });
  const todos = {}; meses.forEach(m => m.cuidados.filter(c => c.p.data_inicio <= hoje).forEach(c => (c.p.proposta_pets || []).forEach(pp => { if (pp.pets) todos[pp.pets.id || pp.pets.nome] = pp.pets; })));
  const soma = k => r2(meses.reduce((a, m) => a + m[k], 0));
  return { meses: meses.reverse(), tot: { cuidados: meses.reduce((a, m) => a + m.cuidados.filter(c => c.p.data_inicio <= hoje).length, 0), pets: Object.values(todos),
    ganhou: soma("ganhou"), previsto: soma("previsto"), reemb: soma("reemb"), avulso: soma("avulso"), recebeu: soma("recebeu"), nPix: meses.reduce((a, m) => a + m.nPix, 0) } };
}
export async function marcarRepasse(id, pagoEm) { invalidate("lista"); return chk(await sb.from("propostas").update({ repasse_pago_em: pagoEm }).eq("id", id).select("id,repasse_pago_em").single()); }
export const valorRepasse = p => !p || !p.repasse_tipo || p.repasse_valor == null || p.repasse_valor === "" ? null
  : p.repasse_tipo === "pct" ? Math.round(Number(p.valor_total || 0) * Number(p.repasse_valor) / 100 * 100) / 100 : Number(p.repasse_valor);
export async function repasseDaProposta(id) { return chk(await sb.from("propostas").select("id,valor_total,cuidador_email,repasse_tipo,repasse_valor,repasse_pago_em").eq("id", id).single()); }

// ---------- v2.25 · Propostas › Aceitas e acertos com quem cuida ----------
export async function propostasAceitas() {
  return chk(await sb.from("propostas").select(`${PROP_LISTA},proposta_pets(pets(nome,especie))`.replace(",proposta_pets(pets(nome))", "")).eq("status", "aceita")
    .order("data_inicio", { ascending: true }).limit(600));
}
// lançamentos: adiantamento (já paguei, abate) e reembolso (Uber, compras: soma)
export async function listLancamentos(email) {
  let q = sb.from("repasse_lancamentos").select("*").order("data", { ascending: false }).limit(300);
  if (email) q = q.eq("cuidador_email", email);
  return chk(await q);
}
export async function addLancamento(l) { return chk(await sb.from("repasse_lancamentos").insert(l).select("*").single()); }
export async function quitarLancamento(id, quando) { return chk(await sb.from("repasse_lancamentos").update({ quitado_em: quando }).eq("id", id).select("id,quitado_em").single()); }
export async function delLancamento(id) { return chk(await sb.from("repasse_lancamentos").delete().eq("id", id)); }
// "Acertar": dá baixa em tudo o que está aberto da pessoa (cuidados já feitos + lançamentos). Se sobrou adiantamento, ele continua aberto como crédito.
export async function acertarPessoa(email, { repasseIds, lancIds, sobra, pago = 0 }, quando) {
  // v2.30: o Pix do acerto fica registrado (já com baixa), para o histórico mostrar tudo o que foi pago
  if (pago > 0) await addLancamento({ cuidador_email: email, tipo: "adiantamento", descricao: `Pix do acerto de ${quando.split("-").reverse().join("/")}`, valor: pago, data: quando, quitado_em: quando });
  if (repasseIds.length) chk(await sb.from("propostas").update({ repasse_pago_em: quando }).in("id", repasseIds));
  if (lancIds.length) chk(await sb.from("repasse_lancamentos").update({ quitado_em: quando }).in("id", lancIds));
  if (sobra > 0) await addLancamento({ cuidador_email: email, tipo: "adiantamento", descricao: `Sobra do acerto de ${quando.split("-").reverse().join("/")}`, valor: sobra, data: quando });
  invalidate("lista");
}
// conta da pessoa: o que já dá para pagar (cuidados que já terminaram) + reembolsos − adiantamentos
export function contaPessoa(servicos, lancs, hoje) {
  const fim = p => p.data_fim || p.data_inicio || "";
  const abertos = servicos.filter(x => x.v != null && !x.p.repasse_pago_em);
  const feitos = abertos.filter(x => fim(x.p) <= hoje), futuros = abertos.filter(x => fim(x.p) > hoje);
  const lAb = lancs.filter(l => !l.quitado_em);
  const reemb = lAb.filter(l => l.tipo === "reembolso"), adiant = lAb.filter(l => l.tipo === "adiantamento");
  const soma = (l, f) => Math.round(l.reduce((a, x) => a + Number(f(x) || 0), 0) * 100) / 100;
  const tFeitos = soma(feitos, x => x.v), tReemb = soma(reemb, l => l.valor), tAdiant = soma(adiant, l => l.valor), tFut = soma(futuros, x => x.v);
  const saldo = Math.round((tFeitos + tReemb - tAdiant) * 100) / 100;
  // v2.28 · visão do todo: total combinado (feitos + próximos), quanto já foi pago, quanto disso foi adiantado e quanto falta
  const r2 = v => Math.round(v * 100) / 100;
  const tTotal = r2(tFeitos + tFut + tReemb), cobre = r2(Math.min(tAdiant, tFeitos + tReemb)), adiantado = r2(Math.max(0, tAdiant - tFeitos - tReemb));
  const falta = r2(tTotal - tAdiant);
  return { feitos, futuros, reemb, adiant, tFeitos, tReemb, tAdiant, tFut, saldo, tTotal, cobre, adiantado, falta };
}
export async function contarAcontecendo(hoje) {
  const r = await sb.from("propostas").select("id", { count: "exact", head: true }).eq("status", "aceita").lte("data_inicio", hoje).gte("data_fim", hoje);
  if (r.error) throw r.error; return r.count || 0;
}

// v2.26 · pets das propostas aceitas (para completar as fichas): primeiro quem está ou vai chegar, depois quem já passou
export async function petsDasAceitas() {
  const rows = chk(await sb.from("propostas").select(`id,servico,data_inicio,data_fim,proposta_pets(pets(${PET_COLS},tutores(nome)))`).eq("status", "aceita").order("data_inicio", { ascending: false }).limit(400));
  const hoje = new Date().toISOString().slice(0, 10), vistos = new Map();
  for (const r of rows) for (const pp of r.proposta_pets || []) {
    const pet = pp.pets; if (!pet || pet.ativo === false) continue;
    const x = { pet, servico: r.servico, ini: r.data_inicio, fim: r.data_fim || r.data_inicio, jaVeio: !!r.data_inicio && r.data_inicio <= hoje };
    const ant = vistos.get(pet.id), futuro = v => (v.fim || "") >= hoje;
    if (ant && x.jaVeio) ant.jaVeio = true;
    if (ant && ant.jaVeio) x.jaVeio = true;
    // fica a estadia mais relevante: a próxima/atual mais cedo; senão a passada mais recente
    if (!ant || (futuro(x) && (!futuro(ant) || x.ini < ant.ini))) vistos.set(pet.id, x);
  }
  const l = [...vistos.values()]; const fut = v => (v.fim || "") >= hoje;
  return [...l.filter(fut).sort((a, b) => (a.ini || "").localeCompare(b.ini || "")), ...l.filter(v => !fut(v)).sort((a, b) => (b.ini || "").localeCompare(a.ini || ""))];
}
