// Autenticidade: (1) códigos emitidos e assinados pelo Confere com Ed25519;
// (2) publicações de autenticação de e-mail (SPF, DMARC, DKIM) de um domínio,
// consultadas pelo DNS sobre HTTPS da Cloudflare.
// Chaves vêm somente de variáveis de ambiente do servidor; nada é persistido.

import {
  createHash,
  createPrivateKey,
  createPublicKey,
  randomBytes,
  sign,
  timingSafeEqual,
  verify,
} from "node:crypto";
import { linkHost } from "./rdap.mjs";
import { source } from "./resultado.mjs";

const CODE_PREFIX = "CNF1";
const MAX_CODE_LENGTH = 512;
const CODE_TYPES = ["comunicacao", "email", "sms", "documento"];
const CLOCK_SKEW_S = 300;
const DOH_URL = "https://cloudflare-dns.com/dns-query";
export const USER_AGENT =
  "Confere/0.2.0 (verificação de autenticidade; sem dados pessoais)";
const MAX_DNS_BYTES = 64 * 1024;
const MIN_TTL_S = 30;
const MAX_TTL_S = 300;
const MAX_DNS_CACHE_ENTRIES = 500;
const PKCS8_ED25519_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");

// O link aponta para a especificação do algoritmo usado na verificação (RFC 8032).
const SIGNATURE_REFERENCE = [
  "Chave pública de assinatura do Confere, verificada com Ed25519 (especificação RFC 8032)",
  "https://www.rfc-editor.org/rfc/rfc8032",
];
const DNS_REFERENCE = [
  "DNS público via Cloudflare DNS over HTTPS",
  "https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/",
];

export class ConfigurationError extends Error {}

const b64u = (buffer) => Buffer.from(buffer).toString("base64url");
const fromB64u = (text) => {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new Error("base64url inválido");
  return Buffer.from(text, "base64url");
};

/** Identificador curto da chave pública (8 bytes do SHA-256 da chave bruta). */
export function keyId(publicKey) {
  const raw = fromB64u(publicKey.export({ format: "jwk" }).x);
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

/** Chave privada a partir da semente de 32 bytes em base64url. */
export function privateKeyFromSeed(seed) {
  const bytes = fromB64u(String(seed ?? "").trim());
  if (bytes.length !== 32) throw new ConfigurationError("Semente Ed25519 deve ter 32 bytes");
  return createPrivateKey({
    key: Buffer.concat([PKCS8_ED25519_PREFIX, bytes]),
    format: "der",
    type: "pkcs8",
  });
}

/** Chave pública a partir dos 32 bytes brutos em base64url. */
export function publicKeyFromRaw(raw) {
  const text = String(raw ?? "").trim();
  if (fromB64u(text).length !== 32) throw new ConfigurationError("Chave pública Ed25519 deve ter 32 bytes");
  return createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: text }, format: "jwk" });
}

/** Emissor de códigos. Exige a chave privada e um token de emissão. */
export function createIssuer({ privateKeySeed, issuerToken, now = () => Date.now() } = {}) {
  const token = String(issuerToken ?? "").trim(); // espaços não contam no tamanho mínimo
  if (!privateKeySeed || token.length < 32) return undefined;
  const privateKey = privateKeyFromSeed(privateKeySeed);
  const kid = keyId(createPublicKey(privateKey));
  const expected = Buffer.from(token);
  return {
    authorized(header) {
      const match = /^Bearer (.+)$/.exec(String(header ?? ""));
      const given = Buffer.from(match?.[1] ?? "");
      return given.length === expected.length && timingSafeEqual(given, expected);
    },
    issue(type) {
      if (!CODE_TYPES.includes(type)) throw new Error("Tipo de código inválido");
      const payload = {
        v: 1,
        k: kid,
        t: type,
        iat: Math.floor(now() / 1000),
        id: b64u(randomBytes(12)),
      };
      const body = `${CODE_PREFIX}.${b64u(JSON.stringify(payload))}`;
      const signature = sign(null, Buffer.from(body), privateKey);
      return { code: `${body}.${b64u(signature)}`, id: payload.id, issuedAt: new Date(payload.iat * 1000).toISOString(), type };
    },
  };
}

