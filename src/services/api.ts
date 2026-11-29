import { API_BASE_URL, usesRealVerification } from "../config";
import { demoResult } from "../mocks/results";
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
  if (!usesRealVerification(type, input.method)) {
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
    ["verified", "inconclusive", "high_risk"].includes(r.status) &&
    typeof r.demonstrative === "boolean" &&
    ["evidence", "limitations", "recommendations"].every(
      (k) =>
        Array.isArray(r[k]) &&
        (r[k] as unknown[]).every((x) => typeof x === "string"),
    ) &&
    Array.isArray(r.sources) &&
    r.sources.every(
      (s) =>
        s &&
        typeof s === "object" &&
        typeof s.name === "string" &&
        (s.url === undefined || typeof s.url === "string"),
    )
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
