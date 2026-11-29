export type VerificationType =
  | "link"
  | "mensagem"
  | "pix"
  | "documento"
  | "telefone"
  | "empresa"
  | "autenticidade";
export type Status = "verified" | "inconclusive" | "high_risk";
export interface VerificationResult {
  id: string;
  type: VerificationType;
  status: Status;
  title: string;
  summary: string;
  evidence: string[];
  sources: { name: string; url?: string }[];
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
}
export interface VerificationInput {
  value: string;
  method?: string;
  file?: File;
}