/** Lê e valida a estrutura de um código, sem checar a assinatura. */
export function parseCode(code) {
  const parts = code.split(".");
  if (parts.length !== 3 || parts[0] !== CODE_PREFIX) return;
  try {
    const payload = JSON.parse(fromB64u(parts[1]).toString("utf8"));
    const signature = fromB64u(parts[2]);
    const keys = Object.keys(payload ?? {}).sort().join(",");
    if (
      keys !== "iat,id,k,t,v" ||
      payload.v !== 1 ||
      !/^[0-9a-f]{16}$/.test(payload.k) ||
      !CODE_TYPES.includes(payload.t) ||
      !Number.isInteger(payload.iat) ||
      !/^[A-Za-z0-9_-]{16}$/.test(payload.id) ||
      signature.length !== 64
    )
      return;
    return { payload, signature, body: `${parts[0]}.${parts[1]}` };
  } catch {
    return;
  }
}

/** Entrada da rota: código CNF1, domínio, e-mail ou seletor._domainkey.domínio. */
export function authInput(value) {
  if (typeof value !== "string") return;
  const text = value.trim();
  if (!text || text.length > MAX_CODE_LENGTH) return;
  if (text.startsWith(`${CODE_PREFIX}.`)) return { kind: "code", code: text };
  let selector;
  let name = text.toLowerCase().replace(/^.*@/, "");
  const dkim = /^([a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*)\._domainkey\.(.+)$/.exec(name);
  if (dkim) [, selector, name] = dkim;
  const host = linkHost(`https://${name}`);
  if (!host || host !== name) return;
  return { kind: "domain", domain: host, selector };
}

async function readLimitedJson(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Resposta sem corpo");
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_DNS_BYTES) {
      void reader.cancel().catch(() => {});
      throw new Error("Resposta excede o limite");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks, size).toString("utf8"));
}

