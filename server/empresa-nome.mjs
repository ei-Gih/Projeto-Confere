// Compara o nome informado pelo usuário com a razão social e o nome fantasia
// devolvidos pela fonte. Divergência nunca é tratada como acusação.

const MAX_NAME_LENGTH = 150;
const SUFFIXES = /\b(ltda|limitada|s\/?a|s\.a|sa|me|epp|eireli|mei|cia|companhia|holding)\b/g;
const STOPWORDS = new Set(["de", "da", "do", "das", "dos", "e", "a", "o"]);

export function normalizeName(text) {
  return String(text ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9/ ]+/g, " ")
    .replace(SUFFIXES, " ")
    .replace(/\//g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const tokens = (text) => normalizeName(text).split(" ").filter((t) => t && !STOPWORDS.has(t));

/** Nome informado na rota: opcional, texto curto. */
export function companyNameInput(value) {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (!name) return undefined;
  return name.length <= MAX_NAME_LENGTH && normalizeName(name).length >= 2 ? name : null;
}

/** Coincide quando é igual (sem acentos e sufixos) ou quando todas as palavras (2 ou mais) aparecem. */
export function namesMatch(informed, registered) {
  if (!registered) return false;
  const a = normalizeName(informed);
  const b = normalizeName(registered);
  if (a && a === b) return true;
  const wanted = tokens(informed);
  const have = new Set(tokens(registered));
  return wanted.length >= 2 && wanted.every((t) => have.has(t));
}

/** Aplica a comparação ao resultado da consulta de CNPJ. */
export function applyNameComparison(result, informed) {
  if (!informed || !result || typeof result !== "object") return result;
  const legal = result.company?.legalName;
  const trade = result.company?.tradeName;
  if (!legal && !trade) {
    return {
      ...result,
      evidence: [...(result.evidence ?? []), `Nome informado ("${informed}") não comparado: a fonte não trouxe razão social nem nome fantasia.`],
    };
  }
  const matchedLegal = namesMatch(informed, legal);
  const matchedTrade = namesMatch(informed, trade);
  const registered = [legal && `razão social "${legal}"`, trade && `nome fantasia "${trade}"`].filter(Boolean).join(" e ");

  if (matchedLegal || matchedTrade) {
    return {
      ...result,
      evidence: [
        ...(result.evidence ?? []),
        `Nome informado ("${informed}") coincide com ${matchedLegal ? "a razão social" : "o nome fantasia"} na fonte.`,
      ],
    };
  }
  const note = `Nome informado ("${informed}") não coincide com ${registered} na fonte.`;
  // Irregular continua irregular; o resto vira inconclusivo com a divergência explicada.
  if (result.status === "irregular_source")
    return { ...result, evidence: [...(result.evidence ?? []), note] };
  return {
    ...result,
    status: "inconclusive",
    title: "Nome informado não corresponde ao cadastro",
    summary: `O CNPJ consta na fonte, mas o nome informado não coincide com ${registered}. Um CNPJ verdadeiro pode ser apresentado por quem não é a empresa; confirme quem está negociando com você.`,
    evidence: [...(result.evidence ?? []), note],
    limitations: [
      "A comparação usa só o texto do nome, sem acentos e sem sufixos como LTDA ou S/A; nomes muito diferentes da razão social podem não coincidir.",
      ...(result.limitations ?? []),
    ],
    recommendations: [
      "Peça o nome completo e confira no site ou canal oficial da empresa se ela realmente negocia com você.",
    ],
  };
}
