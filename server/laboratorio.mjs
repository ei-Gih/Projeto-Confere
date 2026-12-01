// Modo laboratório: exemplo FICTÍCIO de alto risco para apresentações.
// Ligado só com CONFERE_LAB=1 e nunca com NODE_ENV=production. Desligado,
// o identificador abaixo é tratado como qualquer texto.

import { readFileSync } from "node:fs";

export const LAB_IDENTIFIER = "laboratorio-fictio@exemplo.invalid";
const SCENARIOS_FILE = new URL("../laboratorio/cenarios.json", import.meta.url);
const STATUSES = ["verified", "format_valid", "inconclusive", "high_risk", "irregular_source"];

/**
 * Lê e valida o catálogo de cenários simulados. Lança se algum cenário não
 * estiver marcado como demonstração, tiver fonte ou perder o aviso fictício.
 */
export function loadScenarios(file = SCENARIOS_FILE) {
  const catalog = JSON.parse(readFileSync(file, "utf8"));
  const types = new Set(catalog.modalidades.map((item) => item.type));
  const situations = new Set(catalog.situacoes.map((item) => item.id));
  const ids = new Set();
  for (const item of catalog.cenarios) {
    const fictional = /fictíci/i.test(item.title) || item.evidence?.some((text) => /fictíci/i.test(text));
    if (
      item.demonstrative !== true ||
      !Array.isArray(item.sources) || item.sources.length !== 0 ||
      !fictional ||
      !types.has(item.type) || !situations.has(item.situacao) ||
      !STATUSES.includes(item.status) ||
      item.id !== `${item.type}.${item.situacao}` || ids.has(item.id)
    )
      throw new Error(`Cenário de laboratório inválido: ${item.id}`);
    ids.add(item.id);
  }
  if (ids.size !== types.size * situations.size) throw new Error("Catálogo de cenários incompleto");
  return catalog;
}

/** Lista para o painel: modalidades, situações e um resumo de cada cenário. */
export function scenarioList(catalog) {
  return {
    aviso: "Cenários simulados e fictícios do laboratório. Não são análises reais.",
    modalidades: catalog.modalidades,
    situacoes: catalog.situacoes,
    cenarios: catalog.cenarios.map(({ id, type, situacao, status, title, entradaExemplo }) => ({ id, type, situacao, status, title, entradaExemplo })),
  };
}

/** Resultado simulado completo (sem id nem orientação, que a rota acrescenta). */
export function scenarioResult(catalog, type, situacao) {
  const item = catalog.cenarios.find((entry) => entry.type === type && entry.situacao === situacao);
  if (!item) return undefined;
  const { id, situacao: _situacao, entradaExemplo, ...result } = item;
  return { ...structuredClone(result), cenario: id, entradaExemplo, analyzedAt: new Date().toISOString() };
}
const LAB_ROUTES = { "/api/verify/pix": "pix", "/api/verify/mensagem": "mensagem", "/api/verify/link": "link" };

export function labModeFromEnv(env = process.env) {
  return env.CONFERE_LAB === "1" && env.NODE_ENV !== "production";
}

/** Devolve o resultado fictício quando o modo está ligado e o valor traz o identificador. */
export function labResult(enabled, routePath, value) {
  const type = LAB_ROUTES[routePath];
  if (!enabled || !type || typeof value !== "string" || !value.includes(LAB_IDENTIFIER)) return undefined;
  return {
    type,
    status: "high_risk",
    analyzedAt: new Date().toISOString(),
    demonstrative: true,
    title: "Exemplo fictício de alto risco",
    summary:
      "Resultado de laboratório para demonstração. O identificador usado é fictício e nenhuma análise real foi feita.",
    evidence: [`Identificador fictício de laboratório reconhecido: ${LAB_IDENTIFIER}.`],
    sources: [],
    limitations: [
      "Exemplo fictício do modo laboratório: não se refere a pessoa, empresa ou conteúdo real.",
    ],
    recommendations: [
      "Em uma situação real com sinais de golpe, não pague nem responda. Confirme pelo canal oficial.",
    ],
  };
}
