// Célula padrão: é a opção "Entrar como membro" da página inicial.
// As senhas de líder pessoais dela também valem no "Sou líder" da página inicial e liberam o
// "Criar sala" (salas permanentes). A senha geral dela cria só salas temporárias (3 dias).
// ATENÇÃO: este token é a chave da célula. Quem abrir o site vê o botão e entra nela.
// Sem esta constante (null), somem "Entrar como membro", "Sou líder" e "Criar sala" da página inicial.
export const CELULA_PADRAO: { nome: string; token: string } | null = {
  nome: "Célula de jovens",
  token: "iMTCcfv_w84eBteJqaiO3AgdY-4D40otN6bf1oTlACo.kvgl4akTjeYvPugLX6XkWQ",
};
