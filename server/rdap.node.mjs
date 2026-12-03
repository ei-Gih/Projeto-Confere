import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createVerificationServer } from "./index.mjs";
import {
  createRdapLookup,
  linkHost,
  RdapBusyError,
  registrableBrDomain,
} from "./rdap.mjs";

// Respostas RDAP simuladas. Nenhum teste acessa a rede.
const rdapBody = (domain) => ({
  objectClassName: "domain",
  ldhName: domain,
  status: ["client transfer prohibited"],
  events: [
    { eventAction: "registration", eventDate: "2010-01-01T00:00:00Z" },
    { eventAction: "expiration", eventDate: "2031-01-01T00:00:00Z" },
  ],
  entities: [{ roles: ["registrar"], vcardArray: ["vcard", [["fn", {}, "text", "Registrador Teste"]]] }],
});

const okFetch = (domain) => async (url, options) => {
  assert.equal(url, `https://rdap.registro.br/domain/${domain}`);
  assert.equal(options.redirect, "error");
  assert.ok(options.signal instanceof AbortSignal);
  assert.equal(options.headers.Accept, "application/rdap+json");
  return Response.json(rdapBody(domain), { status: 200 });
};

function noNetworkLookup(fetchSource) {
  return createRdapLookup(fetchSource, { minIntervalMs: 0 });
}

// --- linkHost: entrada ---

test("linkHost aceita http/https e devolve host normalizado", () => {
  assert.equal(linkHost("https://WWW.Registro.br/caminho"), "www.registro.br");
  assert.equal(linkHost("http://loja.com.br"), "loja.com.br");
});

test("linkHost rejeita credenciais, IP literal, host sem ponto e valor longo", () => {
  assert.equal(linkHost("https://user:pass@exemplo.com.br"), undefined);
  assert.equal(linkHost("https://usuario@exemplo.com.br"), undefined);
  assert.equal(linkHost("http://192.168.0.1/x"), undefined);
  assert.equal(linkHost("http://[::1]/x"), undefined);
  assert.equal(linkHost("https://localhost/x"), undefined);
  assert.equal(linkHost(`https://exemplo.com.br/${"a".repeat(2100)}`), undefined);
});

test("linkHost rejeita esquemas que não são http/https", () => {
  assert.equal(linkHost("javascript:alert(1)"), undefined);
  assert.equal(linkHost("file:///etc/passwd"), undefined);
});

// --- registrableBrDomain ---

test("registrableBrDomain reduz ao domínio registrável .br", () => {
  assert.equal(registrableBrDomain("www.registro.br"), "registro.br");
  assert.equal(registrableBrDomain("loja.com.br"), "loja.com.br");
  assert.equal(registrableBrDomain("exemplo.com"), undefined);
});

// --- lookupDomain: host .br consulta a fonte ---

// Atualizado pelo back-end com a regra "format_valid" aprovada pelo usuário.
test("host .br registrado sem sinal de risco fica format_valid, não demonstrativo", async () => {
  const lookup = noNetworkLookup(okFetch("registro.br"));
  const result = await lookup("registro.br");
  assert.equal(result.type, "link");
  assert.equal(result.status, "format_valid");
  assert.equal(result.demonstrative, false);
  assert.ok(!Number.isNaN(Date.parse(result.analyzedAt)));
  assert.match(result.summary, /^O formato está correto, mas isso não comprova que o conteúdo é legítimo\. Confirme pelo canal oficial\./);
  assert.match(result.summary, /está registrado, mas isso não prova que o conteúdo é legítimo/);
  assert.equal(result.sources.length, 1);
  assert.equal(result.sources[0].name, "Registro.br — RDAP");
  assert.equal(result.sources[0].url, "https://rdap.registro.br/");
  assert.ok(!Number.isNaN(Date.parse(result.sources[0].checkedAt)));
});

test("domínio recente, expirado ou com status restritivo fica inconclusive", async () => {
  const recent = new Date(Date.now() - 5 * 86_400_000).toISOString();
  const cases = [
    { events: [{ eventAction: "registration", eventDate: recent }], status: ["active"] },
    { events: [{ eventAction: "registration", eventDate: "2010-01-01T00:00:00Z" }, { eventAction: "expiration", eventDate: "2020-01-01T00:00:00Z" }], status: ["active"] },
    { events: [{ eventAction: "registration", eventDate: "2010-01-01T00:00:00Z" }], status: ["on hold"] },
    { events: [], status: ["active"] },
  ];
  for (const extra of cases) {
    const lookup = noNetworkLookup(async () => Response.json({ ...rdapBody("registro.br"), ...extra }));
    const result = await lookup("registro.br");
    assert.equal(result.status, "inconclusive");
    assert.equal(result.title, "Registro do domínio com sinais de atenção");
  }
});

test("evidência traz dados públicos do domínio e nunca dados do titular", async () => {
  const lookup = noNetworkLookup(okFetch("registro.br"));
  const result = await lookup("registro.br");
  const text = result.evidence.join("\n");
  assert.match(text, /registro\.br/);
  assert.match(text, /2010/);
  assert.match(text, /2031/);
  assert.doesNotMatch(text, /titular|owner|cpf|e-mail/i);
});

// --- host fora de .br ---

test("host fora de .br sem sinal de risco fica format_valid e não chama a fonte", async () => {
  let calls = 0;
  const lookup = noNetworkLookup(async () => {
    calls++;
    throw new Error("não deveria chamar a fonte");
  });
  const result = await lookup("exemplo.com");
  assert.equal(calls, 0);
  assert.equal(result.status, "format_valid");
  assert.match(result.sources[0].name, /WHATWG/);
  assert.match(result.evidence.join("\n"), /fora de \.br: registro não consultado/);
  assert.match(result.summary, /não cobre/);
  const punycode = await lookup("xn--exmplo-qva.com");
  assert.equal(punycode.status, "inconclusive");
  assert.match(punycode.evidence.join("\n"), /punycode/);
  assert.equal((await lookup("com.br")).status, "inconclusive");
  assert.equal(calls, 0);
});

