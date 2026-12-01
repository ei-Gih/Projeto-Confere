// Orientações por modalidade (camada 3): próximos passos e sinais de alerta.
// São orientação, nunca veredito: não alteram o status do resultado.
// Textos resumidos das cartilhas abaixo, lidas em 30/11/2026.

const BCB_PIX = {
  name: "Banco Central do Brasil — Segurança no Pix",
  url: "https://www.bcb.gov.br/estabilidadefinanceira/pix-seguranca",
};
const PF_EVITE = {
  name: "Polícia Federal e CERT.br — Golpes: Evite Fraudes (fascículo, PDF de 30/03/2026)",
  url: "https://www.gov.br/pf/pt-br/assuntos/combate-a-crimes-ciberneticos/cartilhas-de-seguranca-da-informacao/fasciculo-golpes-evite-fraudes-digital-policiafederal.pdf",
};
const PF_ENGANAR = {
  name: "Polícia Federal e CERT.br — Golpes: Não se Deixe Enganar (fascículo de março/2026)",
  url: "https://www.gov.br/pf/pt-br/assuntos/combate-a-crimes-ciberneticos/cartilhas-de-seguranca-da-informacao/fasciculo-golpes-alta-policiafederal.pdf",
};
/** Data em que o conteúdo das cartilhas foi lido para escrever estes textos. */
export const GUIDANCE_CHECKED_AT = "2026-11-30T21:40:00-03:00";

const signal = (text, source) => ({ text, source: { ...source, checkedAt: GUIDANCE_CHECKED_AT } });

const GUIDANCE = {
  pix: {
    nextSteps: [
      "Antes de confirmar, confira no app do seu banco o nome de quem vai receber e o valor.",
      "Prefira ler ou copiar QR Codes diretamente de sites e apps oficiais.",
      "Se foi vítima de golpe, conteste a transação no app da sua instituição para acionar o MED, em até 80 dias.",
    ],
    alertSignals: [
      signal("Pedido com urgência, pressão ou promessa de vantagem.", BCB_PIX),
      signal("Nome de quem vai receber diferente do esperado.", BCB_PIX),
      signal("QR Code recebido por mensagem ou com adesivo colado por cima em local público.", PF_EVITE),
      signal("Pedido para devolver um Pix \"recebido por engano\" para outra conta, e não pela opção de devolução do banco.", PF_EVITE),
    ],
  },
  link: {
    nextSteps: [
      "Digite o endereço do site diretamente no navegador, em vez de clicar no link.",
      "Instale apps só de lojas oficiais e nunca use link ou app recebido por mensagem.",
    ],
    alertSignals: [
      signal("Link recebido por SMS, e-mail ou mensagem, mesmo de conhecidos: a conta deles pode ter sido invadida.", PF_EVITE),
      signal("Oferta com preço muito abaixo do normal.", PF_EVITE),
      signal("Mensagem sobre CPF cancelado, encomenda retida, pagamento pendente, recadastramento de token ou pontos expirando.", PF_ENGANAR),
    ],
  },
  mensagem: {
    nextSteps: [
      "Não responda. Denuncie a mensagem na plataforma e bloqueie o contato.",
      "Confirme a história com a organização ou a pessoa por um contato oficial ou já conhecido.",
    ],
    alertSignals: [
      signal("Ameaça, pressa, apelo afetivo, constrangimento ou pedido de segredo.", PF_ENGANAR),
      signal("Vantagem boa demais, oportunidade exclusiva, ordem de autoridade ou promessa de dinheiro fácil.", PF_ENGANAR),
      signal("Mensagem sobre CPF cancelado, encomenda retida, oferta de emprego ou pagamento pendente.", PF_ENGANAR),
    ],
  },
  telefone: {
    nextSteps: [
      "Fale com a pessoa pelo contato de sempre e não salve um número novo sem confirmar.",
      "Evite atender números desconhecidos e use os filtros da operadora ou do celular.",
    ],
    alertSignals: [
      signal("Foto de pessoa conhecida com número de telefone diferente.", PF_EVITE),
      signal("Áudio ou vídeo com voz ou rosto conhecido pedindo dinheiro ou indicando investimento.", PF_ENGANAR),
    ],
  },
  empresa: {
    nextSteps: [
      "Em caso de dúvida, fale com a empresa pelos canais oficiais.",
      "Antes de pagar, confira se o nome e o CNPJ de quem vai receber são do fornecedor contratado.",
    ],
    alertSignals: [
      signal("Boleto ou cobrança com nome ou CNPJ de quem recebe diferente do fornecedor que você contratou.", PF_EVITE),
      signal("Perfil em rede social que não aparece na página oficial da empresa.", PF_EVITE),
    ],
  },
  autenticidade: {
    nextSteps: [
      "Confirme a comunicação com a organização por um contato oficial ou já conhecido.",
    ],
    alertSignals: [
      signal("Contato que já sabe seus dados: golpistas usam informações vazadas e públicas para parecer verdadeiros.", PF_ENGANAR),
      signal("Pedido de senha ou de código de verificação.", PF_EVITE),
    ],
  },
};

/** Devolve cópias das orientações da modalidade, ou {} quando não houver. */
export function guidanceFor(type) {
  const item = GUIDANCE[type];
  if (!item) return {};
  return {
    nextSteps: [...item.nextSteps],
    alertSignals: item.alertSignals.map((entry) => ({ text: entry.text, source: { ...entry.source } })),
  };
}

export const GUIDANCE_TYPES = Object.keys(GUIDANCE);
