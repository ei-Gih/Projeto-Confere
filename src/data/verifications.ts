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
    help: "Comparamos o endereço do site com uma pequena lista de exemplos e procuramos sinais de imitação. Para sites terminados em .br, consultamos dados públicos do Registro.br. Isso não confirma que o site seja seguro. O link não é aberto.",
  },
  {
    type: "mensagem",
    name: "Mensagem",
    title: "Verificar mensagem",
    description: "Analise uma mensagem recebida.",
    icon: MessageCircle,
    placeholder: "Cole ou digite a mensagem suspeita aqui...",
    label: "Mensagem recebida",
    help: "Procuramos links, códigos Pix, chaves, telefones e sinais comuns de golpe, como urgência, pedido de senha ou pagamento para liberar conta. Não avaliamos a intenção de quem enviou. Remova senhas e dados sensíveis.",
  },
  {
    type: "pix",
    name: "Pix ou QR Code",
    title: "Verificar Pix ou QR Code",
    description: "Confira dados de pagamento.",
    icon: QrCode,
    placeholder: "Cole uma chave Pix ou código copia e cola",
    label: "Chave Pix ou código de pagamento",
    help: "Conferimos o formato da chave ou do código Pix. Não consultamos bancos nem o DICT, e a leitura de um código não valida o beneficiário. Não realizamos pagamentos.",
  },
  {
    type: "documento",
    name: "Documento",
    title: "Verificar documento",
    description: "Verifique um arquivo recebido.",
    icon: FileText,
    placeholder: "",
    label: "Documento",
    help: "Hoje só validamos o tipo e o tamanho do arquivo. O conteúdo não é analisado. Não envie documentos com informações sensíveis.",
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
    help: "Consultamos o CNPJ na BrasilAPI. Se informar o nome, comparamos com a razão social e o nome fantasia. Um CNPJ ativo não comprova a legitimidade de uma comunicação, oferta ou investimento.",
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
  link: "Dados públicos do Registro.br sobre sites terminados em .br. Isso não mede a reputação do site.",
  empresa: "CNPJ numérico pela BrasilAPI. Busca somente por nome indisponível.",
  pix: "Conferência de formato no servidor do Confere. Não consulta bancos nem o DICT.",
  telefone:
    "Formato e DDD pela lista pública da Anatel. Não consulta operadoras.",
  mensagem:
    "Itens extraídos e conferidos no servidor. Só sites terminados em .br são consultados no Registro.br.",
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
  sources: realSources[v.type],
  criteria:
    v.type === "documento"
      ? "O navegador valida tipo e tamanho do arquivo. Não há rota de análise; o envio fica bloqueado com aviso de indisponibilidade."
      : v.type === "empresa"
        ? "Com a API configurada, consulta CNPJ e compara o nome opcional com o cadastro. Busca somente por nome fica indisponível. Sem API, os exemplos do navegador não analisam o conteúdo enviado."
        : "Com o serviço configurado (VITE_API_BASE_URL), o status vem do servidor do Confere e segue o modelo de três camadas: origem verificada, formato válido e sinais de alerta como orientação. Sem o serviço, o exemplo do navegador não analisa o conteúdo enviado.",
  limitations:
    "Mesmo com o serviço, não há garantia de origem nem avaliação completa de fraude. Sem o serviço configurado, os exemplos do navegador não analisam o dado informado. Documento e busca somente por nome ficam indisponíveis.",
  additional:
    "Resultados reais trazem evidência e fonte com link e data. O status 'verificado' só aparece com fonte completa.",
}));
