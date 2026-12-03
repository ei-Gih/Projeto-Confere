// Conferência de links contra uma lista local de domínios oficiais (exemplo).
// Tudo local: nenhum serviço externo é consultado aqui e o link não é gravado.
// Ordem: sinais de risco → high_risk; domínio da lista (sem sinal) → verified;
// demais → adaptador de registro (RDAP para .br, formato para os outros).

import { readFileSync } from "node:fs";
import { domainToUnicode } from "node:url";
import { registrableBrDomain } from "./rdap.mjs";
import { FORMAT_VALID_NOTICE, source } from "./resultado.mjs";

const MAX_URL_LENGTH = 2048;
const MAX_HYPHENS = 3;
const URL_REFERENCE = ["Padrão de URL (WHATWG) — conferência local", "https://url.spec.whatwg.org/"];

export function loadOfficialDomains(file = new URL("./dominios-oficiais.json", import.meta.url)) {
  const list = JSON.parse(readFileSync(file, "utf8"));
  const entries = list.empresas.flatMap((empresa) =>
    empresa.dominios.map((domain) => ({ domain: domain.toLowerCase(), company: empresa.nome })),
  );
  return { ...list, entries };
}

// Caracteres que se confundem visualmente (inclui letras cirílicas e gregas comuns).
const CONFUSABLES = {
  "0": "o", "1": "l", "i": "l", "3": "e", "5": "s", "7": "t", "8": "b",
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "l", "ӏ": "l",
  "ј": "j", "ԁ": "d", "ѕ": "s", "ο": "o", "α": "a", "ν": "v", "ρ": "p", "κ": "k",
};
/** Forma "esqueleto" para comparar aparência: sem acentos, hífens nem confusões comuns. */
export function skeleton(text) {
  return [...text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()]
    .map((ch) => CONFUSABLES[ch] ?? ch)
    .join("")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/-/g, "");
}

export function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return row[b.length];
}

/** Domínio registrável aproximado: regra do .br; fora dele, os dois últimos rótulos. */
export function registrable(host) {
  if (/(^|\.)br$/.test(host)) return registrableBrDomain(host) ?? host;
  return host.split(".").slice(-2).join(".");
}
const core = (domain) => domain.replace(/\.(com|net|org|gov|edu)?\.?br$|\.[a-z]+$/, "").split(".").pop() ?? domain;

