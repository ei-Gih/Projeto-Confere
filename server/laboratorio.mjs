// Modo laboratório: exemplo FICTÍCIO de alto risco para apresentações.
// Ligado só com CONFERE_LAB=1 e nunca com NODE_ENV=production. Desligado,
// o identificador abaixo é tratado como qualquer texto.

import { readFileSync } from "node:fs";
import { applyNameComparison } from "./empresa-nome.mjs";

// ---------- Bases fictícias (Pix, telefone e empresas), só no modo laboratório ----------

const DATA_DIR = new URL("../laboratorio/dados/", import.meta.url);
let cachedBases;
/** Carrega as três bases fictícias uma vez. Só é chamado com o modo ligado. */
export function labBases(dir = DATA_DIR) {
  if (cachedBases && dir === DATA_DIR) return cachedBases;
  const read = (name) => JSON.parse(readFileSync(new URL(name, dir), "utf8"));
  const bases = {
    pix: read("pix_cadastro_ficticio.json"),
    telefone: read("telefone_ficticio.json"),
    empresas: read("empresas_ficticias.json"),
  };
  for (const item of [...bases.pix.empresas, ...bases.empresas.empresas])
    if (!/^XX\.XXX\.XXX\/\d{4}-\d{2}$/.test(item.cnpj)) throw new Error(`CNPJ fictício fora do padrão XX: ${item.cnpj}`);
  for (const item of bases.pix.empresas)
    if (!item.chave.endsWith(".invalid")) throw new Error(`Chave fictícia fora de .invalid: ${item.chave}`);
  for (const item of bases.telefone.numeros)
    if (!item.numero.startsWith("00")) throw new Error(`Telefone fictício fora do DDD 00: ${item.numero}`);
  if (dir === DATA_DIR) cachedBases = bases;
  return bases;
}

