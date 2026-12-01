// Catálogo de cenários simulados do laboratório. Sem rede.
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import { loadScenarios, scenarioResult } from "./laboratorio.mjs";

const TYPES = ["empresa", "link", "pix", "telefone", "mensagem", "autenticidade", "documento"];
const SITUATIONS = ["positivo", "falso", "inconclusivo", "formato_valido"];

test("catálogo tem 7 modalidades × 4 situações, todas fictícias, demonstrativas e sem fonte", () => {
  const catalog = loadScenarios();
  assert.equal(catalog.cenarios.length, 28);
  for (const type of TYPES)
    for (const situacao of SITUATIONS) {
      const item = catalog.cenarios.find((entry) => entry.type === type && entry.situacao === situacao);
      assert.ok(item, `${type}.${situacao}`);
      assert.equal(item.demonstrative, true);
      assert.deepEqual(item.sources, []);
      assert.match(item.title, /^Exemplo fictício — /);
      assert.match(item.evidence[0], /^Exemplo fictício/);
      assert.doesNotMatch(JSON.stringify(item), /confiáve/i);
    }
});

test("situações seguem as regras de status por modalidade", () => {
  const catalog = loadScenarios();
  const status = (type, situacao) => scenarioResult(catalog, type, situacao).status;
  for (const type of TYPES) {
    assert.equal(status(type, "inconclusivo"), "inconclusive");
    assert.equal(status(type, "formato_valido"), "format_valid");
    assert.equal(status(type, "falso"), type === "empresa" ? "irregular_source" : "high_risk");
  }
  for (const type of ["empresa", "autenticidade", "documento"]) assert.equal(status(type, "positivo"), "verified");
  for (const type of ["link", "pix", "telefone", "mensagem"]) assert.equal(status(type, "positivo"), "format_valid");
  const fv = scenarioResult(catalog, "pix", "formato_valido");
  assert.ok(fv.summary.startsWith("O formato está correto, mas isso não comprova que o conteúdo é legítimo. Confirme pelo canal oficial."));
});

test("catálogo inválido é recusado ao carregar (sem aviso, com fonte ou não demonstrativo)", () => {
  const dir = mkdtempSync(join(tmpdir(), "confere-cenarios-"));
  try {
    const base = loadScenarios();
    for (const breakIt of [
      (item) => { item.demonstrative = false; },
      (item) => { item.sources = [{ name: "Fonte real" }]; },
      (item) => { item.title = "Cadastro ativo"; item.evidence = ["Situação ATIVA."]; },
    ]) {
      const copy = structuredClone(base);
      breakIt(copy.cenarios[0]);
      const file = join(dir, "c.json");
      writeFileSync(file, JSON.stringify(copy));
      assert.throws(() => loadScenarios(file), /inválido/);
    }
    const incomplete = structuredClone(base);
    incomplete.cenarios.pop();
    writeFileSync(join(dir, "i.json"), JSON.stringify(incomplete));
    assert.throws(() => loadScenarios(join(dir, "i.json")), /incompleto/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

async function serve(labMode, context) {
  const server = createVerificationServer(async () => ({}), async () => ({}), { labMode });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}/api/laboratorio`;
}

test("sem CONFERE_LAB as rotas do laboratório respondem 404", async (context) => {
  const base = await serve(false, context);
  assert.equal((await fetch(`${base}/cenarios`)).status, 404);
  const post = await fetch(`${base}/cenario`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "pix", situacao: "falso" }) });
  assert.equal(post.status, 404);
});

test("com o modo ligado: lista, escolha do cenário e validação da entrada", async (context) => {
  const base = await serve(true, context);
  const list = await (await fetch(`${base}/cenarios`)).json();
  assert.equal(list.cenarios.length, 28);
  assert.equal(list.modalidades.length, 7);
  assert.equal(list.situacoes.length, 4);
  assert.match(list.aviso, /simulados e fictícios/);

  const post = (body, headers = { "content-type": "application/json" }) =>
    fetch(`${base}/cenario`, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
  const response = await post({ type: "pix", situacao: "falso" });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.status, "high_risk");
  assert.equal(result.demonstrative, true);
  assert.deepEqual(result.sources, []);
  assert.equal(result.cenario, "pix.falso");
  assert.equal(typeof result.id, "string");
  assert.ok(!Number.isNaN(Date.parse(result.analyzedAt)));
  assert.ok(result.nextSteps.length && result.alertSignals.length);
  const documento = await (await post({ type: "documento", situacao: "positivo" })).json();
  assert.equal(documento.status, "verified");
  assert.equal(documento.demonstrative, true);

  assert.equal((await post({ type: "pix", situacao: "outro" })).status, 400);
  assert.equal((await post("{json")).status, 400);
  assert.equal((await post({ type: "pix", situacao: "falso" }, { "content-type": "text/plain" })).status, 415);
  assert.equal((await post({ type: "x".repeat(2000), situacao: "falso" })).status, 413);
  assert.equal((await fetch(`${base}/cenario`)).status, 405);
});
