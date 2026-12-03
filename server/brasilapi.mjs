import { normalizeCnpj } from "../src/utils/cnpj.ts";
import { source } from "./resultado.mjs";

const SOURCE = {
  name: "BrasilAPI — CNPJ",
  url: "https://brasilapi.com.br/docs#tag/CNPJ",
};
// Identificação fixa e honesta do cliente; não contém dados pessoais.
export const USER_AGENT =
  "Confere/0.2.0 (verificação de CNPJ; sem dados pessoais)";
const MAX_RESPONSE_BYTES = 256 * 1024;
const CACHE_TTL_MS = 60_000;
const REGISTRATION_STATUSES = new Map([
  [1, "NULA"],
  [2, "ATIVA"],
  [3, "SUSPENSA"],
  [4, "INAPTA"],
  [8, "BAIXADA"],
]);
// Situações da fonte que geram "irregular_source" (1, 3, 4 e 8), com a forma
// usada no resumo ("este CNPJ está ...").
const IRREGULAR_STATUSES = new Map([
  ["NULA", "nulo"],
  ["SUSPENSA", "suspenso"],
  ["INAPTA", "inapto"],
  ["BAIXADA", "baixado"],
]);

async function readJson(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Resposta sem corpo");
  if (Number(response.headers.get("content-length")) > MAX_RESPONSE_BYTES) {
    void reader.cancel().catch(() => {});
    throw new Error("Resposta excede o limite");
  }

  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) {
      void reader.cancel().catch(() => {});
      throw new Error("Resposta excede o limite");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks, size).toString("utf8"));
}

function optionalText(value) {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

async function lookup(cnpj, fetchSource) {
  const response = await fetchSource(
    `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`,
    {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    },
  );
  if (response.status !== 200 && response.status !== 404) {
    void response.body?.cancel().catch(() => {});
    throw new Error("Fonte indisponível");
  }

  const data = await readJson(response);
  const result = {
    type: "empresa",
    status: "inconclusive",
    analyzedAt: new Date().toISOString(),
    demonstrative: false,
    sources: [source(SOURCE.name, SOURCE.url)],
    limitations: [
      "A consulta reflete o cadastro disponibilizado pela BrasilAPI. Ela não comprova a legitimidade de ofertas, pagamentos ou comunicações.",
    ],
    recommendations: [
      "Confirme a empresa e a comunicação por um canal oficial independente.",
    ],
  };

  if (response.status === 404 && data?.type === "not_found") {
    return {
      ...result,
      title: "Cadastro não localizado na fonte",
      summary: "A BrasilAPI não encontrou este CNPJ na base consultada.",
      evidence: ["A fonte informou que não localizou o cadastro."],
    };
  }

  if (
    response.status !== 200 ||
    typeof data?.cnpj !== "string" ||
    normalizeCnpj(data.cnpj) !== cnpj
  ) {
    throw new Error("Resposta cadastral inválida");
  }

  const legalName = optionalText(data.razao_social);
  const registrationStatus = REGISTRATION_STATUSES.get(data.situacao_cadastral);
  const evidence = [];
  if (legalName) evidence.push(`Razão social na fonte: ${legalName}.`);
  if (registrationStatus)
    evidence.push(`Situação cadastral na fonte: ${registrationStatus}.`);
  // A fonte devolveu cadastros incoerentes para CNPJ alfanumérico; esse
  // formato nunca gera conclusão.
  const alphanumeric = /[A-Z]/.test(cnpj);
  const active = Boolean(
    !alphanumeric && legalName && registrationStatus === "ATIVA",
  );
  const company = {
    cnpj,
    legalName,
    registrationStatus,
    tradeName: optionalText(data.nome_fantasia),
    openedAt: optionalText(data.data_inicio_atividade),
  };

  // Situação irregular informada pela fonte (só CNPJ numérico). É fato
  // cadastral, nunca acusação de golpe ou fraude.
  if (!alphanumeric && IRREGULAR_STATUSES.has(registrationStatus)) {
    const since = optionalText(data.data_situacao_cadastral);
    return {
      ...result,
      status: "irregular_source",
      title: "Situação irregular na fonte",
      summary: `A fonte informa que este CNPJ está ${IRREGULAR_STATUSES.get(registrationStatus)} na base consultada.`,
      evidence: [
        ...evidence,
        ...(since ? [`Data da situação cadastral na fonte: ${since}.`] : []),
      ],
      limitations: [
        "A situação cadastral não comprova intenção de fraude.",
        ...result.limitations,
      ],
      recommendations: [
        "Antes de pagar ou fechar negócio, confirme a situação da empresa e a comunicação por um canal oficial independente.",
      ],
      company,
    };
  }

  return {
    ...result,
    status: active ? "verified" : "inconclusive",
    title: active
      ? "Cadastro ativo na fonte consultada"
      : "Verificação inconclusiva",
    summary: active
      ? "O CNPJ consultado consta como ativo na BrasilAPI."
      : alphanumeric
        ? "A fonte não confirma CNPJ alfanumérico. Os dados exibidos não devem ser usados como prova."
        : "Os dados cadastrais disponíveis não confirmam um cadastro ativo.",
    limitations: alphanumeric
      ? [
          "A BrasilAPI não confirma CNPJ alfanumérico: em teste, devolveu um cadastro que não corresponde ao registro real. O dado retornado não deve ser usado como prova.",
          ...result.limitations,
        ]
      : result.limitations,
    evidence,
    company,
  };
}

export function createCnpjLookup(
  fetchSource = fetch,
  cacheTtlMs = CACHE_TTL_MS,
) {
  const cache = new Map();
  return function lookupCnpj(cnpj) {
    const cached = cache.get(cnpj);
    if (cached) return cached;

    const pending = lookup(cnpj, fetchSource).then(
      (result) => {
        setTimeout(() => cache.delete(cnpj), cacheTtlMs).unref();
        return result;
      },
      (error) => {
        cache.delete(cnpj);
        throw error;
      },
    );
    cache.set(cnpj, pending);
    return pending;
  };
}
