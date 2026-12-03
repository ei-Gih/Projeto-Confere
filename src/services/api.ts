import { API_BASE_URL, usesRealVerification } from "../config";
import type {
  VerificationInput,
  VerificationResult,
  VerificationType,
} from "../types/verification";
export async function verify(
  type: VerificationType,
  input: VerificationInput,
  signal?: AbortSignal,
): Promise<VerificationResult> {
  if (signal?.aborted) throw new DOMException("Cancelado", "AbortError");
  // Sem fonte real neste serviço: falha na hora, sem atraso e sem resultado simulado.
  if (isUnavailableQuery(type, input.method)) {
    throw new Error(UNAVAILABLE_MESSAGE);
  }
  if (!usesRealVerification(type, input.method)) {
    // Modo sem API: resultado demonstrativo, sem fontes e sem análise real.
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", abort);
        resolve();
      }, 650);
      function abort() {
        clearTimeout(timer);
        reject(new DOMException("Cancelado", "AbortError"));
      }
      if (signal?.aborted) abort();
      else signal?.addEventListener("abort", abort, { once: true });
    });
    return demoResult(type);
  }
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 20000);
  const abort = () => timeout.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) timeout.abort();
  try {
    const form = new FormData();
    form.append("value", input.value);
    form.append("method", input.method || "");
    for (const [key, extra] of Object.entries(input.extra ?? {})) {
      if (extra.trim()) form.append(key, extra.trim());
    }
    const response = await fetch(`${API_BASE_URL}/verify/${type}`, {
      method: "POST",
      body: form,
      signal: timeout.signal,
      credentials: "omit",
    });
    if (!response.ok)
      throw new Error(
        "O serviço está indisponível. Tente novamente mais tarde.",
      );
    const payload: unknown = await response.json();
    const result =
      payload && typeof payload === "object" && !Array.isArray(payload)
        ? { evidence: [], sources: [], ...payload }
        : payload;
    if (!isResult(result) || result.type !== type)
      throw new Error(
        "O serviço retornou uma resposta inválida. Tente novamente mais tarde.",
      );
    if (
      result.status !== "inconclusive" &&
      !(result.demonstrative === true && result.status === "high_risk") &&
      !isLabSimulated(result) &&
      (!result.evidence.some((item) => item.trim()) ||
        !result.sources.some((source) => source.name.trim()))
    ) {
      return {
        ...result,
        status: "inconclusive",
        title: "Verificação inconclusiva",
        summary:
          "A resposta não trouxe fonte e evidência suficientes para uma conclusão.",
        limitations: [
          "A classificação exige fonte identificada e evidência.",
          ...result.limitations,
        ],
        recommendations: [
          "Confira a informação por um canal oficial independente.",
        ],
      };
    }
    return result;
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new Error(
        "O serviço retornou uma resposta inválida. Tente novamente mais tarde.",
      );
    if (signal?.aborted) throw new DOMException("Cancelado", "AbortError");
    if (error instanceof TypeError)
      throw new Error(
        "Não foi possível conectar. Confira sua conexão e tente novamente.",
      );
    if (timeout.signal.aborted)
      throw new Error(
        "A consulta demorou mais que o esperado. Tente novamente.",
      );
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
function isResult(value: unknown): value is VerificationResult {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  if (r.company !== undefined) {
    if (!r.company || typeof r.company !== "object") return false;
    const company = r.company as Record<string, unknown>;
    if (
      ![
        "legalName",
        "tradeName",
        "cnpj",
        "registrationStatus",
        "openedAt",
      ].every((k) => company[k] === undefined || typeof company[k] === "string")
    )
      return false;
    if (
      company.officialChannels !== undefined &&
      (!Array.isArray(company.officialChannels) ||
        !company.officialChannels.every((c) => typeof c === "string"))
    )
      return false;
  }
  return (
    !Number.isNaN(Date.parse(String(r.analyzedAt))) &&
    ["id", "type", "title", "summary", "analyzedAt"].every(
      (k) => typeof r[k] === "string",
    ) &&
    [
      "link",
      "mensagem",
      "pix",
      "documento",
      "telefone",
      "empresa",
      "autenticidade",
    ].includes(String(r.type)) &&
    typeof r.status === "string" &&
    [
      "verified",
      "format_valid",
      "inconclusive",
      "high_risk",
      "irregular_source",
    ].includes(
      r.status,
    ) &&
    (r.demonstrative === false ||
      (r.demonstrative === true &&
        (r.status === "high_risk" || isLabSimulated(r)))) &&
    ["evidence", "limitations", "recommendations"].every(
      (k) =>
        Array.isArray(r[k]) &&
        (r[k] as unknown[]).every((x) => typeof x === "string"),
    ) &&
    Array.isArray(r.sources) &&
    r.sources.every(isSource) &&
    (r.nextSteps === undefined ||
      (Array.isArray(r.nextSteps) &&
        r.nextSteps.every((x) => typeof x === "string"))) &&
    (r.alertSignals === undefined ||
      (Array.isArray(r.alertSignals) &&
        r.alertSignals.every(
          (a) =>
            a &&
            typeof a === "object" &&
            typeof a.text === "string" &&
            isSource(a.source),
        )))
  );
}
function isSource(s: unknown) {
  if (!s || typeof s !== "object") return false;
  const source = s as Record<string, unknown>;
  return (
    typeof source.name === "string" &&
    (source.url === undefined || typeof source.url === "string") &&
    (source.checkedAt === undefined ||
      (typeof source.checkedAt === "string" &&
        !Number.isNaN(Date.parse(source.checkedAt))))
  );
}
export const verifyLink = (input: VerificationInput, signal?: AbortSignal) =>
  verify("link", input, signal);
export const verifyMessage = (input: VerificationInput, signal?: AbortSignal) =>
  verify("mensagem", input, signal);
export const verifyPix = (input: VerificationInput, signal?: AbortSignal) =>
  verify("pix", input, signal);
export const verifyDocument = (
  input: VerificationInput,
  signal?: AbortSignal,
) => verify("documento", input, signal);
export const verifyPhone = (input: VerificationInput, signal?: AbortSignal) =>
  verify("telefone", input, signal);
export const verifyCompany = (input: VerificationInput, signal?: AbortSignal) =>
  verify("empresa", input, signal);
export const verifyAuthenticity = (
  input: VerificationInput,
  signal?: AbortSignal,
) => verify("autenticidade", input, signal);

const demoTitles: Record<VerificationResult["status"], string> = {
  verified: "Origem verificada",
  format_valid: "Formato válido",
  inconclusive: "Inconclusivo",
  high_risk: "Alto risco de fraude",
  irregular_source: "Situação irregular na fonte",
};

/** Resultado do modo sem API: demonstrativo, sem fontes e sem análise real. */
export function demoResult(
  type: VerificationType,
  status: VerificationResult["status"] = "inconclusive",
): VerificationResult {
  return {
    id: crypto.randomUUID(),
    type,
    status,
    title: demoTitles[status],
    summary:
      "Exemplo de demonstração. O conteúdo informado não foi classificado nem consultado em fontes externas.",
    evidence: [
      "Exemplo de demonstração: nenhuma consulta foi feita.",
    ],
    sources: [],
    limitations: [
      "Esta é uma demonstração da interface, sem análise real de autenticidade ou fraude.",
      "O status exibido não se aplica ao dado informado.",
    ],
    recommendations: [
      "Confirme as informações por um canal oficial independente antes de clicar, pagar ou compartilhar dados.",
    ],
    analyzedAt: new Date().toISOString(),
    demonstrative: true,
  };
}

/** Marca do laboratório: fonte "Base FICTÍCIA do laboratório" ou título "Exemplo fictício". */
export const LAB_SOURCE_PREFIX = "Base FICTÍCIA do laboratório";
export function isLabSimulated(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  if (r.demonstrative !== true) return false;
  const title = typeof r.title === "string" ? r.title : "";
  const sources = Array.isArray(r.sources) ? r.sources : [];
  return (
    title.startsWith("Exemplo fictício") ||
    sources.some(
      (s) =>
        s &&
        typeof s === "object" &&
        typeof (s as { name?: unknown }).name === "string" &&
        (s as { name: string }).name.startsWith(LAB_SOURCE_PREFIX),
    )
  );
}

/** Consultas que não têm fonte real em nenhum modo: documento e empresa por nome. */
export function isUnavailableQuery(type: VerificationType, method?: string) {
  return type === "documento" || (type === "empresa" && method !== "cnpj");
}

export const UNAVAILABLE_MESSAGE =
  "Esta consulta ainda não tem fonte real neste serviço. Hoje estão disponíveis a consulta de CNPJ, as conferências de formato e a checagem de sinais em mensagens e links.";