/** Resolve registros TXT pelo DoH da Cloudflare, com cache pelo TTL. */
export function createTxtResolver(
  fetchSource = fetch,
  { now = () => Date.now(), maxEntries = MAX_DNS_CACHE_ENTRIES } = {},
) {
  const cache = new Map();
  // Remove expirados e, se ainda cheio, os mais antigos (ordem de inserção).
  function store(name, entry) {
    const current = now();
    for (const [key, value] of cache) if (value.expires <= current) cache.delete(key);
    cache.delete(name);
    while (cache.size >= maxEntries) cache.delete(cache.keys().next().value);
    cache.set(name, entry);
  }
  resolveTxt.cacheSize = () => cache.size;
  return resolveTxt;
  async function resolveTxt(name) {
    const cached = cache.get(name);
    if (cached && cached.expires > now()) return cached.records;
    if (cached) cache.delete(name);
    const url = `${DOH_URL}?name=${encodeURIComponent(name)}&type=TXT`;
    const response = await fetchSource(url, {
      headers: { Accept: "application/dns-json", "User-Agent": USER_AGENT },
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status !== 200) {
      void response.body?.cancel().catch(() => {});
      throw new Error("Fonte indisponível");
    }
    const data = await readLimitedJson(response);
    if (data?.Status !== 0 && data?.Status !== 3) throw new Error("Resposta DNS com erro");
    const answers = Array.isArray(data.Answer) ? data.Answer.filter((item) => item?.type === 16) : [];
    const records = answers.map((item) =>
      [...String(item.data).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join("") || String(item.data),
    );
    // Cache pelo menor TTL das respostas, limitado a 30–300 s.
    const ttls = answers.map((item) => Number(item.TTL)).filter((ttl) => ttl >= 0);
    const ttl = Math.min(MAX_TTL_S, Math.max(MIN_TTL_S, ttls.length ? Math.min(...ttls) : MIN_TTL_S));
    store(name, { records, expires: now() + ttl * 1000 });
    return records;
  }
}

function base(title, summary, evidence, sources, limitations, status = "inconclusive") {
  return {
    type: "autenticidade",
    status,
    analyzedAt: new Date().toISOString(),
    demonstrative: false,
    title,
    summary,
    evidence,
    sources,
    limitations,
    recommendations: [
      "Na dúvida, confirme a comunicação pelo canal oficial que você já conhece, sem usar links ou contatos da mensagem.",
    ],
  };
}

function verifyCode(code, publicKey) {
  if (!publicKey) throw new ConfigurationError("Chave pública não configurada");
  const parsed = parseCode(code);
  const limitations = [
    "A assinatura comprova que o código foi emitido pelo Confere, não que a comunicação seja legítima ou que o conteúdo esteja correto.",
    "O Confere não mantém lista de códigos emitidos; um código válido pode ter sido copiado de outra comunicação.",
  ];
  if (!parsed)
    return base(
      "Código com formato inválido",
      "O texto começa como um código do Confere, mas a estrutura não confere.",
      ["A estrutura do código (versão, campos ou tamanho da assinatura) é inválida."],
      [],
      limitations,
    );
  const { payload, signature, body } = parsed;
  const issuedAt = new Date(payload.iat * 1000).toISOString();
  if (payload.k !== keyId(publicKey))
    return base(
      "Código de chave desconhecida",
      "O código indica uma chave de assinatura que este servidor não reconhece.",
      [`Identificador de chave no código: ${payload.k}.`],
      [],
      limitations,
    );
  if (!verify(null, Buffer.from(body), publicKey, signature))
    return base(
      "Assinatura inválida",
      "A assinatura não confere com a chave do Confere: o código foi alterado ou não foi emitido pelo Confere.",
      ["A assinatura Ed25519 não confere com a chave pública do Confere.", `Identificador declarado: ${payload.id}.`],
      [source(...SIGNATURE_REFERENCE)],
      limitations,
      "high_risk",
    );
  if (payload.iat > Date.now() / 1000 + CLOCK_SKEW_S)
    return base(
      "Data de emissão no futuro",
      "A assinatura confere, mas a data de emissão é posterior ao horário atual.",
      [`Data de emissão declarada: ${issuedAt}.`],
      [source(...SIGNATURE_REFERENCE)],
      limitations,
    );
  return base(
    "Código emitido pelo Confere",
    "A assinatura digital confere com a chave do Confere.",
    [
      "Assinatura Ed25519 válida para a chave pública do Confere.",
      `Emitido em ${issuedAt} (tipo ${payload.t}).`,
      `Identificador do código: ${payload.id}.`,
    ],
    [source(...SIGNATURE_REFERENCE)],
    limitations,
    "verified",
  );
}

async function verifyDomain({ domain, selector }, resolveTxt) {
  const evidence = [];
  let spfStrict = false;
  let dmarcEnforced = false;
  let dkimPublished = false;
  const spf = (await resolveTxt(domain)).filter((record) => /^v=spf1(\s|$)/i.test(record));
  if (spf.length === 1) {
    const all = /\s([~?+-])all\b/.exec(spf[0])?.[1];
    spfStrict = all === "-";
    const policy = { "-": "rejeita outros remetentes (-all)", "~": "marca outros remetentes como suspeitos (~all)", "?": "neutra (?all)", "+": "aceita qualquer remetente (+all)" }[all];
    evidence.push(`SPF publicado para ${domain}${policy ? `: política final ${policy}` : ""}.`);
  } else if (spf.length > 1) {
    evidence.push(`O domínio ${domain} publica ${spf.length} registros SPF; o padrão exige um só.`);
  } else {
    evidence.push(`O domínio ${domain} não publica SPF.`);
  }

  const dmarc = (await resolveTxt(`_dmarc.${domain}`)).filter((record) => /^v=DMARC1\s*(;|$)/i.test(record));
  if (dmarc.length === 1) {
    const p = /(?:^|;)\s*p\s*=\s*(none|quarantine|reject)\b/i.exec(dmarc[0])?.[1]?.toLowerCase();
    dmarcEnforced = p === "reject" || p === "quarantine";
    evidence.push(`DMARC publicado para ${domain}${p ? ` com política p=${p}` : ", sem política p válida"}.`);
  } else {
    evidence.push(`O domínio ${domain} não publica DMARC válido.`);
  }

  if (selector) {
    const dkim = (await resolveTxt(`${selector}._domainkey.${domain}`)).filter((record) => /(^|;)\s*p\s*=/i.test(record));
    const key = /(?:^|;)\s*p\s*=\s*([^;\s]*)/i.exec(dkim[0] ?? "")?.[1];
    dkimPublished = Boolean(dkim.length && key);
    evidence.push(
      dkim.length && key
        ? `Chave DKIM publicada no seletor ${selector}.`
        : dkim.length
          ? `O seletor DKIM ${selector} está publicado com a chave revogada (p vazio).`
          : `O domínio não publica chave DKIM no seletor ${selector}.`,
    );
  } else {
    evidence.push("DKIM não conferido: informe o seletor no formato seletor._domainkey.dominio.");
  }

  // "verified" só quando os três estão publicados e em modo restritivo, e só
  // para a configuração de origem do domínio.
  const approved = spfStrict && dmarcEnforced && dkimPublished;
  return base(
    approved
      ? "Origem de e-mail do domínio protegida por SPF, DKIM e DMARC"
      : "Publicações de autenticação de e-mail do domínio",
    approved
      ? `${domain} publica SPF restritivo, DKIM no seletor ${selector} e DMARC com política de bloqueio. Isso confirma a configuração de origem do domínio, mas não prova a legitimidade de uma mensagem.`
      : `O Confere consultou no DNS as publicações de SPF, DMARC${selector ? " e DKIM" : ""} de ${domain}. Elas não provam que uma mensagem específica veio desse domínio.`,
    evidence,
    [source(...DNS_REFERENCE)],
    [
      "As publicações DNS mostram como o domínio protege o envio de e-mails. Para saber se uma mensagem passou nessas checagens, é preciso ver os cabeçalhos Authentication-Results da mensagem recebida.",
      ...(approved ? [] : ["Para um resultado de origem verificada, o domínio precisa de SPF com -all, DMARC com p=quarantine ou p=reject e chave DKIM publicada no seletor informado."]),
    ],
    approved ? "verified" : "inconclusive",
  );
}

/** Verificador da rota; publicKey é opcional para o modo de domínio. */
export function createAuthenticityVerifier({ publicKey, resolveTxt = createTxtResolver() } = {}) {
  return async function verifyAuthenticity(input) {
    return input.kind === "code"
      ? verifyCode(input.code, publicKey)
      : verifyDomain(input, resolveTxt);
  };
}

/** Lê a configuração do ambiente. Chaves inválidas impedem a inicialização. */
export function authenticityFromEnv(env = process.env) {
  const publicKey = env.CONFERE_SIGNING_PUBLIC_KEY
    ? publicKeyFromRaw(env.CONFERE_SIGNING_PUBLIC_KEY)
    : env.CONFERE_SIGNING_PRIVATE_KEY
      ? createPublicKey(privateKeyFromSeed(env.CONFERE_SIGNING_PRIVATE_KEY))
      : undefined;
  return {
    publicKey,
    issuer: createIssuer({
      privateKeySeed: env.CONFERE_SIGNING_PRIVATE_KEY,
      issuerToken: env.CONFERE_ISSUER_TOKEN,
    }),
  };
}

export const ISSUABLE_TYPES = CODE_TYPES;
