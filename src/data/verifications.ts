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
    help: "Cole o endereço completo. O Confirme não abre o link informado.",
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
    help: "O Confirme não realiza pagamentos nem transferências. A leitura de um código não valida o beneficiário.",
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
export const methodology = verifications.map((v) => ({
  ...v,
  methodology:
    v.type === "documento"
      ? "Validação local do formato e tamanho do arquivo. O conteúdo não é analisado neste MVP."
      : v.type === "pix"
        ? "Leitura local de QR Codes por câmera ou imagem e identificação do formato de entrada. Não há consulta de beneficiário."
        : "Validação local do preenchimento e, quando aplicável, do formato informado.",
  sources: "Nenhuma fonte externa integrada no modo demonstrativo.",
  criteria:
    "As respostas de demonstração são exemplos fixos, independentes do conteúdo enviado.",
  limitations:
    "Não é possível confirmar origem ou avaliar fraude com esta demonstração.",
  additional:
    "A camada de serviços está preparada para uma futura API REST com evidências e fontes identificadas.",
}));
