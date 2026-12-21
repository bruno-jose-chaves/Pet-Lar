// Pet Lar · chaves de funcionamento que mudam com o tempo.

// Fotos e vídeos do diário: por enquanto a Lari manda pelo WhatsApp (decisão do Bruno, 12/11/2026),
// para não pagar armazenamento maior agora. Para voltar a guardar no painel, troque para true.
// O código de envio (foto, vídeo em alta, medidor de espaço) continua pronto.
export const MIDIA_NO_PAINEL = true; // v2.18: fotos voltam para o painel e para a página do tutor (decisão do Bruno, 04/12/2026)
export const midiaNoPainel = () => { if (MIDIA_NO_PAINEL) return true; try { return localStorage.getItem("petlar_midia_painel") === "1"; } catch { return false; } }; // o "1" no aparelho é só para testes

// v2.27 · Relatório de visita (diário do dia: marcar comeu/passeou, fotos, resumo para o tutor).
// Em espera por decisão do Bruno (21/12/2026): some do painel e da página do tutor. O código e os dados continuam.
// Para voltar, troque para true.
export const DIARIO_ATIVO = false || (typeof window !== "undefined" && window.__PETLAR_DIARIO === true); // o "true" de teste só existe nos testes automáticos

