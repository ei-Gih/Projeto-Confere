import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import { createMessageVerifier, extractItems, messageInput } from "./mensagem.mjs";

const SAMPLE_PIX =
  "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D";
const MESSAGE = `Olá! Seu pacote foi retido. Pague a taxa em https://www.correios-taxa.com.br/pagar?id=1.
Ou use o Pix: ${SAMPLE_PIX}
Dúvidas: (11) 98765-4321 ou 0800 123 4567. Chave: pagamentos@exemplo.com.br
CPF do responsável 529.982.247-25. Veja também http://site-falso.com e https://192.168.0.1/login`;

test("extrai links, código Pix, e-mail, CPF e telefones sem confundir o BR Code", () => {
  const items = extractItems(MESSAGE);
  assert.deepEqual(items.urls, [
    "https://www.correios-taxa.com.br/pagar?id=1",
    "http://site-falso.com",
    "https://192.168.0.1/login",
  ]);
  assert.deepEqual(items.brCodes, [SAMPLE_PIX]);
  assert.deepEqual(items.emails, ["pagamentos@exemplo.com.br"]);
  assert.deepEqual(items.cpfs, ["529.982.247-25"]);
  assert.deepEqual(items.phones, ["(11) 98765-4321", "0800 123 4567"]);
  assert.deepEqual(items.evps, []); // a chave do BR Code fica dentro do código
});

test("mensagem com sinais vira high_risk, com a lista de sinais e as checagens dos itens", async () => {
  const consulted = [];
  const verify = createMessageVerifier(async (host) => {
    consulted.push(host);
    return { status: "format_valid", sources: [], evidence: [], summary: "x" };
  });
  const result = await verify(MESSAGE);
  // correios-taxa.com.br imita correios.com.br e não vai ao RDAP; o IP também é sinal.
  assert.deepEqual(consulted, []);
  assert.equal(result.type, "mensagem");
  assert.equal(result.status, "high_risk");
  assert.equal(result.demonstrative, false);
  assert.match(result.summary, /não provam que a mensagem é golpe/);
  const text = result.evidence.join("\n");
  assert.match(text, /Sinal: Pedido de pagamento por Pix/);
  assert.match(text, /Sinal: Link com sinais de imitação ou risco \(trecho: "www\.correios-taxa\.com\.br"\)/);
  assert.match(text, /parecido com correios\.com\.br \(Correios\)/);
  assert.match(text, /número IP/);
  assert.match(text, /BR Code\) com estrutura e CRC válidos/);
  assert.match(text, /site-falso\.com: formato válido; domínio fora de \.br/);
  assert.match(text, /DDD 11 vigente/);
  assert.match(text, /0800 \(chamada gratuita\)/);
  assert.match(text, /\*\*\*\.\*\*\*\.\*\*\*-25 com dígitos verificadores válidos/);
  assert.doesNotMatch(text, /529\.982/); // CPF mascarado
  assert.ok(result.sources.every((item) => !Number.isNaN(Date.parse(item.checkedAt))));
  assert.match(result.sources[0].name, /cartilhas/);
  assert.ok(result.limitations.some((item) => /não foi gravado nem enviado/.test(item)));
  assert.ok(result.recommendations.length >= 2);
});

test("um sinal isolado vira inconclusive com cautela; nunca high_risk", async () => {
  const verify = createMessageVerifier(async () => ({ status: "format_valid", sources: [], evidence: [] }));
  const cases = {
    "Responda URGENTE, ainda hoje.": /Urgência/,
    "Informe a senha do aplicativo para confirmar.": /senha ou código/,
    "Pague R$ 19,90 para liberar sua conta.": /Pagamento para liberar/,
    "Seu CPF será bloqueado amanhã.": /Ameaça de bloqueio/,
    "Veja: https://bit.ly/abc123": /Link encurtado/,
    "Segue o boleto, pague até sexta.": /Pedido de pagamento por boleto/,
  };
  for (const [message, label] of Object.entries(cases)) {
    const result = await verify(message);
    assert.equal(result.status, "inconclusive", message);
    assert.equal(result.title, "Mensagem com um ponto de atenção");
    assert.match(result.evidence[0], label, message);
    assert.match(result.summary, /sozinho, não indica golpe/);
  }
});

test("sinal crítico ou 2+ sinais independentes → high_risk", async () => {
  const verify = createMessageVerifier(async () => ({ status: "format_valid", sources: [], evidence: [] }));
  const senhaPix = await verify("Confirme a senha e faça o Pix de R$ 50 para concluir.");
  assert.equal(senhaPix.status, "high_risk");
  assert.match(senhaPix.evidence[0], /Sinal crítico: pedido de senha/);
  const senhaEncurtado = await verify("Digite seu código em https://bit.ly/xyz");
  assert.equal(senhaEncurtado.status, "high_risk");
  const dois = await verify("URGENTE: seu CPF será bloqueado hoje.");
  assert.equal(dois.status, "high_risk");
  assert.match(dois.evidence[0], /2 sinais independentes/);
});

