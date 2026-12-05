export type VerificationType =
  | "link"
  | "mensagem"
  | "pix"
  | "documento"
  | "telefone"
  | "empresa"
  | "autenticidade";
/** irregular_source: a fonte informa situação cadastral irregular (não é veredito de fraude). */
export type Status =
  | "verified"
  | "format_valid"
  | "inconclusive"
  | "high_risk"
  | "irregular_source";
/** Frase fixa exibida na camada "Formato válido" (sem o complemento do servidor). */
export const FORMAT_VALID_FIXED =
  "O formato está correto, mas isso não comprova que o conteúdo é legítimo.";
/** Texto fixo e obrigatório de todo resultado "format_valid" (inclui o servidor). */
export const FORMAT_VALID_NOTICE =
  "O formato está correto, mas isso não comprova que o conteúdo é legítimo. Confirme pelo canal oficial.";
export interface VerificationResult {
  id: string;
  type: VerificationType;
  status: Status;
  title: string;
  summary: string;
  evidence: string[];
  /** checkedAt: data da consulta (ISO 8601), quando a fonte informa. */
  sources: { name: string; url?: string; checkedAt?: string }[];
  limitations: string[];
  recommendations: string[];
  analyzedAt: string;
  demonstrative: boolean;
  company?: {
    legalName?: string;
    tradeName?: string;
    cnpj?: string;
    registrationStatus?: string;
    openedAt?: string;
    officialChannels?: string[];
  };
  /** Camada de orientação: próximos passos curtos (não altera o status). */
  nextSteps?: string[];
  /** Sinais de golpe para orientação, nunca veredito, com a cartilha de origem. */
  alertSignals?: AlertSignal[];
}
export interface AlertSignal {
  text: string;
  source: { name: string; url?: string; checkedAt?: string };
}
export interface VerificationInput {
  value: string;
  method?: string;
  file?: File;
  /** Campos opcionais aceitos pelo servidor: "nome" (CNPJ) e "empresa" (Pix). */
  extra?: Record<string, string>;
}
