// Elementos comuns dos resultados do backend.

/** Texto fixo e obrigatório de todo resultado "format_valid". */
export const FORMAT_VALID_NOTICE =
  "O formato está correto, mas isso não comprova que o conteúdo é legítimo. Confirme pelo canal oficial.";

const hasDate = (value) => typeof value === "string" && !Number.isNaN(Date.parse(value));

/**
 * Garante que nenhum status conclusivo saia sem evidência e fonte datada:
 * sem evidence não vazia e sem ao menos uma fonte com name e checkedAt,
 * o resultado é rebaixado para "inconclusive".
 */
export function enforceEvidence(result) {
  if (!result || typeof result !== "object" || result.status === "inconclusive") return result;
  // Exemplos fictícios do modo laboratório são marcados como demonstração e não têm fonte.
  if (result.demonstrative === true) return result;
  if (!["verified", "format_valid", "high_risk", "irregular_source"].includes(result.status)) return result;
  const evidenceOk =
    Array.isArray(result.evidence) &&
    result.evidence.some((item) => typeof item === "string" && item.trim());
  // "verified" exige também o link da fonte; os demais status, nome e data.
  const needsUrl = result.status === "verified";
  const sourceOk =
    Array.isArray(result.sources) &&
    result.sources.some(
      (item) =>
        item && typeof item.name === "string" && item.name.trim() && hasDate(item.checkedAt) &&
        (!needsUrl || (typeof item.url === "string" && /^https:\/\//.test(item.url))),
    );
  if (evidenceOk && sourceOk) return result;
  return {
    ...result,
    status: "inconclusive",
    title: "Verificação inconclusiva",
    summary: "O resultado não trouxe evidência e fonte datada suficientes para uma conclusão.",
    limitations: [
      "A classificação exige evidência e fonte identificada com data da consulta.",
      ...(Array.isArray(result.limitations) ? result.limitations : []),
    ],
  };
}

/** Fonte com nome, link oficial e data da consulta (ISO 8601). */
export function source(name, url, checkedAt = new Date().toISOString()) {
  return url ? { name, url, checkedAt } : { name, checkedAt };
}
