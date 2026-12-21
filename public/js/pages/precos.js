// v2.24 · Tabela de preços (só gestão). Lê os mesmos números do gerador de propostas (js/tabela.js),
// então o que aparece aqui é exatamente o que a proposta cobra.
import * as U from "../ui.js";
import { T, VERSAO_TABELA, travelDisc, hospDisc, visitasMes, pacoteDesc, r5 } from "../tabela.js";

const PORTES = [["P", "Pequeno", "até 10 kg"], ["M", "Médio", "10 a 25 kg"], ["G", "Grande", "25 a 40 kg"], ["GG", "Gigante", "40 kg+"], ["gato", "Gato", ""]];
const pct = x => `${Math.round(x * 100)}%`;
const tab = (cab, linhas, cls = "") => `<div class="pr-tab ${cls}"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead>
  <tbody>${linhas.map(l => `<tr>${l.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const bloco = (id, titulo, sub, corpo) => `<details class="panel pr-bloco" id="pr-${id}" ${id === "visita" || id === "hosp" ? "open" : ""}>
  <summary><span><b>${titulo}</b><small>${sub}</small></span></summary><div class="pr-corpo">${corpo}</div></details>`;

export async function mount(root) {
  const DIAS_V = [1, 3, 5, 10, 15, 25], DIAS_H = [1, 3, 7, 14, 21, 30];

  const visita = bloco("visita", "Visita (pet sitter)", `${U.brl(T.visita)} a visita`,
    tab(["", "Valor"], [
      ["1ª visita do dia", U.brl2(T.visita)],
      ["2ª visita no mesmo dia", `${U.brl2(T.visita * T.segundaVisita)} <small>(${pct(T.segundaVisita)})</small>`],
      ["Pet a mais que passeia", `+ ${U.brl2(T.visita * T.extraPasseio)} <small>(${pct(T.extraPasseio)})</small>`],
      ["Pet a mais sem passeio (gato, idoso…)", `+ ${U.brl2(T.extraSemPasseio)}`],
    ]) +
    `<h4>Desconto por quantidade de visitas</h4>` +
    tab(["Visitas", "Desconto"], [["1 a 4", "—"], ["5 a 9", pct(travelDisc(5))], ["10 a 24", pct(travelDisc(10))], ["25 ou mais", pct(travelDisc(25))]]) +
    `<h4>Quanto fica (1 visita por dia, 1 pet)</h4>` +
    tab(["Dias", "Total", "Por visita"], DIAS_V.map(n => { const v = r5(T.visita * n * (1 - travelDisc(n))); return [`${n} ${n > 1 ? "dias" : "dia"}`, U.brl(v), U.brl2(v / n)]; })));

  const pacote = bloco("pacote", "Pacote mensal de visitas", "para quem trabalha fora",
    tab(["Plano", "Visitas no mês", "Desconto", "Fica"], [1, 3, 5].map(n => {
      const v = visitasMes(n), d = pacoteDesc(n); return [`${n}x por semana`, v, pct(d), U.brl(r5(T.visita * v * (1 - d)))];
    })) + `<p class="muted pr-nota">O mês conta ${String(T.semanasMes).replace(".", ",")} semanas. Mais de 7 visitas na semana: as que passam de 1 por dia saem pela 2ª visita do dia (${pct(T.segundaVisita)}).</p>`);

  const hosp = bloco("hosp", "Hospedagem no Pet Lar", "diária por porte",
    tab(["Porte", "Diária", "Só fim de semana"], PORTES.map(([k, n, kg]) => [`${n}${kg ? ` <small>${kg}</small>` : ""}`, U.brl(T.hosp[k]), U.brl(T.hosp[k] * (1 + T.fimDeSemana))])) +
    `<p class="muted pr-nota"><b>Só fim de semana</b> (+${pct(T.fimDeSemana)}): estadia de até 4 dias, só entre sexta e segunda, pegando sábado ou domingo. Não soma com feriado. Pet a mais: ${pct(T.hospExtra)} da diária dele. Conta o dia de entrada e o de saída.</p>` +
    `<h4>Desconto por quantidade de diárias</h4>` +
    tab(["Diárias", "Desconto"], [["1 a 6", "—"], ["7 a 20", pct(hospDisc(7))], ["21 ou mais", pct(hospDisc(21))]]) +
    `<h4>Quanto fica em R$ (1 pet, dias comuns)</h4>` +
    tab(["Diárias", ...PORTES.map(p => p[0] === "gato" ? "Gato" : p[0])], DIAS_H.map(n => [String(n), ...PORTES.map(([k]) => r5(T.hosp[k] * n * (1 - hospDisc(n))).toLocaleString("pt-BR"))]), "pr-larga pr-num"));

  const estendida = bloco("estendida", "Visita estendida", "mesma tabela da hospedagem",
    tab(["Porte", "Dia útil", "Sábado ou domingo"], PORTES.map(([k, n]) => [n, U.brl(T.hosp[k]), U.brl(T.hosp[k] * (1 + T.fimDeSemana))])) +
    `<p class="muted pr-nota">Usa a diária da hospedagem pelo porte. Pet a mais: ${pct(T.hospExtra)}. Sábado e domingo: +${pct(T.fimDeSemana)}.</p>`);

  const banho = bloco("banho", "Banho e tosa em casa", "por porte e plano",
    tab(["Porte", "Avulso", "Quinzenal", "Semanal"], PORTES.map(([k, n]) => {
      const p = T.banho[k], q = T.banhoPlano.quinzenal, s = T.banhoPlano.semanal;
      return [n, U.brl(p), `${U.brl(p * q.n * (1 - q.d))}<small> /mês</small>`, k === "gato" ? "—" : `${U.brl(p * s.n * (1 - s.d))}<small> /mês</small>`];
    }), "pr-larga") +
    `<p class="muted pr-nota">Quinzenal: ${T.banhoPlano.quinzenal.n} banhos no mês, −${pct(T.banhoPlano.quinzenal.d)}. Semanal: ${T.banhoPlano.semanal.n} banhos, −${pct(T.banhoPlano.semanal.d)} (gato não tem semanal). 2º pet: −${pct(T.banho2pet)}.</p>` +
    `<h4>Banho no último dia das visitas</h4>` +
    tab(["Porte", "Valor"], PORTES.map(([k, n]) => [n, U.brl(T.combo[k])])));

  const extras = bloco("extras", "Adicionais", "deslocamento e feriado",
    tab(["", "Valor"], [
      ["Deslocamento (fora de BC)", `${U.brl(T.desloc)} <small>por ida, dá para não cobrar</small>`],
      ["Feriado (24, 25 e 31/12, 1/1, Carnaval)", `+${pct(T.feriado)} no dia`],
      ["Arredondamento", "múltiplo de R$ 5"],
    ]));

  root.innerHTML = `<h1 class="pg">Tabela de preços</h1>
    <p class="muted" style="margin-top:-6px">Tabela ${VERSAO_TABELA}. São os mesmos valores que o gerador de propostas usa. Exemplos sem feriado e sem deslocamento.</p>
    <div class="pr-atalhos">${[["visita", "Visita"], ["pacote", "Pacote"], ["hosp", "Hospedagem"], ["estendida", "Estendida"], ["banho", "Banho"], ["extras", "Adicionais"]].map(([k, t]) => `<a class="chip" href="#/precos" data-ir="${k}">${t}</a>`).join("")}</div>
    ${visita}${pacote}${hosp}${estendida}${banho}${extras}
    <a class="btn primary" href="#/proposta/nova" style="margin-top:8px">Fazer uma proposta</a>`;
  root.addEventListener("click", e => {
    const a = e.target.closest("[data-ir]"); if (!a) return; e.preventDefault();
    const d = root.querySelector(`#pr-${a.dataset.ir}`); d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
