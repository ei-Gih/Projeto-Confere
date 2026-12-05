/**
 * Orientação, não veredito: sinais comuns de golpe baseados em orientações
 * públicas do Banco Central e da Polícia Federal. Não indicam que o conteúdo
 * analisado é ou não golpe.
 */
export const WARNING_SIGNS = [
  "Pedido de senha, código de verificação ou dados pessoais.",
  "Urgência, ameaça de bloqueio ou prazo muito curto.",
  "Link encurtado ou endereço diferente do canal oficial.",
  "Pedido de Pix para “liberar” conta, prêmio ou valor.",
  "Número de telefone sem DDD válido ou que não corresponde a canal oficial.",
] as const;

export const NEXT_STEP =
  "Confirme pelo telefone oficial da empresa ou instituição. Não clique em links e não faça pagamentos.";
