// Tabela de preços da Pet Lar (v2.4 · 10/12/2026). Um lugar só: o gerador de propostas e a aba "Tabela de preços" leem daqui.
export const VERSAO_TABELA = "v2.4";
export const T = {
  visita: 60, desloc: 30, extraPasseio: 0.60, extraSemPasseio: 15, feriado: 0.20, fimDeSemana: 0.20,
  hosp: { P: 100, M: 120, G: 140, GG: 160, gato: 100 }, hospExtra: 0.60, // a visita estendida usa esta mesma tabela
  banho: { P: 90, M: 120, G: 160, GG: 200, gato: 100 },
  combo: { P: 70, M: 90, G: 120, GG: 150, gato: 80 }, banho2pet: 0.10,
  pacotes: { 1: { v: 4, d: .05 }, 3: { v: 13, d: .10 }, 5: { v: 21, d: .15 } }, segundaVisita: 0.50, semanasMes: 4.3,
  banhoPlano: { avulso: { n: 1, d: 0 }, quinzenal: { n: 2, d: .10 }, semanal: { n: 4, d: .15 } },
};
// descontos por quantidade (iguais aos do gerador)
export const travelDisc = days => days >= 25 ? .15 : days >= 10 ? .10 : days >= 5 ? .05 : 0;
export const hospDisc = n => n >= 21 ? .15 : n >= 7 ? .10 : 0;
export const visitasMes = nSem => Math.round(nSem * T.semanasMes - 0.01);
export const pacoteDesc = n => n >= 5 ? .15 : n >= 3 ? .10 : .05;
export const r5 = v => Math.round(v / 5) * 5;
