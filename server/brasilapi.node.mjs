import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createCnpjLookup } from "./brasilapi.mjs";
import { createVerificationServer } from "./index.mjs";

// CNPJ de exemplo da documentação da BrasilAPI, com resposta simulada.
const cnpj = "19131243000197";
const company = {
  cnpj,
  razao_social: "Empresa de teste",
  situacao_cadastral: 2,
};

test("normaliza o cadastro ativo, limita o prazo e reaproveita consultas simultâneas", async () => {
  let requests = 0;
  const lookup = createCnpjLookup(async (url, options) => {
    requests++;
    assert.equal(url, `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`);
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({
      ...company,
      qsa: [{ privateField: "não retornar" }],
    });
  });
  const [result] = await Promise.all([lookup(cnpj), lookup(cnpj)]);
  await lookup(cnpj);
  assert.equal(requests, 1);
  assert.equal(result.status, "verified");
  assert.ok(result.evidence.length && result.sources.length);
  assert.equal(new Date(result.analyzedAt).toISOString(), result.analyzedAt);
  assert.ok(!JSON.stringify(result).includes("privateField"));
});

test("envia somente Accept e o User-Agent fixo do Confere", async () => {
  let sent;
  const lookup = createCnpjLookup(async (_url, options) => {
    sent = new Headers(options.headers);
    return Response.json(company);
  });
  await lookup(cnpj);
  assert.equal(
    sent.get("user-agent"),
    "Confere/0.2.0 (verificação de CNPJ; sem dados pessoais)",
  );
  assert.equal(sent.get("accept"), "application/json");
  assert.deepEqual([...sent.keys()].sort(), ["accept", "user-agent"]);
});

test("consulta novamente após expirar o cache", async () => {
  let requests = 0;
  const lookup = createCnpjLookup(async () => {
    requests++;
    return Response.json(company);
  }, 1);
  await lookup(cnpj);
  await new Promise((resolve) => setTimeout(resolve, 15));
  await lookup(cnpj);
  assert.equal(requests, 2);
});

test("CNPJ alfanumérico ativo na fonte fica inconclusivo com limitação explícita", async () => {
  // Caso observado no navegador: a fonte ecoou o identificador alfanumérico
  // com um cadastro ativo que não corresponde ao registro real.
  const alphanumeric = "00000000E08G12";
  const lookup = createCnpjLookup(async () =>
    Response.json({
      cnpj: alphanumeric,
      razao_social: "BANCO DO BRASIL SA",
      situacao_cadastral: 2,
      data_inicio_atividade: "2026-07-31",
    }),
  );
  const result = await lookup(alphanumeric);
  assert.equal(result.status, "inconclusive");
  assert.match(result.limitations[0], /não confirma CNPJ alfanumérico/);
  assert.match(result.limitations[0], /não deve ser usado como prova/);
});

for (const [code, source, label] of [[1, "NULA", "nulo"], [3, "SUSPENSA", "suspenso"], [4, "INAPTA", "inapto"], [8, "BAIXADA", "baixado"]]) {
  test(`situação ${code} (${source}) gera irregular_source com fonte, data e limitação`, async () => {
    const lookup = createCnpjLookup(async () =>
      Response.json({ ...company, situacao_cadastral: code, data_situacao_cadastral: "1999-03-10" }),
    );
    const result = await lookup(cnpj);
    assert.equal(result.status, "irregular_source");
    assert.equal(result.title, "Situação irregular na fonte");
    assert.equal(result.summary, `A fonte informa que este CNPJ está ${label} na base consultada.`);
    assert.ok(result.evidence.includes(`Situação cadastral na fonte: ${source}.`));
    assert.ok(result.evidence.includes("Data da situação cadastral na fonte: 1999-03-10."));
    assert.equal(result.limitations[0], "A situação cadastral não comprova intenção de fraude.");
    assert.ok(result.sources[0].name && !Number.isNaN(Date.parse(result.sources[0].checkedAt)));
    assert.doesNotMatch(JSON.stringify(result), /golpe|fraudulent|é fraude/i);
  });
}

test("CNPJ alfanumérico com situação irregular continua inconclusive", async () => {
  const alphanumeric = "00000000E08G12";
  const lookup = createCnpjLookup(async () =>
    Response.json({ cnpj: alphanumeric, razao_social: "X", situacao_cadastral: 8 }),
  );
  assert.equal((await lookup(alphanumeric)).status, "inconclusive");
});

test("CNPJ não encontrado continua inconclusive", async () => {
  const lookup = createCnpjLookup(async () => Response.json({ type: "not_found" }, { status: 404 }));
  assert.equal((await lookup(cnpj)).status, "inconclusive");
});

test("CNPJ numérico ativo com evidência continua verificado", async () => {
  const lookup = createCnpjLookup(async () => Response.json(company));
  const result = await lookup(cnpj);
  assert.equal(result.status, "verified");
  assert.ok(result.evidence.length && result.sources.length);
  assert.ok(!result.limitations.some((item) => /alfanumérico/.test(item)));
});

test("cadastro sem evidência de atividade fica inconclusivo", async () => {
  const lookup = createCnpjLookup(async () => Response.json({ cnpj }));
  assert.equal((await lookup(cnpj)).status, "inconclusive");
});

test("404 cadastral documentado fica inconclusivo e mantém a fonte", async () => {
  const lookup = createCnpjLookup(async () =>
    Response.json({ type: "not_found" }, { status: 404 }),
  );
  const result = await lookup(cnpj);
  assert.equal(result.status, "inconclusive");
  assert.equal(result.sources[0].name, "BrasilAPI — CNPJ");
});

test("falha da fonte não fica em cache", async () => {
  let requests = 0;
  const lookup = createCnpjLookup(async () => {
    if (++requests === 1) return new Response(null, { status: 503 });
    return Response.json(company);
  });
  await assert.rejects(lookup(cnpj), /Fonte indisponível/);
  assert.equal((await lookup(cnpj)).status, "verified");
});

test("rejeita resposta acima de 256 KiB durante a leitura", async () => {
  const lookup = createCnpjLookup(async () =>
    Response.json({ ...company, extra: "x".repeat(256 * 1024) }),
  );
  await assert.rejects(lookup(cnpj), /excede o limite/);
});

test("rejeita cadastro devolvido para outro CNPJ", async () => {
  const lookup = createCnpjLookup(async () =>
    Response.json({ ...company, cnpj: "11222333000181" }),
  );
  await assert.rejects(lookup(cnpj), /Resposta cadastral inválida/);
});

test("rota local aceita só CNPJ válido sem arquivo e converte falha da fonte em 502", async (context) => {
  const submitted = [];
  const server = createVerificationServer(async (value) => {
    submitted.push(value);
    throw new Error("Erro simulado");
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/verify/empresa`;

  function post(value, method = "cnpj", file) {
    const body = new FormData();
    body.set("value", value);
    body.set("method", method);
    if (file) body.set("file", file, "teste.txt");
    return fetch(url, { method: "POST", body });
  }

  assert.equal((await post("x".repeat(5000))).status, 413);
  assert.equal((await post("00000000000000")).status, 400);
  assert.equal((await post(cnpj, "nome")).status, 400);
  assert.equal((await post(cnpj, "cnpj", new Blob(["exemplo"]))).status, 400);
  assert.equal((await post("19.131.243/0001-97")).status, 502);
  assert.deepEqual(submitted, [cnpj]);
});