test("falsos positivos comuns não viram high_risk", async () => {
  const verify = createMessageVerifier(async () => ({ status: "format_valid", sources: [], evidence: [] }));
  for (const message of [
    "Seu código de verificação é 482913. Não compartilhe este código com ninguém.",
    "Esqueceu a senha? Toque em Redefinir senha no aplicativo.",
    "Seu boleto de dezembro já está disponível no aplicativo.",
  ]) {
    const result = await verify(message);
    assert.notEqual(result.status, "high_risk", message);
  }
});
test("marcador explícito de IA é informado; estilo de texto não é usado", async () => {
  const verify = createMessageVerifier(async () => ({}));
  const marked = await verify("X-AI-Generated: true\nOlá, tudo bem? Te ligo amanhã.");
  assert.match(marked.evidence.join("\n"), /marcador explícito de conteúdo gerado por IA/);
  assert.equal(marked.status, "inconclusive"); // marcador sozinho não é sinal de golpe
  const styled = await verify("Prezado cliente, conforme solicitado, segue a informação.");
  assert.doesNotMatch(styled.evidence.join("\n"), /IA/);
  assert.ok(styled.limitations.some((item) => /não deduz uso de inteligência artificial/.test(item)));
});
test("falha do RDAP não derruba a análise e limita a 3 domínios", async () => {
  let calls = 0;
  const verify = createMessageVerifier(async () => {
    calls++;
    throw new Error("Fonte indisponível");
  });
  const text = ["a", "b", "c", "d"].map((x) => `https://${x}.com.br`).join(" ");
  const result = await verify(text);
  assert.equal(calls, 3);
  assert.equal(result.status, "inconclusive");
  assert.match(result.evidence.join("\n"), /não respondeu/);
  assert.match(result.evidence.join("\n"), /limite de 3 domínios/);
});

test("mensagem com todos os itens corretos fica format_valid com o texto fixo", async () => {
  const verify = createMessageVerifier(async () => ({
    status: "format_valid",
    sources: [{ name: "Registro.br — RDAP", url: "https://rdap.registro.br/", checkedAt: new Date().toISOString() }],
    evidence: ["Endereço http/https com domínio, sem usuário, senha ou IP.", "Domínio consultado: loja.com.br.", "Registrado em 2010-01-01, segundo o RDAP."],
    summary: "x",
  }));
  const result = await verify(`Loja https://loja.com.br, telefone (11) 98765-4321, código: ${SAMPLE_PIX}`);
  assert.equal(result.status, "format_valid");
  assert.match(result.evidence[0], /Nenhum sinal de golpe/);
  assert.ok(result.summary.startsWith("O formato está correto, mas isso não comprova que o conteúdo é legítimo. Confirme pelo canal oficial."));
  assert.match(result.evidence.join("\n"), /Registrado em 2010-01-01/);
  assert.doesNotMatch(result.summary + result.evidence.join(" "), /confiáve/i);
  const broken = await verify("Ligue (23) 98765-4321");
  assert.equal(broken.status, "inconclusive");
});

test("mensagem sem itens fica inconclusiva e sem fontes", async () => {
  const result = await createMessageVerifier(async () => ({}))("Bom dia, tudo bem?");
  assert.equal(result.title, "Nenhum item verificável encontrado");
  assert.deepEqual(result.evidence, []);
  assert.deepEqual(result.sources, []);
});

test("messageInput aceita até 10.000 caracteres", () => {
  assert.equal(messageInput("a".repeat(10_001)), undefined);
  assert.equal(messageInput("ç".repeat(10_000)).length, 10_000);
  assert.equal(messageInput("  "), undefined);
});

test("rota /api/verify/mensagem aceita texto longo em UTF-8 e usa o RDAP injetado", async (context) => {
  const hosts = [];
  const server = createVerificationServer(async () => ({}), async (host) => {
    hosts.push(host);
    return { status: "inconclusive", sources: [], evidence: [], summary: "ok" };
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/verify/mensagem`;
  const post = (value) => {
    const body = new FormData();
    body.set("value", value);
    body.set("method", "colar");
    return fetch(url, { method: "POST", body });
  };
  const long = "ação ".repeat(1900) + " https://loja.com.br";
  const response = await post(long);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, "inconclusive");
  assert.deepEqual(hosts, ["loja.com.br"]);
  assert.equal((await post("x".repeat(10_001))).status, 400);
});
