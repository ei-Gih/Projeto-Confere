// Verificação local de formato de telefone (E.164 e DDD brasileiro).
// Não consulta operadoras: formato correto gera "format_valid", nunca "verified".

import { FORMAT_VALID_NOTICE, source } from "./resultado.mjs";

// DDDs (Códigos Nacionais) vigentes, extraídos do arquivo oficial da Anatel
// https://www.anatel.gov.br/dadosabertos/paineis_de_dados/areastarifarias/pgcn.zip
// (Plano Geral de Códigos Nacionais; arquivo de 23/11/2026, obtido em
// 30/11/2026; SHA-256 do ZIP 25892b568d9e8ec642f966729acb95bd6b55d9fef11c7e82a9ba3451da1681c8).
// 5.571 municípios vigentes, 67 códigos. Atualize junto com a fonte.
export const DDD_LIST_DATE = "2026-11-23";
export const DDD_UF = Object.freeze({
  11: "SP", 12: "SP", 13: "SP", 14: "SP", 15: "SP", 16: "SP", 17: "SP", 18: "SP", 19: "SP",
  21: "RJ", 22: "RJ", 24: "RJ", 27: "ES", 28: "ES",
  31: "MG", 32: "MG", 33: "MG", 34: "MG", 35: "MG", 37: "MG", 38: "MG",
  41: "PR", 42: "PR/SC", 43: "PR", 44: "PR", 45: "PR", 46: "PR", 47: "PR/SC", 48: "SC", 49: "PR/SC",
  51: "RS", 53: "RS", 54: "RS", 55: "RS",
  61: "DF/GO", 62: "GO", 63: "TO", 64: "GO", 65: "MT", 66: "MT", 67: "MS", 68: "AC", 69: "RO",
  71: "BA", 73: "BA", 74: "BA", 75: "BA", 77: "BA", 79: "SE",
  81: "PE", 82: "AL", 83: "PB", 84: "RN", 85: "CE", 86: "PI", 87: "PE", 88: "CE", 89: "PI",
  91: "PA", 92: "AM", 93: "PA", 94: "PA", 95: "RR", 96: "AP", 97: "AM", 98: "MA", 99: "MA",
});
const COUNTRIES = ["+55", "+351", "+1", "+54"];
const NON_GEOGRAPHIC = { "0800": "chamada gratuita", "0300": "tarifa compartilhada", "0303": "tarifa compartilhada", "0500": "doações", "0900": "serviço com tarifa especial" };
export const DDD_REFERENCE = [
  `Códigos Nacionais (DDD) vigentes — Anatel, arquivo de ${DDD_LIST_DATE} (conferência local)`,
  "https://dados.gov.br/dados/conjuntos-dados/codigos-nacionais-cn",
];
const E164_REFERENCE = [
  "Recomendação ITU-T E.164 (até 15 dígitos) — conferência local",
  "https://www.itu.int/rec/T-REC-E.164",
];

function result(title, summary, evidence, country, valid = false) {
  return {
    type: "telefone",
    status: valid ? "format_valid" : "inconclusive",
    analyzedAt: new Date().toISOString(),
    demonstrative: false,
    title,
    summary: valid ? `${FORMAT_VALID_NOTICE} ${summary}` : summary,
    evidence,
    sources: [source(...(country === "+55" ? DDD_REFERENCE : E164_REFERENCE))],
    limitations: [
      "A conferência é só de formato. O Confere não confirma quem usa o número, a operadora, se ele está ativo nem se é de uma empresa.",
      ...(country === "+55"
        ? []
        : ["Para números de fora do Brasil, só o tamanho do número internacional (E.164) é conferido."]),
    ],
    recommendations: [
      "Não confie em ligações ou mensagens só pelo número: ele pode ser falsificado. Retorne pelo canal oficial da empresa.",
    ],
  };
}

/** Normaliza a entrada da rota: { country, digits } ou undefined. */
export function phoneInput(value, country) {
  if (typeof value !== "string" || !COUNTRIES.includes(country)) return;
  const text = value.trim();
  if (!text || text.length > 40 || !/^[\d\s().+-]+$/.test(text)) return;
  const digits = text.replace(/\D/g, "");
  if (!digits) return;
  return { country, digits };
}

/** Classifica um número brasileiro (sem +55). */
export function analyzeBrazilian(national) {
  const problems = [];
  const evidence = [];
  const prefix = NON_GEOGRAPHIC[national.slice(0, 4)];
  if (prefix) {
    if (national.length === 11) evidence.push(`Número não geográfico ${national.slice(0, 4)} (${prefix}).`);
    else problems.push("Número não geográfico com tamanho diferente de 11 dígitos.");
    return { problems, evidence, e164: undefined };
  }
  if (national.length !== 10 && national.length !== 11) {
    problems.push("O número brasileiro deve ter DDD e 8 ou 9 dígitos.");
    return { problems, evidence, e164: undefined };
  }
  const ddd = national.slice(0, 2);
  const subscriber = national.slice(2);
  if (DDD_UF[ddd]) evidence.push(`DDD ${ddd} vigente (${DDD_UF[ddd]}) na lista da Anatel de ${DDD_LIST_DATE}.`);
  else problems.push(`DDD ${ddd} não consta como vigente na lista da Anatel de ${DDD_LIST_DATE}.`);
  if (subscriber.length === 9) {
    if (subscriber[0] === "9") evidence.push("Formato de celular (9 dígitos, começando por 9).");
    else problems.push("Número de 9 dígitos que não começa por 9 não segue o formato de celular.");
  } else if (/^[2-5]/.test(subscriber)) {
    evidence.push("Formato de telefone fixo (8 dígitos, começando de 2 a 5).");
  } else {
    problems.push("Número de 8 dígitos começando de 6 a 9: celular sem o nono dígito ou formato inválido.");
  }
  return { problems, evidence, e164: `+55${national}` };
}

export function verifyPhone({ country, digits }) {
  if (country !== "+55") {
    const code = country.slice(1);
    const full = code + digits;
    const ok = full.length >= 8 && full.length <= 15;
    return result(
      ok ? "Tamanho de número internacional compatível" : "Número internacional com tamanho inválido",
      ok
        ? "O tamanho é compatível com o padrão internacional; o número e quem o usa não foram confirmados."
        : "O número não tem o tamanho do padrão internacional (até 15 dígitos com o código do país).",
      [ok ? `Formato E.164 montado: +${full}.` : `O número tem ${full.length} dígitos com o código do país.`],
      country,
      ok,
    );
  }
  const national = digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : digits;
  const { problems, evidence, e164 } = analyzeBrazilian(national);
  const valid = problems.length === 0;
  return result(
    valid ? "Formato de telefone brasileiro válido" : "Telefone com problemas de formato",
    valid
      ? "O DDD e o formato do número conferem; quem usa o número e se ele está ativo não foram confirmados."
      : "O número não segue o formato brasileiro. Confira com quem o informou.",
    [...(valid && e164 ? [`Formato E.164: ${e164}.`] : []), ...problems, ...evidence],
    country,
    valid,
  );
}
