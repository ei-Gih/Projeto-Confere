// Comparação do nome informado com a razão social e o nome fantasia. Sem rede.
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { applyNameComparison, companyNameInput, namesMatch, normalizeName } from "./empresa-nome.mjs";
import { createVerificationServer } from "./index.mjs";

const checkedAt = "2026-12-01T21:00:00.000Z";
const active = {
  type: "empresa",
  status: "verified",
  title: "Cadastro ativo na fonte consultada",
  summary: "s",
  evidence: ["Razão social na fonte: EMPRESA EXEMPLO COMERCIO LTDA."],
  sources: [{ name: "BrasilAPI — CNPJ", url: "https://brasilapi.com.br/docs#tag/CNPJ", checkedAt }],
  limitations: ["l"],
  recommendations: [],
  analyzedAt: checkedAt,
  demonstrative: false,
  company: { cnpj: "19131243000197", legalName: "EMPRESA EXEMPLO COMERCIO LTDA", tradeName: "LOJA EXEMPLO" },
};

test("normalização ignora acentos, caixa, pontuação e sufixos societários", () => {
  assert.equal(normalizeName("Empresa Exemplo Comércio Ltda."), "empresa exemplo comercio");
  assert.equal(normalizeName("ACME S/A"), "acme");
  assert.ok(namesMatch("Empresa Exemplo Comércio", "EMPRESA EXEMPLO COMERCIO LTDA"));
  assert.ok(namesMatch("Exemplo Comercio", "EMPRESA EXEMPLO COMERCIO LTDA")); // 2+ palavras presentes
  assert.ok(!namesMatch("Exemplo", "EMPRESA EXEMPLO COMERCIO LTDA")); // uma palavra só não basta
  assert.ok(!namesMatch("Outra Empresa Qualquer", "EMPRESA EXEMPLO COMERCIO LTDA"));
});

test("nome coincide com a razão social ou com o nome fantasia → verified mantido com evidência", () => {
  const legal = applyNameComparison(active, "Empresa Exemplo Comércio Ltda");
  assert.equal(legal.status, "verified");
  assert.match(legal.evidence.at(-1), /coincide com a razão social/);
  const trade = applyNameComparison(active, "Loja Exemplo");
  assert.equal(trade.status, "verified");
  assert.match(trade.evidence.at(-1), /coincide com o nome fantasia/);
});

test("nome diverge → inconclusive com a divergência explicada, sem falar em fraude", () => {
  const result = applyNameComparison(active, "Banco Fictício Digital");
  assert.equal(result.status, "inconclusive");
  assert.equal(result.title, "Nome informado não corresponde ao cadastro");
  assert.match(result.evidence.at(-1), /não coincide com razão social "EMPRESA EXEMPLO COMERCIO LTDA" e nome fantasia "LOJA EXEMPLO"/);
  assert.doesNotMatch(JSON.stringify(result), /fraude|golpista/i);
});

test("CNPJ irregular continua irregular_source, com a divergência registrada", () => {
  const irregular = { ...active, status: "irregular_source", title: "Situação irregular na fonte" };
  const result = applyNameComparison(irregular, "Nome Diferente Qualquer");
  assert.equal(result.status, "irregular_source");
  assert.match(result.evidence.at(-1), /não coincide/);
});

test("sem nome informado, ou sem dados da fonte, nada muda de status", () => {
  assert.equal(applyNameComparison(active, undefined), active);
  const notFound = { ...active, status: "inconclusive", company: undefined };
  const result = applyNameComparison(notFound, "Qualquer Nome");
  assert.equal(result.status, "inconclusive");
  assert.match(result.evidence.at(-1), /não comparado/);
});

test("companyNameInput: opcional, curto e com conteúdo", () => {
  assert.equal(companyNameInput(undefined), undefined);
  assert.equal(companyNameInput("  "), undefined);
  assert.equal(companyNameInput("x".repeat(151)), null);
  assert.equal(companyNameInput("!!"), null);
  assert.equal(companyNameInput(" Loja Exemplo "), "Loja Exemplo");
});

test("rota de empresa aceita o campo nome opcional e recusa campos extras", async (context) => {
  const asked = [];
  const server = createVerificationServer(async (cnpj) => {
    asked.push(cnpj);
    return structuredClone(active);
  }, async () => ({}));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const post = (fields) => {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.set(key, value);
    return fetch(`http://127.0.0.1:${server.address().port}/api/verify/empresa`, { method: "POST", body });
  };
  const base = { value: "19.131.243/0001-97", method: "cnpj" };
  assert.equal((await (await post(base)).json()).status, "verified");
  assert.equal((await (await post({ ...base, nome: "Loja Exemplo" })).json()).status, "verified");
  assert.equal((await (await post({ ...base, nome: "Outro Nome Diferente" })).json()).status, "inconclusive");
  assert.equal((await post({ ...base, nome: "x".repeat(151) })).status, 400);
  assert.equal((await post({ ...base, outro: "campo" })).status, 400);
  assert.deepEqual(asked, ["19131243000197", "19131243000197", "19131243000197"]);
});