/** Lê o valor da rota: nunca lança. Devolve undefined só para entrada inválida. */
export function linkInput(value) {
  if (typeof value !== "string") return;
  const input = value.trim();
  if (!input || input.length > MAX_URL_LENGTH) return;
  let url;
  try {
    url = new URL(input);
  } catch {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host) return;
  const ip = host.startsWith("[") || /^\d+(\.\d+){3}$/.test(host);
  if (!ip && (!host.includes(".") || !/^[a-z0-9.-]+$/.test(host) || host.split(".").some((label) => !label)))
    return;
  const authority = input.replace(/^https?:\/\//i, "").split(/[/?#]/)[0];
  return {
    host,
    credentials: Boolean(url.username || url.password),
    ip,
    nonAscii: /[^\x00-\x7f]/.test(authority),
  };
}

/** Compara o host com a lista. Devolve { match, lookalikes, signals }. */
export function compareHost(input, list) {
  // signals: críticos (geram high_risk). cautions: pedem cuidado, mas isolados
  // também aparecem em sites legítimos (geram inconclusive, nunca high_risk).
  const signals = [];
  const cautions = [];
  if (input.credentials) signals.push("O endereço traz usuário ou senha antes do domínio, recurso usado para disfarçar o site real.");
  if (input.ip) cautions.push("O endereço usa um número IP no lugar de um nome de domínio.");
  if (input.ip) return { match: undefined, lookalikes: [], signals, cautions };

  const { host } = input;
  const unicode = domainToUnicode(host) || host;
  if (input.nonAscii || host.split(".").some((label) => label.startsWith("xn--")))
    cautions.push(`O domínio usa caracteres não ASCII ou punycode (${unicode}); sites legítimos também usam acentos, mas imitações recorrem a isso.`);
  const hyphens = (host.match(/-/g) ?? []).length;
  if (hyphens >= MAX_HYPHENS) cautions.push(`O domínio tem ${hyphens} hífens; isso sozinho não indica imitação.`);

  const match = list.entries.find((entry) => host === entry.domain || host.endsWith(`.${entry.domain}`));
  const lookalikes = [];
  if (!match) {
    const hostReg = registrable(host);
    const hostCore = skeleton(domainToUnicode(core(hostReg)) || core(hostReg));
    const labels = unicode.split(".").map(skeleton);
    for (const entry of list.entries) {
      const officialCore = skeleton(core(entry.domain));
      if (unicode.startsWith(`${entry.domain}.`) || unicode.includes(`.${entry.domain}.`)) {
        lookalikes.push({ entry, reason: "contém o domínio oficial no início de outro endereço" });
        continue;
      }
      if (officialCore.length < 4) {
        // Núcleos curtos (ex.: bb): só imitação por caracteres semelhantes.
        if (hostCore === officialCore && core(hostReg) !== core(entry.domain))
          lookalikes.push({ entry, reason: "usa caracteres semelhantes aos do domínio oficial" });
        continue;
      }
      const distance = editDistance(hostCore, officialCore);
      if (hostCore === officialCore)
        lookalikes.push({ entry, reason: "tem o mesmo nome do domínio oficial com outra terminação, hífen ou caracteres semelhantes" });
      // Tolerância proporcional ao tamanho, para evitar falso alarme em nomes curtos.
      else if (distance <= (officialCore.length >= 8 ? 2 : 1))
        lookalikes.push({ entry, reason: `difere do domínio oficial em ${distance} caractere${distance > 1 ? "s" : ""}` });
      else if (labels.some((label) => label.includes(officialCore)))
        lookalikes.push({ entry, reason: "contém o nome da marca dentro de outro domínio" });
    }
  }
  return { match, lookalikes, signals, cautions };
}

/** Verificador da rota de link; lookupDomain é o adaptador RDAP já existente. */
export function createLinkVerifier(lookupDomain, list = loadOfficialDomains()) {
  const listSource = () =>
    source(`Lista local de domínios oficiais do Confere (exemplo, versão ${list.versao}, atualizada em ${list.atualizadoEm})`);
  const listLimitation = `A lista local é um exemplo mantido manualmente e não é a lista oficial das empresas. ${list.aviso}`;

  return async function verifyLink(input) {
    const { match, lookalikes, signals, cautions } = compareHost(input, list);
    const base = { type: "link", analyzedAt: new Date().toISOString(), demonstrative: false };

    if (signals.length || lookalikes.length) {
      return {
        ...base,
        status: "high_risk",
        title: "Endereço com sinais de imitação ou risco",
        summary: `O Confere comparou o endereço ${input.host} com a lista de exemplo de domínios oficiais e encontrou imitação de marca ou credenciais no endereço. Os sinais não provam que o site é golpe, mas pedem que você não use o link.`,
        evidence: [
          `Endereço analisado: ${input.host}.`,
          ...lookalikes.map(({ entry, reason }) => `Parecido com ${entry.domain} (${entry.company}): ${reason}.`),
          ...signals,
          ...cautions,
        ],
        sources: [listSource(), source(...URL_REFERENCE)],
        limitations: [
          "A comparação é feita só com o texto do endereço; o site não foi aberto nem analisado.",
          listLimitation,
        ],
        recommendations: [
          "Não abra o link. Digite o endereço oficial no navegador ou use o aplicativo oficial da empresa.",
        ],
      };
    }

    if (match) {
      // A lista é um exemplo sem URL oficial: nunca gera "verified" (verde).
      return {
        ...base,
        status: "format_valid",
        title: "Domínio consta na lista de exemplo",
        summary: `${FORMAT_VALID_NOTICE} O endereço pertence a ${match.domain}, que está na lista de exemplo do Confere como domínio de ${match.company}. A lista não é a lista oficial da empresa, e isso não confirma a página nem a oferta.`,
        evidence: [
          `Endereço analisado: ${input.host}.`,
          `Comparação com a lista de exemplo: ${input.host === match.domain ? "domínio igual a" : "subdomínio de"} ${match.domain} (${match.company}).`,
          ...cautions,
        ],
        sources: [listSource()],
        limitations: [
          listLimitation,
          "O Confere não conferiu o conteúdo da página, a oferta nem o vendedor.",
        ],
        recommendations: [
          "Mesmo em domínio conhecido, confira a oferta e os dados de pagamento no aplicativo ou na sua conta.",
        ],
      };
    }

    if (cautions.length) {
      // Hífens, IDN/acentos ou IP isolados: cautela, nunca high_risk.
      return {
        ...base,
        status: "inconclusive",
        title: "Endereço com características que pedem cautela",
        summary: `O endereço ${input.host} não imita nenhum domínio da lista de exemplo, mas tem características que também aparecem em sites falsos. Isso sozinho não indica golpe.`,
        evidence: [
          `Endereço analisado: ${input.host}.`,
          `Comparação com a lista de exemplo: nenhum domínio parecido encontrado.`,
          ...cautions,
        ],
        sources: [listSource(), source(...URL_REFERENCE)],
        limitations: [
          "A comparação é feita só com o texto do endereço; o site não foi aberto nem analisado.",
          listLimitation,
        ],
        recommendations: [
          "Na dúvida, não abra o link: digite o endereço oficial que você já conhece.",
        ],
      };
    }
    // Fora da lista e sem sinal: segue o fluxo de registro (nunca verified).
    const result = await lookupDomain(input.host);
    const status = result?.status === "verified" ? "inconclusive" : result?.status;
    return {
      ...result,
      status,
      evidence: [
        `Domínio ${input.host} fora da lista local de domínios oficiais e sem sinais de imitação.`,
        ...(Array.isArray(result?.evidence) ? result.evidence : []),
      ],
      sources: [...(Array.isArray(result?.sources) ? result.sources : []), listSource()],
      limitations: [...(Array.isArray(result?.limitations) ? result.limitations : []), listLimitation],
    };
  };
}
