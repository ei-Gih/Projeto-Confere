// Adaptador do RDAP do Registro.br: dados públicos de registro de domínios .br.
// O RDAP não informa reputação nem fraude: o melhor resultado é "format_valid"
// (domínio registrado, sem sinal de risco), nunca "verified".

import { FORMAT_VALID_NOTICE, source } from "./resultado.mjs";

const RDAP_REFERENCE = ["Registro.br — RDAP", "https://rdap.registro.br/"];
const URL_REFERENCE = ["Padrão de URL (WHATWG) — conferência local", "https://url.spec.whatwg.org/"];
const RECENT_DOMAIN_DAYS = 30;
const RISKY_EPP = /hold|suspend|inactive|pending ?delete|redemption|expired/i;
// Identificação fixa e honesta do cliente; não contém dados pessoais.
export const USER_AGENT =
  "Confere/0.2.0 (verificação de domínio; sem dados pessoais)";
const MAX_RESPONSE_BYTES = 256 * 1024;
const MAX_URL_LENGTH = 2048;
const CACHE_TTL_MS = 60_000;
const MIN_INTERVAL_MS = 1000;
const MAX_WAIT_MS = 4000;

// Categorias de segundo nível do .br (domínio registrável com três rótulos).
// Lista parcial: categorias ausentes caem no domínio de dois rótulos, e o
// RDAP responde "não localizado".
const BR_CATEGORIES = new Set(
  (
    "adm adv agr am app arq art ato b bib bio blog bmd cim cng cnt com coop " +
    "cri def des det dev ecn eco edu emp enf eng esp etc eti far flog fm fnd " +
    "fot fst g12 geo ggf gov gru imb ind inf jor jus leg lel log mat med mil " +
    "mp mus net nom not ntr odo ong org ppg pro psc psi qsl rec rep seg slg " +
    "srv taxi tec teo tmp trd tur tv vet vlog wiki zlg " +
    "ac al ap ba ce df es go ma mg ms mt pa pb pe pi pr rj rn ro rr rs sc se sp to " +
    "belem bhz boavista campinas curitiba floripa fortal manaus natal poa " +
    "recife rio salvador sjc vix"
  ).split(/\s+/),
);

export class RdapBusyError extends Error {
  constructor(retryAfterMs) {
    super("Fila de consultas cheia");
    this.retryAfterMs = retryAfterMs;
  }
}

/** Extrai o host de uma URL http/https; rejeita credenciais, IP e host sem ponto. */
export function linkHost(value) {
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
  if (url.username || url.password) return;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host.startsWith("[") || host.includes(":")) return; // IPv6
  if (/^\d+(\.\d+){3}$/.test(host)) return; // IPv4 (o URL normaliza outras formas)
  if (!host.includes(".")) return;
  if (!/^[a-z0-9.-]+$/.test(host) || host.split(".").some((label) => !label))
    return;
  return host;
}

/** Reduz um host ao domínio registrável .br, ou undefined fora de .br. */
export function registrableBrDomain(host) {
  const labels = String(host).toLowerCase().split(".");
  if (labels.length < 2 || labels.at(-1) !== "br") return;
  if (labels.length === 2) return BR_CATEGORIES.has(labels[0]) ? undefined : host;
  const take = BR_CATEGORIES.has(labels.at(-2)) ? 3 : 2;
  return labels.slice(-take).join(".");
}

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

function eventDate(data, action) {
  const event = Array.isArray(data.events)
    ? data.events.find((item) => item?.eventAction === action)
    : undefined;
  const date = typeof event?.eventDate === "string" ? event.eventDate : "";
  return Number.isNaN(Date.parse(date)) ? undefined : date.slice(0, 10);
}

function registrarName(data) {
  const entity = Array.isArray(data.entities)
    ? data.entities.find(
        (item) => Array.isArray(item?.roles) && item.roles.includes("registrar"),
      )
    : undefined;
  const card = Array.isArray(entity?.vcardArray?.[1]) ? entity.vcardArray[1] : [];
  const fn = card.find((field) => Array.isArray(field) && field[0] === "fn");
  return typeof fn?.[3] === "string" ? fn[3].trim() || undefined : undefined;
}

function baseResult() {
  return {
    type: "link",
    status: "inconclusive",
    analyzedAt: new Date().toISOString(),
    demonstrative: false,
    limitations: [
      "O RDAP mostra dados públicos de registro do domínio. Ele não avalia reputação, conteúdo do site nem fraude.",
    ],
    recommendations: [
      "Não abra o link se tiver dúvida. Acesse o serviço digitando o endereço oficial conhecido.",
    ],
  };
}

