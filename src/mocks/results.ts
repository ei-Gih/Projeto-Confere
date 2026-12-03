import {
  FORMAT_VALID_FIXED,
  type Status,
  type VerificationResult,
  type VerificationType,
} from "../types/verification";
export const statuses: Record<Status, { title: string; description: string }> =
  {
    verified: {
      title: "Origem verificada",
      description: "Autenticidade comprovada dentro do escopo da consulta.",
    },
    format_valid: {
      title: "Formato válido",
      description: FORMAT_VALID_FIXED,
    },
    inconclusive: {
      title: "Inconclusivo",
      description: "Não há informações suficientes para confirmar a origem.",
    },
    high_risk: {
      title: "Alto risco de fraude",
      description: "Identificamos sinais suspeitos nesta comunicação.",
    },
    irregular_source: {
      title: "Situação irregular na fonte",
      description: "A fonte informa situação cadastral irregular.",
    },
  };
export function demoResult(
  type: VerificationType,
  status: Status = "inconclusive",
): VerificationResult {
  return {
    id: crypto.randomUUID(),
    type,
    status,
    title: statuses[status].title,
    summary:
      "Exemplo fictício de resultado. O conteúdo informado não foi classificado nem consultado em fontes externas.",
    evidence:
      status === "verified"
        ? [
            "Exemplo fictício: assinatura de uma comunicação de teste reconhecida.",
          ]
        : status === "high_risk"
          ? [
              "Exemplo fictício: pedido de pagamento urgente.",
              "Exemplo fictício: domínio diferente de um canal oficial.",
            ]
          : status === "format_valid"
            ? ["Exemplo fictício: estrutura de código conferida sem erros."]
            : [
              "Não foram consultadas fontes de reputação, registros de emissão ou canais oficiais.",
            ],
    sources: [],
    limitations: [
      "Esta é uma demonstração da interface, sem análise real de autenticidade ou fraude.",
      "O status exibido não se aplica ao dado informado.",
    ],
    recommendations:
      status === "high_risk"
        ? [
            "Em uma situação com esses sinais, não realize o pagamento. Contate a empresa por um canal oficial independente.",
          ]
        : [
            "Confirme as informações por um canal oficial independente antes de clicar, pagar ou compartilhar dados.",
          ],
    analyzedAt: new Date().toISOString(),
    demonstrative: true,
  };
}
