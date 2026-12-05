import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import { DDD_UF, phoneInput, verifyPhone } from "./telefone.mjs";

const br = (value) => verifyPhone(phoneInput(value, "+55"));

test("lista da Anatel tem os 67 DDDs vigentes e exclui códigos inexistentes", () => {
  assert.equal(Object.keys(DDD_UF).length, 67);
  for (const missing of ["10", "20", "23", "25", "26", "29", "30", "36", "39", "40", "50", "52", "56", "57", "58", "59", "60", "70", "72", "76", "78", "80", "90"])
    assert.equal(DDD_UF[missing], undefined, missing);
});

test("celular com DDD vigente fica format_valid com evidências de formato", () => {
  const result = br("(11) 98765-4321");
  assert.equal(result.type, "telefone");
  assert.equal(result.status, "format_valid");
  assert.ok(result.summary.startsWith("O formato está correto, mas isso não comprova"));
  assert.equal(result.demonstrative, false);
  const text = result.evidence.join("\n");
  assert.match(text, /\+5511987654321/);
  assert.match(text, /DDD 11 vigente \(SP\)/);
  assert.match(text, /celular/);
  assert.match(result.limitations[0], /não confirma quem usa o número/);
  assert.equal(result.sources.length, 1);
});

test("fixo de 8 dígitos é reconhecido", () => {
  const result = br("(61) 3333-4444");
  assert.equal(result.title, "Formato de telefone brasileiro válido");
  assert.match(result.evidence.join("\n"), /fixo/);
});

test("DDD inexistente e prefixos inválidos geram problemas", () => {
  assert.match(br("(23) 98765-4321").evidence.join("\n"), /DDD 23 não consta/);
  assert.match(br("(11) 88765-4321").evidence.join("\n"), /não começa por 9/);
  assert.match(br("(11) 8765-4321").evidence.join("\n"), /sem o nono dígito/);
  assert.match(br("1234").evidence.join("\n"), /DDD e 8 ou 9 dígitos/);
});

test("aceita +55 digitado e números não geográficos", () => {
  assert.match(br("+55 11 98765-4321").evidence.join("\n"), /DDD 11 vigente/);
  assert.match(br("0800 123 4567").evidence.join("\n"), /0800 \(chamada gratuita\)/);
});

test("fora do Brasil só confere o tamanho E.164", () => {
  const ok = verifyPhone(phoneInput("912 345 678", "+351"));
  assert.match(ok.evidence[0], /\+351912345678/);
  assert.equal(ok.status, "format_valid");
  assert.match(ok.sources[0].name, /E\.164/);
  assert.ok(ok.limitations.some((item) => /E\.164/.test(item)));
  const long = verifyPhone(phoneInput("1234567890123456", "+1"));
  assert.equal(long.title, "Número internacional com tamanho inválido");
  assert.equal(long.status, "inconclusive");
});

test("phoneInput rejeita país desconhecido, letras e entrada vazia", () => {
  assert.equal(phoneInput("11987654321", "+999"), undefined);
  assert.equal(phoneInput("11 9876 abcd", "+55"), undefined);
  assert.equal(phoneInput("  ", "+55"), undefined);
});

test("formato válido gera format_valid, problema gera inconclusive, nunca verified", () => {
  const expected = { "11987654321": "format_valid", "2398765432": "inconclusive", "08001234567": "format_valid", "1": "inconclusive" };
  for (const [value, status] of Object.entries(expected)) {
    assert.equal(verifyPhone(phoneInput(value, "+55")).status, status, value);
  }
});

test("rota /api/verify/telefone usa o país enviado em method", async (context) => {
  const server = createVerificationServer(async () => ({}), async () => ({}));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/verify/telefone`;
  const post = (value, method) => {
    const body = new FormData();
    body.set("value", value);
    body.set("method", method);
    return fetch(url, { method: "POST", body });
  };
  const ok = await post("(11) 98765-4321", "+55");
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).status, "format_valid");
  assert.equal((await post("(11) 98765-4321", "colar")).status, 400);
  assert.equal((await post("abc", "+55")).status, 400);
});
