import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import { analyzeBrCode, crc16, pixInput, pixKeyKind, verifyPix } from "./pix.mjs";
import { FORMAT_VALID_NOTICE } from "./resultado.mjs";

// Exemplo de BR Code estático do manual do Pix (chave aleatória fictícia).
const SAMPLE =
  "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D";

const tlv = (id, value) => `${id}${String([...value].length).padStart(2, "0")}${value}`;
function brCode(fields) {
  const body = fields.join("") + "6304";
  return body + crc16(body);
}

test("CRC-16/CCITT-FALSE confere com o vetor padrão e o exemplo do manual", () => {
  assert.equal(crc16("123456789"), "29B1");
  assert.equal(crc16(SAMPLE.slice(0, -4)), "1D3D");
});

test("BR Code válido fica format_valid com o texto fixo e o que foi conferido", () => {
  const result = verifyPix(SAMPLE);
  assert.equal(result.status, "format_valid");
  assert.ok(result.summary.startsWith(FORMAT_VALID_NOTICE));
  assert.ok(result.sources[0].checkedAt);
  assert.equal(result.demonstrative, false);
  assert.ok(result.evidence.includes("CRC-16 do código confere."));
  assert.ok(result.evidence.some((item) => /chave aleatória/.test(item)));
  assert.match(result.limitations[0], /não confirma o titular/);
  assert.equal(result.sources.length, 1);
});

test("código alterado acusa CRC divergente", () => {
  const altered = SAMPLE.replace("Fulano", "Golpes");
  const { valid, problems } = analyzeBrCode(altered);
  assert.equal(valid, false);
  assert.ok(problems.some((item) => /CRC não confere/.test(item)));
  assert.equal(verifyPix(altered).status, "inconclusive");
});

test("tamanho declarado maior que o conteúdo é rejeitado", () => {
  const { valid, problems } = analyzeBrCode("000201265800");
  assert.equal(valid, false);
  assert.match(problems[0], /tamanho declarado/);
});

test("CRC ausente ou fora do fim é problema de formato", () => {
  const { valid, problems } = analyzeBrCode(SAMPLE.slice(0, -8));
  assert.equal(valid, false);
  assert.ok(problems.some((item) => /CRC \(63\)/.test(item)));
});

test("código dinâmico cita o host de cobrança sem consultá-lo", () => {
  const code = brCode([
    tlv("00", "01"),
    tlv("01", "12"),
    tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("25", "pix.exemplo.com.br/qr/v2/abc")),
    tlv("52", "0000"),
    tlv("53", "986"),
    tlv("54", "10.50"),
    tlv("58", "BR"),
    tlv("59", "Loja Teste"),
    tlv("60", "SAO PAULO"),
  ]);
  const result = verifyPix(code);
  const text = result.evidence.join("\n");
  assert.match(text, /pix\.exemplo\.com\.br \(não consultado/);
  assert.match(text, /R\$ 10\.50/);
  assert.match(text, /uso único/);
  assert.equal(result.title, "Formato de código Pix válido");
});

test("moeda, país e conta Pix ausente geram problemas", () => {
  const code = brCode([tlv("00", "01"), tlv("53", "840"), tlv("58", "US")]);
  const { valid, problems } = analyzeBrCode(code);
  assert.equal(valid, false);
  assert.equal(problems.length, 3);
});

test("classifica formatos de chave Pix sem confirmar existência", () => {
  assert.equal(pixKeyKind("529.982.247-25"), undefined); // com máscara não é chave
  assert.equal(pixKeyKind("52998224725"), "CPF");
  assert.equal(pixKeyKind("52998224724"), undefined);
  assert.equal(pixKeyKind("11222333000181"), "CNPJ");
  assert.equal(pixKeyKind("pessoa@exemplo.com.br"), "e-mail");
  assert.equal(pixKeyKind("+5511987654321"), "telefone");
  assert.equal(pixKeyKind("123e4567-e12b-12d1-a456-426655440000"), "chave aleatória");
  assert.equal(pixKeyKind("qualquer coisa"), undefined);
  assert.equal(verifyPix("52998224725").title, "Formato de chave Pix reconhecido");
  assert.equal(verifyPix("qualquer coisa").title, "Formato não reconhecido");
});

test("formato válido gera format_valid, problema gera inconclusive, nunca verified", () => {
  const expected = { [SAMPLE]: "format_valid", [SAMPLE.slice(0, -1) + "0"]: "inconclusive", "52998224725": "format_valid", x: "inconclusive" };
  for (const [value, status] of Object.entries(expected)) {
    assert.equal(verifyPix(value).status, status, value.slice(0, 20));
  }
});

test("pixInput rejeita vazio e acima de 1.024 caracteres", () => {
  assert.equal(pixInput("  "), undefined);
  assert.equal(pixInput("a".repeat(1025)), undefined);
  assert.equal(pixInput(` ${SAMPLE} `), SAMPLE);
});

test("rota /api/verify/pix aceita os métodos do formulário e valida a entrada", async (context) => {
  const server = createVerificationServer(
    async () => ({}),
    async () => ({}),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/verify/pix`;
  const post = (value, method) => {
    const body = new FormData();
    body.set("value", value);
    body.set("method", method);
    return fetch(url, { method: "POST", body });
  };
  for (const method of ["colar", "camera", "imagem"]) {
    const response = await post(SAMPLE, method);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.type, "pix");
    assert.equal(body.status, "format_valid");
    assert.equal(typeof body.id, "string");
  }
  assert.equal((await post(SAMPLE, "cnpj")).status, 400);
  assert.equal((await post(" ", "colar")).status, 400);
});
