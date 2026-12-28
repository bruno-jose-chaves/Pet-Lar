// v2.37 · histórico por mês de quem cuida, usado em Financeiro › Repasses › Por mês (gestão) e em A receber › Por mês (quem cuida).
// Os números vêm de db.historicoPessoa: cada cuidado conta no mês em que termina; Pix e reembolsos no mês da data deles.
import * as U from "./ui.js";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const nomeMes = ym => { const [a, m] = ym.split("-"); return `${MESES[Number(m) - 1].replace(/^./, x => x.toUpperCase())} de ${a}`; };
export const contaPets = ps => {
  const n = { cao: 0, gato: 0, outro: 0 }; ps.forEach(p => n[p.especie === "gato" ? "gato" : p.especie && p.especie !== "cao" ? "outro" : "cao"]++);
  const partes = [n.cao && U.plural(n.cao, "cachorro", "cachorros"), n.gato && U.plural(n.gato, "gato", "gatos"), n.outro && U.plural(n.outro, "outro pet", "outros pets")].filter(Boolean);
  return partes.join(" e ") || "nenhum pet";
};
const pacotes = avs => Object.entries(avs.reduce((g, l) => { const k = String(l.descricao || "lançado já pago").split(" · ")[0]; g[k] = (g[k] || 0) + 1; return g; }, {}))
  .map(([k, n]) => n > 1 ? `${k} (${n} Pix)` : k).join("; ");

// o: { eu: true na tela de quem cuida, titulo, link: p => href, nomeServ: p => texto já escapado }
export function htmlHistorico(h, o) {
  const L = o.eu
    ? { pets: "Pets que você cuidou", ganhou: "Você ganhou", recebeu: "Você recebeu", reemb: "o que você pagou", falta: v => `falta receber ${U.brl2(v)}`, amais: v => `recebido adiantado ${U.brl2(v)}`, cab: "recebido" }
    : { pets: "Pets que cuidou", ganhou: "Ela ganhou", recebeu: "Recebeu de você", reemb: "o que ela pagou", falta: v => `falta ${U.brl2(v)}`, amais: v => `adiantado ${U.brl2(v)}`, cab: "pago" };
  const t = h.tot;
  const kpis = `<div class="panel rh-resumo"><h3 style="margin:0 0 8px">${U.esc(o.titulo)}</h3><div class="rh-kpis">
      <div><small>${L.pets}</small><b>${t.pets.length}</b><span>${contaPets(t.pets)}</span></div>
      <div><small>Cuidados</small><b>${t.cuidados}</b><span>contando os que estão acontecendo</span></div>
      <div><small>${L.ganhou}</small><b>${U.brl2(t.ganhou + t.avulso)}</b><span>${t.avulso ? `com ${U.brl2(t.avulso)} pagos à parte` : "cuidados que terminaram"}${t.previsto ? ` · + ${U.brl2(t.previsto)} dos próximos` : ""}</span></div>
      <div><small>${L.recebeu}</small><b>${U.brl2(t.recebeu)}</b><span>${U.plural(t.nPix, "pagamento", "pagamentos")}</span></div></div></div>`;
  const cartao = m => {
    const pets = Object.values(m.pets), saldo = m.saldoFim;
    const linhas = m.cuidados.sort((a, b) => a.fim.localeCompare(b.fim)).map(x => `<a class="item" href="${o.link(x.p)}"><div class="main"><div class="t">${o.nomeServ(x.p)}</div>
        <div class="s">${U.svcPill(x.p.servico)} ${U.esc(U.periodo(x.p.data_inicio, x.p.data_fim))}</div></div>
        <div class="r"><div class="v">${U.brl2(x.v)}</div><small class="muted">${x.feito ? "terminou" : "previsto"}</small></div></a>`).join("");
    return `<div class="panel rh-mes" data-ym="${m.ym}"><div class="rh-mes-top"><h3>${nomeMes(m.ym)}${m.atual ? " <small>até hoje</small>" : m.futuro ? " <small>previsto</small>" : ""}</h3>
        ${m.recebeu ? `<div class="rh-mes-v"><b>${U.brl2(m.recebeu)}</b><small>${L.cab} no mês</small></div>` : ""}</div>
      <p class="muted rh-pets">${m.cuidados.length ? `${U.plural(m.cuidados.length, "cuidado", "cuidados")} · ${contaPets(pets)}${pets.length ? `: ${pets.map(p => U.esc(p.rotulo || p.nome)).join(", ")}` : ""}` : "Sem cuidados terminando neste mês"}</p>
      <table class="rep-tab"><tbody>
        ${m.ganhou ? `<tr><th>${L.ganhou} <small>cuidados que terminaram</small></th><td>${U.brl2(m.ganhou)}</td></tr>` : ""}
        ${m.previsto ? `<tr><th>${m.futuro ? "Vai ganhar" : "Ainda vai ganhar"} <small>${m.futuro ? "cuidados que terminam neste mês" : "terminam ainda este mês"}</small></th><td>${U.brl2(m.previsto)}</td></tr>` : ""}
        ${m.reemb ? `<tr><th>Reembolsos <small>${L.reemb}</small></th><td>${U.brl2(m.reemb)}</td></tr>` : ""}
        ${m.avulso ? `<tr><th>Pago à parte <small>${U.esc(pacotes(m.avulsos))}</small></th><td>${U.brl2(m.avulso)}</td></tr>` : ""}
        ${m.recebeu ? `<tr><th>${L.recebeu} <small>${U.plural(m.nPix, "pagamento", "pagamentos")}</small></th><td class="neg">− ${U.brl2(m.recebeu)}</td></tr>` : ""}
        ${saldo != null ? `<tr class="tot"><th>${m.atual ? "Até hoje" : "No fim do mês"}</th><td>${saldo > 0.004 ? L.falta(saldo) : saldo < -0.004 ? L.amais(-saldo) : "em dia"}</td></tr>` : ""}
      </tbody></table>
      ${linhas ? `<details class="rh-det"><summary>Ver os cuidados</summary><div class="list">${linhas}</div></details>` : ""}</div>`;
  };
  return `${kpis}<h2 class="sec">Mês a mês</h2>${h.meses.map(cartao).join("")}
    <p class="muted fin-nota">Cada cuidado conta no mês em que termina (uma hospedagem de 21/12 a 08/01 entra em janeiro). <b>${L.recebeu}</b> soma os Pix${o.eu ? "" : " lançados como adiantamento, os acertos"} e o que foi pago à parte. <b>No fim do mês</b> é o acumulado até ali: ${o.eu ? "quanto faltava receber ou quanto já tinha recebido a mais" : "quanto faltava pagar ou quanto você tinha adiantado"}.</p>`;
}