const FICTIONAL_NOTICE = "Exemplo fictício do laboratório: base simulada, sem pessoas, empresas ou dados reais.";
const fictionalSource = (file) => ({
  name: `Base FICTÍCIA do laboratório (${file}) — não é fonte real`,
  checkedAt: new Date().toISOString(),
});
const simulated = (type, status, title, summary, evidence, file, extra = {}) => ({
  type,
  status,
  analyzedAt: new Date().toISOString(),
  demonstrative: true,
  title: `Exemplo fictício — ${title}`,
  summary,
  evidence: ["Exemplo fictício: resultado da base simulada do laboratório.", ...evidence],
  sources: [fictionalSource(file)],
  limitations: [FICTIONAL_NOTICE, ...(extra.limitations ?? [])],
  recommendations: extra.recommendations ?? ["Em uma situação real, confirme pelo canal oficial antes de pagar ou responder."],
  ...(extra.company ? { company: extra.company } : {}),
});
const sameName = (a, b) =>
  String(a ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim() ===
  String(b ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function fictionalBaseResult(routePath, value, extras, bases) {
  const text = value.trim();
  if (routePath === "/api/verify/pix" && /^[^\s@]+@[^\s@]+\.invalid$/i.test(text)) {
    const file = "pix_cadastro_ficticio.json";
    const entry = bases.pix.empresas.find((item) => item.chave.toLowerCase() === text.toLowerCase());
    if (!entry)
      return simulated("pix", "inconclusive", "chave fora do cadastro", "A chave não consta no cadastro de exemplo do laboratório.", ["Chave consultada não consta no cadastro de exemplo."], file,
        { limitations: ["Não consta no cadastro de exemplo."] });
    const expected = typeof extras.empresa === "string" ? extras.empresa.trim() : "";
    const registered = `Chave cadastrada para ${entry.nome} (CNPJ fictício ${entry.cnpj}) em ${entry.cadastradoEm}.`;
    if (expected && !sameName(expected, entry.nome))
      return simulated("pix", "inconclusive", "chave de outra empresa", `A chave está no cadastro de exemplo, mas pertence a ${entry.nome}, não a "${expected}".`,
        [registered, `Empresa informada: "${expected}" — não coincide com a do cadastro.`], file);
    return simulated("pix", "verified", "chave cadastrada da empresa", `Simulação: a chave consta no cadastro de exemplo para ${entry.nome}.`,
      [registered, ...(expected ? [`Empresa informada coincide com o cadastro.`] : [])], file);
  }
  if (routePath === "/api/verify/telefone") {
    let digits = text.replace(/\D/g, "");
    if (digits.startsWith("55") && digits.length >= 12) digits = digits.slice(2);
    if (!digits.startsWith("00")) return undefined; // DDD 00 identifica a faixa fictícia
    const file = "telefone_ficticio.json";
    const entry = bases.telefone.numeros.find((item) => item.numero === digits);
    if (!entry)
      return simulated("telefone", "inconclusive", "número fora da base", "O número não consta na base fictícia do laboratório.", ["Número consultado não consta na base fictícia."], file);
    return entry.situacao === "suspeito"
      ? simulated("telefone", "high_risk", "número suspeito", "Simulação de alto risco: o número consta como suspeito na base fictícia.", [entry.motivo], file,
          { recommendations: ["Em uma situação real, não atenda pedidos de dinheiro ou dados. Retorne pelo canal oficial."] })
      : simulated("telefone", "format_valid", "número válido na base", "O formato está correto, mas isso não comprova que o conteúdo é legítimo. Confirme pelo canal oficial. Simulação: o número consta como válido na base fictícia.", [entry.motivo], file);
  }
  if (routePath === "/api/verify/empresa" && /^XX\.?XXX\.?XXX\/?\d{4}-?\d{2}$/i.test(text)) {
    const file = "empresas_ficticias.json";
    const digits = text.toUpperCase().replace(/[^0-9X]/g, "");
    const entry = bases.empresas.empresas.find((item) => item.cnpj.replace(/[^0-9X]/g, "") === digits);
    if (!entry)
      return simulated("empresa", "inconclusive", "CNPJ fora da base", "O CNPJ fictício não consta na base do laboratório.", ["CNPJ fictício não localizado na base."], file);
    const company = { cnpj: entry.cnpj, legalName: entry.razaoSocial, tradeName: entry.nomeFantasia, registrationStatus: entry.situacao };
    const evidence = [`Razão social fictícia: ${entry.razaoSocial}.`, `Situação na base fictícia: ${entry.situacao}.`];
    const forms = { NULA: "nulo", SUSPENSA: "suspenso", INAPTA: "inapto", BAIXADA: "baixado" };
    const base = forms[entry.situacao]
      ? simulated("empresa", "irregular_source", "situação irregular na fonte", `Simulação: a base fictícia informa que este CNPJ está ${forms[entry.situacao]}.`, evidence, file,
          { company, limitations: ["A situação cadastral não comprova intenção de fraude."] })
      : simulated("empresa", "verified", "cadastro ativo na base", "Simulação: a base fictícia informa cadastro ativo. Cadastro ativo não comprova a legitimidade de uma oferta.", evidence, file, { company });
    const informed = (typeof extras.nome === "string" && extras.nome.trim()) || entry.nomeInformadoExemplo;
    const compared = applyNameComparison(base, informed);
    // A comparação reaproveita a regra real; o título continua marcado como fictício.
    return compared.title.startsWith("Exemplo fictício") ? compared : { ...compared, title: `Exemplo fictício — ${compared.title}` };
  }
  return undefined;
}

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
export function labResult(enabled, routePath, value, extras = {}, bases) {
  if (!enabled || typeof value !== "string") return undefined;
  const type = LAB_ROUTES[routePath];
  if (!type || !value.includes(LAB_IDENTIFIER))
    return fictionalBaseResult(routePath, value, extras, bases ?? labBases());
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
