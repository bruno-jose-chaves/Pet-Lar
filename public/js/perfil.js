// Quem está usando o painel e o que pode fazer (o banco também garante isso pelo RLS)
export const PAPEIS = {
  admin: { nome: "Administrador", desc: "Tudo, inclusive dar e tirar acessos." },
  gestora: { nome: "Gestora", desc: "Todo o negócio: propostas, valores, financeiro, Pix e configurações. Não mexe em acessos." },
  assistente: { nome: "Assistente", desc: "Rotina dos pets: Hoje, Agenda, Pets e Tutores. Não vê valores, propostas nem financeiro." },
  cuidador: { nome: "Quem cuida", desc: "Quem trabalha com a Pet Lar: vê só os serviços em que foi escalado (agenda com entradas e saídas), a ficha desses pets, o primeiro nome do tutor (sem telefone) e quanto vai receber." },
};
export const perfil = { papel: null, email: null, nome: null };
export const gestao = () => perfil.papel === "admin" || perfil.papel === "gestora";
export const admin = () => perfil.papel === "admin";
export const cuidador = () => perfil.papel === "cuidador";
