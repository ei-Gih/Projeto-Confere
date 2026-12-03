// Testes das correções da auditoria: M1, M2, M3 e B1. Sem rede.
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { createIssuer, createTxtResolver } from "./autenticidade.mjs";
import { createVerificationServer } from "./index.mjs";
import { enforceEvidence } from "./resultado.mjs";

const checkedAt = "2026-11-30T21:00:00.000Z";
const base = {
  type: "empresa",
  title: "t",
  summary: "s",
  limitations: ["l"],
  recommendations: [],
  analyzedAt: checkedAt,
  demonstrative: false,
};

// M1 ---------------------------------------------------------------------
test("M1: verified sem evidência ou sem fonte datada é rebaixado para inconclusive", () => {
  const ok = { ...base, status: "verified", evidence: ["e"], sources: [{ name: "Fonte", url: "https://fonte.example", checkedAt }] };
  assert.equal(enforceEvidence(ok).status, "verified");
  for (const broken of [
    { evidence: [] },
    { evidence: ["  "] },
    { evidence: undefined },
    { sources: [] },
    { sources: [{ name: "Fonte" }] },
    { sources: [{ name: "", checkedAt }] },
    { sources: [{ name: "Fonte", url: "https://fonte.example", checkedAt: "não é data" }] },
    { sources: [{ name: "Fonte sem link", checkedAt }] }, // verified exige link da fonte
  ]) {
    const result = enforceEvidence({ ...ok, ...broken });
    assert.equal(result.status, "inconclusive", JSON.stringify(broken));
    assert.match(result.limitations[0], /fonte identificada com data/);
    assert.equal(result.limitations.at(-1), "l");
  }
  assert.equal(enforceEvidence({ ...ok, status: "format_valid", sources: [] }).status, "inconclusive");
  // format_valid aceita fonte sem link (ex.: lista de exemplo), desde que datada.
  assert.equal(enforceEvidence({ ...ok, status: "format_valid", sources: [{ name: "Lista", checkedAt }] }).status, "format_valid");
  assert.equal(enforceEvidence({ ...ok, status: "high_risk", evidence: [] }).status, "inconclusive");
  const inconclusive = { ...ok, status: "inconclusive", evidence: [] };
  assert.equal(enforceEvidence(inconclusive), inconclusive);
});

test("M1: a rota aplica a regra antes de responder", async (context) => {
  const server = createVerificationServer(
    async () => ({ ...base, status: "verified", evidence: ["e"], sources: [{ name: "Sem data" }] }),
    async () => ({}),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const body = new FormData();
  body.set("value", "11222333000181");
  body.set("method", "cnpj");
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/verify/empresa`, { method: "POST", body });
  assert.equal((await response.json()).status, "inconclusive");
});

// M2 e B1 ----------------------------------------------------------------
const TOKEN = "t".repeat(40);
function issuerServer() {
  const { privateKey } = generateKeyPairSync("ed25519");
  const issuer = createIssuer({ privateKeySeed: privateKey.export({ format: "jwk" }).d, issuerToken: TOKEN });
  return createVerificationServer(async () => ({}), async () => ({}), {
    authenticity: { publicKey: undefined, issuer },
  });
}
const issue = (port, headers = {}) => {
  const body = new FormData();
  body.set("value", "emitir");
  body.set("method", "email");
  return fetch(`http://127.0.0.1:${port}/api/issue/autenticidade`, { method: "POST", body, headers });
};

test("M2: tentativas sem token contam no limite e o token certo também é barrado depois", async (context) => {
  const server = issuerServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const { port } = server.address();
  for (let i = 0; i < 30; i++) assert.equal((await issue(port)).status, 401);
  const blocked = await issue(port, { authorization: `Bearer ${TOKEN}` });
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
});

test("B1: emissão recusa Sec-Fetch-Site e Origin, mesmo com token", async (context) => {
  const server = issuerServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const { port } = server.address();
  const auth = { authorization: `Bearer ${TOKEN}` };
  for (const site of ["cross-site", "same-site", "same-origin", "none"])
    assert.equal((await issue(port, { ...auth, "sec-fetch-site": site })).status, 403, site);
  assert.equal((await issue(port, { ...auth, origin: "https://site.com" })).status, 403);
  assert.equal((await issue(port, auth)).status, 200);
});

test("B1: token com espaços não atinge o mínimo depois do trim", () => {
  const { privateKey } = generateKeyPairSync("ed25519");
  const seed = privateKey.export({ format: "jwk" }).d;
  assert.equal(createIssuer({ privateKeySeed: seed, issuerToken: `   ${"a".repeat(31)}   ` }), undefined);
  assert.equal(createIssuer({ privateKeySeed: seed, issuerToken: " ".repeat(40) }), undefined);
  const issuer = createIssuer({ privateKeySeed: seed, issuerToken: `  ${TOKEN}  ` });
  assert.equal(issuer.authorized(`Bearer ${TOKEN}`), true);
});

// M3 ---------------------------------------------------------------------
const dns = () => Response.json({ Status: 0, Answer: [{ type: 16, TTL: 60, data: '"v=spf1 -all"' }] });

test("M3: cache de DNS tem tamanho máximo e descarta o mais antigo", async () => {
  const asked = [];
  const resolve = createTxtResolver(async (url) => {
    asked.push(new URL(url).searchParams.get("name"));
    return dns();
  }, { now: () => 0, maxEntries: 3 });
  for (const name of ["a.br", "b.br", "c.br", "d.br"]) await resolve(name);
  assert.equal(resolve.cacheSize(), 3);
  await resolve("b.br"); // ainda em cache
  await resolve("a.br"); // foi descartado
  assert.deepEqual(asked, ["a.br", "b.br", "c.br", "d.br", "a.br"]);
  assert.equal(resolve.cacheSize(), 3);
});

test("M3: entradas expiradas saem do cache ao inserir", async () => {
  let clock = 0;
  const resolve = createTxtResolver(async () => dns(), { now: () => clock, maxEntries: 10 });
  await resolve("a.br");
  await resolve("b.br");
  clock = 61_000; // TTL de 60 s vencido
  await resolve("c.br");
  assert.equal(resolve.cacheSize(), 1);
});
