import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import { GUIDANCE_TYPES, guidanceFor } from "./orientacao.mjs";

const OFFICIAL = /^https:\/\/www\.(bcb\.gov\.br|gov\.br\/pf)\//;

test("cada modalidade real tem próximos passos curtos e sinais com fonte oficial datada", () => {
  assert.deepEqual(GUIDANCE_TYPES.sort(), ["autenticidade", "empresa", "link", "mensagem", "pix", "telefone"]);
  for (const type of GUIDANCE_TYPES) {
    const { nextSteps, alertSignals } = guidanceFor(type);
    assert.ok(nextSteps.length >= 1 && nextSteps.length <= 3, type);
    assert.ok(alertSignals.length >= 1 && alertSignals.length <= 4, type);
    for (const item of [...nextSteps, ...alertSignals.map((entry) => entry.text)]) {
      assert.ok(item.length <= 160, item);
      assert.doesNotMatch(item, /confiáve|golpe confirmado|é golpe\b|é fraude/i, item);
    }
    for (const { source } of alertSignals) {
      assert.match(source.url, OFFICIAL);
      assert.ok(source.name.length > 0);
      assert.ok(!Number.isNaN(Date.parse(source.checkedAt)));
    }
  }
});

test("documento e modalidades desconhecidas não recebem orientação", () => {
  assert.deepEqual(guidanceFor("documento"), {});
  assert.deepEqual(guidanceFor(undefined), {});
});

test("guidanceFor devolve cópias: alterar o retorno não muda a próxima resposta", () => {
  const first = guidanceFor("pix");
  first.nextSteps.push("x");
  first.alertSignals[0].source.name = "x";
  const second = guidanceFor("pix");
  assert.notEqual(second.nextSteps.at(-1), "x");
  assert.notEqual(second.alertSignals[0].source.name, "x");
});

test("rota acrescenta a orientação sem alterar status, evidências nem fontes", async (context) => {
  const verdict = {
    type: "empresa",
    status: "verified",
    title: "t",
    summary: "s",
    evidence: ["e"],
    sources: [{ name: "BrasilAPI — CNPJ", url: "https://brasilapi.com.br/docs#tag/CNPJ", checkedAt: "2026-11-30T21:00:00.000Z" }],
    limitations: [],
    recommendations: [],
    analyzedAt: new Date().toISOString(),
    demonstrative: false,
  };
  const server = createVerificationServer(async () => verdict, async () => ({}));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const body = new FormData();
  body.set("value", "11222333000181");
  body.set("method", "cnpj");
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/verify/empresa`, { method: "POST", body });
  const result = await response.json();
  assert.equal(result.status, "verified");
  assert.deepEqual(result.evidence, ["e"]);
  assert.deepEqual(result.sources, verdict.sources);
  assert.deepEqual(result.nextSteps, guidanceFor("empresa").nextSteps);
  assert.deepEqual(result.alertSignals, guidanceFor("empresa").alertSignals);
});
