import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import {
  authenticityFromEnv,
  authInput,
  createAuthenticityVerifier,
  createIssuer,
  createTxtResolver,
  keyId,
  parseCode,
  USER_AGENT,
} from "./autenticidade.mjs";
import { createVerificationServer } from "./index.mjs";

// Chaves efêmeras geradas só na memória do teste; não são chaves reais.
function testKeys() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const jwk = privateKey.export({ format: "jwk" });
  return { seed: jwk.d, raw: jwk.x, publicKey };
}
const TOKEN = "t".repeat(40);

test("emite e verifica um código assinado: verified com fonte e evidências", async () => {
  const keys = testKeys();
  const issuer = createIssuer({ privateKeySeed: keys.seed, issuerToken: TOKEN });
  const { code, id, issuedAt } = issuer.issue("email");
  assert.match(code, /^CNF1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  const { payload } = parseCode(code);
  assert.deepEqual(Object.keys(payload).sort(), ["iat", "id", "k", "t", "v"]);
  assert.equal(payload.k, keyId(keys.publicKey));
  const verify = createAuthenticityVerifier({ publicKey: keys.publicKey });
  const result = await verify(authInput(code));
  assert.equal(result.status, "verified");
  assert.equal(result.demonstrative, false);
  assert.ok(result.sources.length && result.evidence.length);
  assert.match(result.evidence.join("\n"), new RegExp(id));
  assert.match(result.evidence.join("\n"), new RegExp(issuedAt.slice(0, 10)));
  assert.match(result.limitations[0], /não que a comunicação seja legítima/);
});

test("código alterado ou de outra chave nunca é verified", async () => {
  const keys = testKeys();
  const other = testKeys();
  const issuer = createIssuer({ privateKeySeed: keys.seed, issuerToken: TOKEN });
  const verify = createAuthenticityVerifier({ publicKey: keys.publicKey });
  const { code } = issuer.issue("sms");
  const [prefix, body, sig] = code.split(".");
  const tampered = `${prefix}.${body}.${sig.slice(0, -2)}${sig.endsWith("AA") ? "BA" : "AA"}`;
  assert.equal((await verify(authInput(tampered))).status, "high_risk");
  const foreign = createIssuer({ privateKeySeed: other.seed, issuerToken: TOKEN }).issue("sms").code;
  const unknown = await verify(authInput(foreign));
  assert.equal(unknown.status, "inconclusive");
  assert.equal(unknown.title, "Código de chave desconhecida");
  assert.equal((await verify(authInput("CNF1.abc.def"))).title, "Código com formato inválido");
});

test("data de emissão no futuro fica inconclusiva", async () => {
  const keys = testKeys();
  const issuer = createIssuer({ privateKeySeed: keys.seed, issuerToken: TOKEN, now: () => Date.now() + 3_600_000 });
  const result = await createAuthenticityVerifier({ publicKey: keys.publicKey })(authInput(issuer.issue("documento").code));
  assert.equal(result.status, "inconclusive");
  assert.equal(result.title, "Data de emissão no futuro");
});

test("emissor exige chave, token de 32+ caracteres e tipo permitido", () => {
  const keys = testKeys();
  assert.equal(createIssuer({ privateKeySeed: keys.seed }), undefined);
  assert.equal(createIssuer({ privateKeySeed: keys.seed, issuerToken: "curto" }), undefined);
  const issuer = createIssuer({ privateKeySeed: keys.seed, issuerToken: TOKEN });
  assert.equal(issuer.authorized(`Bearer ${TOKEN}`), true);
  assert.equal(issuer.authorized(`Bearer ${TOKEN}x`), false);
  assert.equal(issuer.authorized(undefined), false);
  assert.throws(() => issuer.issue("pix"), /Tipo de código inválido/);
});

test("configuração vem do ambiente; sem chave pública o modo código é desativado", () => {
  const keys = testKeys();
  assert.deepEqual(authenticityFromEnv({}), { publicKey: undefined, issuer: undefined });
  const fromEnv = authenticityFromEnv({ CONFERE_SIGNING_PUBLIC_KEY: keys.raw });
  assert.equal(keyId(fromEnv.publicKey), keyId(keys.publicKey));
  assert.equal(fromEnv.issuer, undefined);
  assert.throws(() => authenticityFromEnv({ CONFERE_SIGNING_PUBLIC_KEY: "curta" }));
});

test("authInput separa código, domínio, e-mail e seletor DKIM", () => {
  assert.equal(authInput("CNF1.a.b").kind, "code");
  assert.deepEqual(authInput("Contato@Exemplo.com.br"), { kind: "domain", domain: "exemplo.com.br", selector: undefined });
  assert.deepEqual(authInput("s1._domainkey.exemplo.com"), { kind: "domain", domain: "exemplo.com", selector: "s1" });
  assert.equal(authInput("192.168.0.1"), undefined);
  assert.equal(authInput("semponto"), undefined);
  assert.equal(authInput("https://exemplo.com/x"), undefined);
});

const dnsJson = (answers, status = 0) =>
  Response.json({ Status: status, Answer: answers.map(([data, ttl = 120]) => ({ type: 16, TTL: ttl, data })) }, { headers: { "content-type": "application/dns-json" } });

test("resolvedor DoH: destino fixo, cabeçalhos, junção de TXT e cache pelo TTL", async () => {
  let clock = 0;
  const calls = [];
  const resolve = createTxtResolver(async (url, options) => {
    calls.push(url);
    assert.ok(url.startsWith("https://cloudflare-dns.com/dns-query?name="));
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    const headers = new Headers(options.headers);
    assert.equal(headers.get("accept"), "application/dns-json");
    assert.equal(headers.get("user-agent"), USER_AGENT);
    return dnsJson([['"v=spf1 include:a" " -all"', 60]]);
  }, { now: () => clock });
  assert.deepEqual(await resolve("exemplo.com.br"), ["v=spf1 include:a -all"]);
  await resolve("exemplo.com.br");
  assert.equal(calls.length, 1);
  clock = 61_000;
  await resolve("exemplo.com.br");
  assert.equal(calls.length, 2);
});

test("resolvedor DoH: NXDOMAIN vira lista vazia; SERVFAIL, HTTP 500 e corpo grande lançam", async () => {
  assert.deepEqual(await createTxtResolver(async () => dnsJson([], 3))("x.com.br"), []);
  await assert.rejects(createTxtResolver(async () => dnsJson([], 2))("x.com.br"));
  await assert.rejects(createTxtResolver(async () => new Response("", { status: 500 }))("x.com.br"));
  await assert.rejects(createTxtResolver(async () => new Response("x".repeat(70 * 1024)))("x.com.br"));
});

test("domínio: SPF -all, DMARC restritivo e DKIM no seletor viram verified só para a origem", async () => {
  const records = {
    "exemplo.com.br": ["v=spf1 include:_spf.exemplo.com.br -all", "outro=1"],
    "_dmarc.exemplo.com.br": ["v=DMARC1; p=reject; rua=mailto:x@exemplo.com.br"],
    "s1._domainkey.exemplo.com.br": ["v=DKIM1; k=rsa; p=MIIBIjANBg"],
  };
  const verify = createAuthenticityVerifier({ resolveTxt: async (name) => records[name] ?? [] });
  const full = await verify(authInput("s1._domainkey.exemplo.com.br"));
  assert.equal(full.status, "verified");
  assert.match(full.summary, /não prova a legitimidade de uma mensagem/);
  assert.ok(full.sources[0].checkedAt);
  const text = full.evidence.join("\n");
  assert.match(text, /SPF publicado.*-all/);
  assert.match(text, /p=reject/);
  assert.match(text, /Chave DKIM publicada no seletor s1/);
  const noSelector = await verify(authInput("exemplo.com.br"));
  assert.match(noSelector.evidence.join("\n"), /DKIM não conferido/);
  assert.equal(noSelector.status, "inconclusive");
  records["_dmarc.exemplo.com.br"] = ["v=DMARC1; p=none"];
  assert.equal((await verify(authInput("s1._domainkey.exemplo.com.br"))).status, "inconclusive");
  const missing = await verify(authInput("s2._domainkey.nada.com.br"));
  assert.match(missing.evidence.join("\n"), /não publica SPF/);
  assert.match(missing.evidence.join("\n"), /não publica DMARC/);
  assert.match(missing.evidence.join("\n"), /não publica chave DKIM no seletor s2/);
  assert.equal(missing.status, "inconclusive");
});

test("rotas: verificação e emissão restrita", async (context) => {
  const keys = testKeys();
  const issuer = createIssuer({ privateKeySeed: keys.seed, issuerToken: TOKEN });
  const server = createVerificationServer(async () => ({}), async () => ({}), {
    authenticity: { publicKey: keys.publicKey, issuer },
    resolveTxt: async () => {
      throw new Error("DNS fora");
    },
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const post = (path, value, method, headers = {}) => {
    const body = new FormData();
    body.set("value", value);
    body.set("method", method);
    return fetch(`${base}${path}`, { method: "POST", body, headers });
  };
  assert.equal((await post("/issue/autenticidade", "emitir", "email")).status, 401);
  assert.equal((await post("/issue/autenticidade", "emitir", "email", { authorization: `Bearer ${TOKEN}`, origin: "https://site.com" })).status, 403);
  const issued = await post("/issue/autenticidade", "emitir", "email", { authorization: `Bearer ${TOKEN}` });
  assert.equal(issued.status, 200);
  const { code } = await issued.json();
  const verified = await post("/verify/autenticidade", code, "colar");
  assert.equal((await verified.json()).status, "verified");
  assert.equal((await post("/verify/autenticidade", "exemplo.com.br", "colar")).status, 502);
  assert.equal((await post("/verify/autenticidade", "10.0.0.1", "colar")).status, 400);
});

test("sem chave configurada: emissão inexistente (404) e código dá 503", async (context) => {
  const server = createVerificationServer(async () => ({}), async () => ({}), {
    authenticity: { publicKey: undefined, issuer: undefined },
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const post = (path, value, method) => {
    const body = new FormData();
    body.set("value", value);
    body.set("method", method);
    return fetch(`${base}${path}`, { method: "POST", body, headers: { authorization: `Bearer ${TOKEN}` } });
  };
  assert.equal((await post("/issue/autenticidade", "emitir", "email")).status, 404);
  assert.equal((await post("/verify/autenticidade", "CNF1.a.b", "colar")).status, 503);
});
