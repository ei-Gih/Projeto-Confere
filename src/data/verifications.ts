import {
  Link,
  MessageCircle,
  QrCode,
  FileText,
  Phone,
  Building2,
  ShieldCheck,
} from "lucide-react";
import type { VerificationType } from "../types/verification";
export const verifications = [
  {
    type: "link",
    name: "Site ou link",
    title: "Verificar site ou link",
    description: "Confira um endereço suspeito.",
    icon: Link,
    placeholder: "https://exemplo.com",
    label: "Endereço do site",
    help: "Cole o endereço completo. O Confere não abre o link informado.",
  },
  {
    type: "mensagem",
    name: "Mensagem",
    title: "Verificar mensagem",
    description: "Analise uma mensagem recebida.",
    icon: MessageCircle,
    placeholder: "Cole ou digite a mensagem suspeita aqui...",
    label: "Mensagem recebida",
    help: "Remova senhas, dados pessoais desnecessários e informações bancárias sensíveis.",
  },
  {
    type: "pix",
    name: "Pix ou QR Code",
    title: "Verificar Pix ou QR Code",
    description: "Confira dados de pagamento.",
    icon: QrCode,
    placeholder: "Cole uma chave Pix ou código copia e cola",
    label: "Chave Pix ou código de pagamento",
    help: "O Confere não realiza pagamentos nem transferências. A leitura de um código não valida o beneficiário.",
  },
  {
    type: "documento",
    name: "Documento",
    title: "Verificar documento",
    description: "Verifique um arquivo recebido.",
    icon: FileText,
    placeholder: "",
    label: "Documento",
    help: "Selecione apenas o necessário. Não envie documentos com informações sensíveis.",
  },
  {
    type: "telefone",
    name: "Telefone",
    title: "Verificar telefone",
    description: "Confira um número de contato.",
    icon: Phone,
    placeholder: "(11) 99999-9999",
    label: "Número de telefone",
    help: "Não exibimos dados privados de proprietários de números telefônicos.",
  },
  {
    type: "empresa",
    name: "Empresa",
    title: "Consultar empresa",
    description: "Consulte uma empresa.",
    icon: Building2,
    placeholder: "Digite o nome da empresa",
    label: "Nome da empresa",
    help: "Um CNPJ ativo não comprova a legitimidade de uma comunicação, oferta ou investimento.",
  },
  {
    type: "autenticidade",
    name: "Autenticidade",
    title: "Verificar autenticidade",
    description: "Confira um código de comunicação oficial.",
    icon: ShieldCheck,
    placeholder: "Digite o código de verificação",
    label: "Código de verificação",
    help: "Uma assinatura válida comprova a origem e a integridade dentro do modelo adotado, sem garantir toda ação proposta.",
  },
] satisfies {
  type: VerificationType;
  name: string;
  title: string;
  description: string;
  icon: typeof Link;
  placeholder: string;
  label: string;
  help: string;
}[];
/** Fontes por modalidade quando o serviço está configurado. */
const realSources: Record<VerificationType, string> = {
  link: "Domínios .br pelo RDAP do Registro.br. Outros domínios não são consultados.",
  empresa: "CNPJ numérico pela BrasilAPI. A busca por nome é demonstrativa.",
  pix: "Conferência de formato no servidor do Confere. Não consulta bancos nem o DICT.",
  telefone: "Formato e DDD pela lista pública da Anatel. Não consulta operadoras.",
  mensagem:
    "Itens extraídos e conferidos no servidor. Só domínios .br são consultados no Registro.br.",
  autenticidade:
    "Assinatura do Confere e registros DNS (SPF, DMARC, DKIM). Sem chave real configurada, não comprova origem.",
  documento:
    "Nenhuma fonte externa. Validação local de tipo e tamanho; o conteúdo não é analisado.",
};
export const methodology = verifications.map((v) => ({
  ...v,
  methodology:
    v.type === "documento"
      ? "Validação local do formato e tamanho do arquivo. O conteúdo não é analisado neste MVP."
      : v.type === "pix"
        ? "Leitura local de QR Codes por câmera ou imagem e identificação do formato de entrada. Não há consulta de beneficiário."
        : "Validação local do preenchimento e, quando aplicável, do formato informado.",
<<<<<<< Updated upstream
=======
<<<<<<< HEAD
  sources: realSources[v.type],
  criteria:
    "Com o serviço configurado (VITE_API_BASE_URL), o status vem do servidor do Confere e segue o modelo de três camadas: Verificado com fonte, Formato válido e sinais de alerta como orientação. Sem o serviço configurado, o resultado é um exemplo fixo, independente do conteúdo enviado.",
  limitations:
    "Mesmo com o serviço, não há garantia de origem nem avaliação completa de fraude. Sem o serviço configurado, a tela é demonstrativa e não analisa o dado informado.",
  additional:
    "Resultados reais trazem evidência e fonte com link e data. O status 'verificado' só aparece com fonte completa.",
=======
>>>>>>> Stashed changes
  sources:
    v.type === "empresa"
      ? "BrasilAPI para consulta por CNPJ."
      : "Nenhuma fonte externa integrada.",
  criteria: "O resultado depende dos dados retornados pela API habilitada.",
  limitations: "Sem uma integração disponível, a consulta não gera resultado.",
  additional: "Dados cadastrais não comprovam a legitimidade de uma oferta.",
<<<<<<< Updated upstream
=======
>>>>>>> 044c760c9788e6fd242e324353ce3b642979eecd
>>>>>>> Stashed changes
}));