async function lookup(domain, fetchSource) {
  const response = await fetchSource(`https://rdap.registro.br/domain/${domain}`, {
    headers: { Accept: "application/rdap+json", "User-Agent": USER_AGENT },
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  // Data local de São Paulo (AAAA-MM-DD), coerente com a documentação.
  const consultedAt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());

  if (response.status === 404) {
    void response.body?.cancel().catch(() => {});
    return {
      ...baseResult(),
      sources: [source(...RDAP_REFERENCE)],
      title: "Domínio não localizado na fonte",
      summary: `O domínio ${domain} não foi localizado no RDAP do Registro.br.`,
      evidence: [`Domínio ${domain} não localizado no RDAP (consulta em ${consultedAt}).`],
    };
  }
  if (response.status !== 200) {
    void response.body?.cancel().catch(() => {});
    throw new Error("Fonte indisponível");
  }

  const data = await readJson(response);
  if (
    data?.objectClassName !== "domain" ||
    typeof data.ldhName !== "string" ||
    data.ldhName.toLowerCase().replace(/\.$/, "") !== domain
  ) {
    throw new Error("Resposta de domínio inválida");
  }

  // Somente dados públicos do domínio; entidades de titular e contatos são ignoradas.
  const evidence = [`Domínio consultado: ${domain} (consulta em ${consultedAt}).`];
  const created = eventDate(data, "registration");
  const expires = eventDate(data, "expiration");
  const registrar = registrarName(data);
  const statuses = Array.isArray(data.status)
    ? data.status.filter((item) => typeof item === "string" && item.trim())
    : [];
  if (created) evidence.push(`Registrado em ${created}, segundo o RDAP.`);
  if (expires) evidence.push(`Expira em ${expires}, segundo o RDAP.`);
  if (registrar) evidence.push(`Registrador informado: ${registrar}.`);
  if (statuses.length)
    evidence.push(`Status do registro (EPP): ${statuses.join(", ")}.`);

  // Sinais de risco no registro impedem "format_valid".
  const risks = [];
  const ageDays = created ? (Date.now() - Date.parse(created)) / 86_400_000 : undefined;
  if (ageDays !== undefined && ageDays < RECENT_DOMAIN_DAYS)
    risks.push(`Domínio registrado há menos de ${RECENT_DOMAIN_DAYS} dias.`);
  if (expires && Date.parse(expires) < Date.now()) risks.push("A data de expiração do registro já passou.");
  const flagged = statuses.filter((item) => RISKY_EPP.test(item));
  if (flagged.length) risks.push(`Status de registro que indica restrição: ${flagged.join(", ")}.`);
  if (!created) risks.push("O RDAP não informou a data de registro.");

  if (risks.length)
    return {
      ...baseResult(),
      sources: [source(...RDAP_REFERENCE)],
      title: "Registro do domínio com sinais de atenção",
      summary: `O domínio ${domain} está no Registro.br, mas o registro tem sinais que pedem cautela.`,
      evidence: [...risks, ...evidence],
    };
  return {
    ...baseResult(),
    status: "format_valid",
    sources: [source(...RDAP_REFERENCE)],
    title: "Domínio registrado",
    summary: `${FORMAT_VALID_NOTICE} O domínio ${domain} está registrado, mas isso não prova que o conteúdo é legítimo.`,
    evidence: [
      "Endereço http/https com domínio, sem usuário, senha ou IP.",
      ...evidence,
    ],
  };
}

/**
 * Cria a consulta pontual por host. Hosts fora de .br não chamam a fonte.
 * Cache em memória por domínio e espaçamento mínimo entre chamadas à fonte.
 */
export function createRdapLookup(
  fetchSource = fetch,
  {
    cacheTtlMs = CACHE_TTL_MS,
    minIntervalMs = MIN_INTERVAL_MS,
    maxWaitMs = MAX_WAIT_MS,
    now = Date.now,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  } = {},
) {
  const cache = new Map();
  let nextSlot = 0;

  async function spaced(domain) {
    const current = now();
    const wait = Math.max(0, nextSlot - current);
    if (wait > maxWaitMs) throw new RdapBusyError(wait);
    nextSlot = Math.max(current, nextSlot) + minIntervalMs;
    if (wait) await sleep(wait);
    return lookup(domain, fetchSource);
  }

  return async function lookupDomain(host) {
    const domain = registrableBrDomain(host);
    if (!domain) {
      const outside = !/(^|\.)br$/.test(host);
      // Nome internacionalizado (punycode) é comum em imitações de marcas.
      const punycode = host.split(".").some((label) => label.startsWith("xn--"));
      const valid = outside && !punycode;
      return {
        ...baseResult(),
        status: valid ? "format_valid" : "inconclusive",
        sources: [source(...URL_REFERENCE)],
        title: valid ? "Formato de endereço válido" : "Endereço sem conferência de registro",
        summary: valid
          ? `${FORMAT_VALID_NOTICE} A fonte de registro consultada pelo Confere (RDAP do Registro.br) não cobre este domínio; somente domínios .br são consultados.`
          : "O endereço não pôde ser conferido: a fonte consultada pelo Confere não cobre este domínio ou ele tem sinal de atenção.",
        evidence: [
          "Endereço http/https com domínio, sem usuário, senha ou IP.",
          ...(punycode ? ["O domínio usa caracteres internacionais (punycode), comuns em imitações de endereços."] : []),
          ...(outside ? [`Domínio ${host} fora de .br: registro não consultado.`] : [`O host ${host} não é um domínio .br registrável.`]),
        ],
      };
    }
    const cached = cache.get(domain);
    if (cached) return cached;
    const pending = spaced(domain).then(
      (result) => {
        setTimeout(() => cache.delete(domain), cacheTtlMs).unref?.();
        return result;
      },
      (error) => {
        cache.delete(domain);
        throw error;
      },
    );
    cache.set(domain, pending);
    return pending;
  };
}
