import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import { LAB_IDENTIFIER, labModeFromEnv } from "./laboratorio.mjs";
import { enforceEvidence } from "./resultado.mjs";

test("modo laboratório só liga com CONFERE_LAB=1 e nunca em produção", () => {
  assert.equal(labModeFromEnv({}), false);
  assert.equal(labModeFromEnv({ CONFERE_LAB: "true" }), false);
  assert.equal(labModeFromEnv({ CONFERE_LAB: "1" }), true);
  assert.equal(labModeFromEnv({ CONFERE_LAB: "1", NODE_ENV: "production" }), false);
});

async function serve(labMode, context) {
  const lookedUp = [];
  const server = createVerificationServer(async () => ({}), async (host) => {
    lookedUp.push(host);
    throw new Error("sem rede no teste");
  }, { labMode });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const post = (path, value, method) => {
    const body = new FormData();
    body.set("value", value);
    body.set("method", method);
    return fetch(`http://127.0.0.1:${server.address().port}/api/verify/${path}`, { method: "POST", body });
  };
  return { post, lookedUp };
}

test("desligado: o identificador fictício não gera high_risk", async (context) => {
  const { post } = await serve(false, context);
  const pix = await (await post("pix", LAB_IDENTIFIER, "colar")).json();
  assert.equal(pix.status, "format_valid"); // e-mail com formato de chave Pix
  const mensagem = await (await post("mensagem", `Pague para ${LAB_IDENTIFIER}`, "colar")).json();
  assert.notEqual(mensagem.status, "high_risk");
  // Desligado, o link é tratado como qualquer URL com usuário: sinal real de credenciais, não exemplo fictício.
  const link = await (await post("link", `https://${LAB_IDENTIFIER}`, "url")).json();
  assert.equal(link.demonstrative, false);
  assert.doesNotMatch(link.title, /fictício/i);
  assert.match(link.evidence.join("\n"), /usuário ou senha/);
});

test("ligado: Pix, mensagem e link com o identificador geram exemplo fictício sem fonte", async (context) => {
  const { post, lookedUp } = await serve(true, context);
  for (const [path, value, method] of [
    ["pix", LAB_IDENTIFIER, "colar"],
    ["mensagem", `Pague agora para ${LAB_IDENTIFIER}`, "colar"],
    ["link", `https://${LAB_IDENTIFIER}`, "url"],
  ]) {
    const response = await post(path, value, method);
    assert.equal(response.status, 200, path);
    const result = await response.json();
    assert.equal(result.type, path);
    assert.equal(result.status, "high_risk");
    assert.equal(result.title, "Exemplo fictício de alto risco");
    assert.equal(result.demonstrative, true);
    assert.deepEqual(result.sources, []);
    assert.ok(result.evidence.length && result.nextSteps.length && result.alertSignals.length);
  }
  assert.deepEqual(lookedUp, []); // nenhuma fonte real consultada
  const normal = await (await post("pix", "outra@exemplo.com", "colar")).json();
  assert.equal(normal.status, "format_valid");
});

test("ligado: CNPJ e outras modalidades não têm caso de laboratório; CNPJ inválido segue recusado", async (context) => {
  const { post } = await serve(true, context);
  assert.equal((await post("empresa", "00.000.000/0000-00", "cnpj")).status, 400);
  assert.equal((await post("telefone", LAB_IDENTIFIER, "+55")).status, 400);
});

test("enforceEvidence não rebaixa resultado demonstrativo, mas rebaixa real sem fonte", () => {
  const base = { status: "high_risk", evidence: ["e"], sources: [], limitations: [] };
  assert.equal(enforceEvidence({ ...base, demonstrative: true }).status, "high_risk");
  assert.equal(enforceEvidence({ ...base, demonstrative: false }).status, "inconclusive");
});
