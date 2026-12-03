// Bases fictícias do laboratório (Pix, telefone e empresas). Sem rede.
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import { labBases, labResult } from "./laboratorio.mjs";

const lab = (path, value, extras = {}) => labResult(true, `/api/verify/${path}`, value, extras);

function assertFictional(result) {
  assert.equal(result.demonstrative, true);
  assert.match(result.title, /^Exemplo fictício/);
  assert.match(result.evidence[0], /^Exemplo fictício/);
  assert.match(result.sources[0].name, /Base FICTÍCIA do laboratório/);
}

test("bases carregam e seguem os padrões fictícios (XX, .invalid, DDD 00)", () => {
  const bases = labBases();
  assert.equal(bases.pix.empresas.length, 3);
  assert.equal(bases.telefone.numeros.length, 4);
  assert.equal(bases.empresas.empresas.length, 7);
  for (const situacao of ["ATIVA", "SUSPENSA", "INAPTA", "BAIXADA", "NULA"])
    assert.ok(bases.empresas.empresas.some((item) => item.situacao === situacao), situacao);
});

test("Pix: chave cadastrada e batendo → verified simulado; outra empresa → inconclusive; fora → inconclusive", () => {
  const ok = lab("pix", "pix@padaria-aurora.invalid");
  assert.equal(ok.status, "verified");
  assertFictional(ok);
  assert.match(ok.evidence.join("\n"), /Padaria Aurora Fictícia/);
  assert.equal(lab("pix", "pix@padaria-aurora.invalid", { empresa: "Padaria Aurora Fictícia" }).status, "verified");
  const other = lab("pix", "pix@padaria-aurora.invalid", { empresa: "Oficina Horizonte Fictícia" });
  assert.equal(other.status, "inconclusive");
  assert.match(other.summary, /pertence a Padaria Aurora Fictícia/);
  const outside = lab("pix", "qualquer@nao-cadastrada.invalid");
  assert.equal(outside.status, "inconclusive");
  assert.ok(outside.limitations.includes("Não consta no cadastro de exemplo."));
  assert.equal(lab("pix", "real@exemplo.com"), undefined); // fora de .invalid: segue a conferência normal
});

test("Telefone: suspeito → high_risk simulado; válido → format_valid simulado; fora da base → inconclusive", () => {
  const suspect = lab("telefone", "(00) 90000-0001");
  assert.equal(suspect.status, "high_risk");
  assertFictional(suspect);
  assert.equal(lab("telefone", "+55 00 90000-0010").status, "format_valid");
  assert.equal(lab("telefone", "(00) 3000-0001").status, "format_valid");
  assert.equal(lab("telefone", "(00) 90000-0099").status, "inconclusive");
  assert.equal(lab("telefone", "(11) 98765-4321"), undefined); // número comum: conferência normal
});

test("Empresa: ativa → verified; irregular → irregular_source; divergência → inconclusive; fora → inconclusive", () => {
  const active = lab("empresa", "XX.XXX.XXX/0001-11");
  assert.equal(active.status, "verified");
  assertFictional(active);
  for (const [cnpj, form] of [["12", "suspenso"], ["13", "inapto"], ["14", "baixado"], ["15", "nulo"]]) {
    const result = lab("empresa", `XX.XXX.XXX/0001-${cnpj}`);
    assert.equal(result.status, "irregular_source", cnpj);
    assert.match(result.summary, new RegExp(`está ${form}`));
    assert.equal(result.limitations[1], "A situação cadastral não comprova intenção de fraude.");
  }
  const divergent = lab("empresa", "XX.XXX.XXX/0001-16");
  assert.equal(divergent.status, "inconclusive");
  assert.match(divergent.title, /^Exemplo fictício — Nome informado não corresponde ao cadastro/);
  assert.equal(lab("empresa", "XX.XXX.XXX/0001-11", { nome: "Mercadinho Aurora Fictício" }).status, "verified");
  assert.equal(lab("empresa", "XX.XXX.XXX/0001-11", { nome: "Outro Nome Qualquer" }).status, "inconclusive");
  assert.equal(lab("empresa", "XX.XXX.XXX/0001-99").status, "inconclusive");
  assert.equal(lab("empresa", "19.131.243/0001-97"), undefined); // CNPJ real: segue a BrasilAPI
});

test("desligado, as bases não são usadas e o CNPJ fictício é recusado", async (context) => {
  assert.equal(labResult(false, "/api/verify/pix", "pix@padaria-aurora.invalid"), undefined);
  const server = createVerificationServer(async () => {
    throw new Error("não deveria consultar a fonte");
  }, async () => ({}), { labMode: false });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const post = (path, fields) => {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.set(key, value);
    return fetch(`http://127.0.0.1:${server.address().port}/api/verify/${path}`, { method: "POST", body });
  };
  assert.equal((await post("empresa", { value: "XX.XXX.XXX/0001-11", method: "cnpj" })).status, 400);
  const pix = await (await post("pix", { value: "pix@padaria-aurora.invalid", method: "colar" })).json();
  assert.equal(pix.demonstrative, false); // só conferência de formato real
  const phone = await (await post("telefone", { value: "(00) 90000-0001", method: "+55" })).json();
  assert.notEqual(phone.status, "high_risk");
});

test("ligado, a rota usa as bases e devolve o resultado fictício com orientação", async (context) => {
  const server = createVerificationServer(async () => {
    throw new Error("não deveria consultar a fonte");
  }, async () => ({}), { labMode: true });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const post = (path, fields) => {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.set(key, value);
    return fetch(`http://127.0.0.1:${server.address().port}/api/verify/${path}`, { method: "POST", body });
  };
  const empresa = await (await post("empresa", { value: "XX.XXX.XXX/0001-14", method: "cnpj" })).json();
  assert.equal(empresa.status, "irregular_source");
  assert.equal(empresa.demonstrative, true);
  const pix = await (await post("pix", { value: "pix@padaria-aurora.invalid", method: "colar", empresa: "Livraria Estrela Fictícia" })).json();
  assert.equal(pix.status, "inconclusive");
  const phone = await (await post("telefone", { value: "(00) 90000-0002", method: "+55" })).json();
  assert.equal(phone.status, "high_risk");
  assert.ok(phone.nextSteps.length);
});

test("Pix fora do laboratório: o campo empresa é aceito e descartado, sem mudar o resultado", async (context) => {
  const server = createVerificationServer(async () => ({}), async () => ({}), { labMode: false });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const post = (fields) => {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.set(key, value);
    return fetch(`http://127.0.0.1:${server.address().port}/api/verify/pix`, { method: "POST", body });
  };
  const without = await (await post({ value: "pix@padaria-aurora.invalid", method: "colar" })).json();
  const response = await post({ value: "pix@padaria-aurora.invalid", method: "colar", empresa: "Oficina Horizonte Fictícia" });
  assert.equal(response.status, 200);
  const withField = await response.json();
  assert.equal(withField.status, without.status);
  assert.equal(withField.demonstrative, false);
  assert.doesNotMatch(JSON.stringify(withField), /Oficina Horizonte|cadastro de exemplo/);
});