// --- falhas da fonte ---

test("404 da fonte é inconclusive com fonte e informa não localizado", async () => {
  const lookup = noNetworkLookup(async () => new Response("", { status: 404 }));
  const result = await lookup("naoregistrado.com.br");
  assert.equal(result.status, "inconclusive");
  assert.equal(result.sources.length, 1);
  assert.match(result.summary + result.evidence.join(" "), /não localizado/);
});

test("status diferente de 200 e 404 lança erro de fonte", async () => {
  for (const status of [500, 503]) {
    const lookup = noNetworkLookup(async () => new Response("", { status }));
    await assert.rejects(() => lookup("registro.br"));
  }
});

test("resposta malformada (JSON inválido) lança erro de fonte", async () => {
  const lookup = noNetworkLookup(
    async () => new Response("{não é json", { status: 200 }),
  );
  await assert.rejects(() => lookup("registro.br"));
});

test("ldhName diferente do domínio consultado lança erro", async () => {
  const lookup = noNetworkLookup(async () =>
    Response.json(rdapBody("outro.com.br"), { status: 200 }),
  );
  await assert.rejects(() => lookup("registro.br"));
});

test("corpo acima de 256 KiB lança erro", async () => {
  const big = JSON.stringify({ ...rdapBody("registro.br"), padding: "x".repeat(300 * 1024) });
  const lookup = noNetworkLookup(async () => new Response(big, { status: 200 }));
  await assert.rejects(() => lookup("registro.br"));
});

test("redirect é bloqueado: a opção redirect é 'error'", async () => {
  let seen;
  const lookup = noNetworkLookup(async (url, options) => {
    seen = options.redirect;
    throw new TypeError("redirect bloqueado");
  });
  await assert.rejects(() => lookup("registro.br"));
  assert.equal(seen, "error");
});

test("timeout: a requisição é cancelada e o erro propaga", async () => {
  const lookup = noNetworkLookup(
    (_url, options) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError")),
        );
      }),
  );
  // O timeout fixo é 5 s no adaptador; o teste usa o sinal de cancelamento.
  const started = Date.now();
  const pending = lookup("registro.br");
  await assert.rejects(pending);
  assert.ok(Date.now() - started < 6000);
});

// --- invariante: nunca verified nem high_risk ---

test("nenhum caminho produz status verified ou high_risk", async () => {
  const cases = [
    noNetworkLookup(okFetch("registro.br")),
    noNetworkLookup(async () => new Response("", { status: 404 })),
  ];
  for (const lookup of cases) {
    const r = await lookup("registro.br");
    assert.notEqual(r.status, "verified");
    assert.notEqual(r.status, "high_risk");
  }
  const outside = noNetworkLookup(okFetch("x"));
  const r = await outside("exemplo.com");
  assert.notEqual(r.status, "verified");
  assert.notEqual(r.status, "high_risk");
});

// --- cabeçalhos, espaçamento e rota (adicionados pelo back-end) ---

test("envia somente Accept e o User-Agent fixo do Confere", async () => {
  let sent;
  const lookup = noNetworkLookup(async (_url, options) => {
    sent = new Headers(options.headers);
    return Response.json(rdapBody("registro.br"));
  });
  await lookup("www.registro.br");
  assert.equal(
    sent.get("user-agent"),
    "Confere/0.2.0 (verificação de domínio; sem dados pessoais)",
  );
  assert.deepEqual([...sent.keys()].sort(), ["accept", "user-agent"]);
});

test("espaça as consultas, reaproveita o cache e recusa fila longa", async () => {
  let clock = 0;
  const waits = [];
  let calls = 0;
  const lookup = createRdapLookup(
    async (url) => {
      calls++;
      return Response.json(rdapBody(url.split("/").at(-1)));
    },
    {
      minIntervalMs: 1000,
      maxWaitMs: 1500,
      now: () => clock,
      sleep: async (ms) => waits.push(ms),
    },
  );
  await lookup("a.com.br");
  await lookup("a.com.br");
  assert.equal(calls, 1);
  await lookup("b.com.br");
  assert.deepEqual(waits, [1000]);
  await assert.rejects(lookup("c.com.br"), RdapBusyError);
});

test("rota /api/verify/link valida a URL e converte falha da fonte em 502", async (context) => {
  const hosts = [];
  const server = createVerificationServer(
    async () => {
      throw new Error("CNPJ não usado");
    },
    async (host) => {
      hosts.push(host);
      if (host === "falha.com.br") throw new Error("Erro simulado");
      return { type: "link", status: "inconclusive" };
    },
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/verify/link`;
  const post = (value, method = "url") => {
    const body = new FormData();
    body.set("value", value);
    body.set("method", method);
    return fetch(url, { method: "POST", body });
  };

  // Desde a conferência de links, IP e credenciais viram sinais de risco (high_risk), sem consultar a fonte.
  assert.equal((await (await post("http://10.0.0.1/")).json()).status, "inconclusive"); // IP isolado: cautela
  assert.equal((await (await post("https://a:b@site.com.br")).json()).status, "high_risk");
  assert.equal((await post("ftp://site.com.br")).status, 400);
  assert.equal((await post("https://site.com.br", "cnpj")).status, 400);
  const ok = await post("https://Www.Site.com.br/x?y=1", "colar");
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).status, "inconclusive");
  assert.equal((await post("https://falha.com.br")).status, 502);
  assert.deepEqual(hosts, ["www.site.com.br", "falha.com.br"]);
});
