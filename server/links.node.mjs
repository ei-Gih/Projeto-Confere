// Conferência de links contra a lista local de domínios oficiais. Sem rede.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compareHost, createLinkVerifier, editDistance, linkInput, loadOfficialDomains, skeleton } from "./links.mjs";

const list = loadOfficialDomains();
const noNetwork = async () => {
  throw new Error("não deveria consultar a fonte");
};
const verify = createLinkVerifier(noNetwork, list);
const check = (url) => verify(linkInput(url));

test("lista local é versionada, rotulada como exemplo e sem duplicados", () => {
  assert.equal(list.versao, 1);
  assert.match(list.aviso, /EXEMPLO/);
  assert.match(list.aviso, /Não é a lista oficial/);
  const domains = list.entries.map((entry) => entry.domain);
  assert.equal(new Set(domains).size, domains.length);
});

test("utilitários: distância de edição e esqueleto de caracteres semelhantes", () => {
  assert.equal(editDistance("mercadolivre", "mercadolivre"), 0);
  assert.equal(editDistance("mercadolivre", "mercadolibre"), 1);
  assert.equal(skeleton("rnercado-1ivre"), skeleton("mercadolivre"));
  assert.equal(skeleton("nubаnk"), "nubank"); // "а" cirílico
});

test("domínio igual à lista → format_valid (a lista de exemplo nunca gera verde)", async () => {
  const result = await check("https://mercadolivre.com.br/oferta/123");
  assert.equal(result.status, "format_valid");
  assert.equal(result.title, "Domínio consta na lista de exemplo");
  assert.match(result.summary, /não é a lista oficial/);
  assert.match(result.evidence.join("\n"), /domínio igual a mercadolivre\.com\.br \(Mercado Livre\)/);
  assert.match(result.sources[0].name, /^Lista local de domínios oficiais do Confere \(exemplo, versão 1/);
  assert.ok(!Number.isNaN(Date.parse(result.sources[0].checkedAt)));
  assert.match(result.limitations[0], /não é a lista oficial/);
});

test("subdomínio legítimo → format_valid com a comparação explicada", async () => {
  const result = await check("https://www.correios.com.br/rastreio");
  assert.equal(result.status, "format_valid");
  assert.match(result.evidence.join("\n"), /subdomínio de correios\.com\.br/);
  assert.equal((await check("https://servicos.receita.gov.br")).status, "format_valid");
});
test("domínios parecidos → high_risk com a explicação da comparação", async () => {
  const cases = {
    "https://mercadolivre.com": /mesmo nome do domínio oficial/,
    "https://mercado-livre.com.br": /mesmo nome do domínio oficial/,
    "https://mercadolivrre.com.br": /difere do domínio oficial em 1 caractere/,
    "https://rnercadolivre.com.br": /mesmo nome|difere/,
    "https://ofertas-mercadolivre.shop": /contém o nome da marca/,
    "https://mercadolivre.com.br.ofertas.shop": /contém o domínio oficial no início/,
    "https://gov.br.acesso.top": /contém o domínio oficial no início/,
    "https://nubank-seguro.com": /contém o nome da marca/,
  };
  for (const [url, reason] of Object.entries(cases)) {
    const result = await check(url);
    assert.equal(result.status, "high_risk", url);
    assert.match(result.evidence.join("\n"), reason, url);
    assert.match(result.summary, /não provam que o site é golpe/);
    assert.equal(result.sources.length, 2);
  }
});

test("IDN que imita marca → high_risk; IDN, acento ou punycode sem imitação → inconclusive", async () => {
  for (const url of ["https://nubаnk.com.br", "https://xn--nubnk-6ve.com.br"]) {
    const result = await check(url);
    assert.equal(result.status, "high_risk", url);
    assert.match(result.evidence.join("\n"), /Parecido com nubank\.com\.br/);
  }
  assert.equal(linkInput("https://nubаnk.com.br").nonAscii, true);
  const accent = await createLinkVerifier(noNetwork, list)(linkInput("https://padaria-são-joão.com.br"));
  assert.equal(accent.status, "inconclusive");
  assert.match(accent.evidence.join("\n"), /não ASCII ou punycode/);
});

test("hífens ou IP isolados → inconclusive; credenciais na URL → high_risk", async () => {
  const hyphens = await check("https://atualize-sua-conta-agora.com");
  assert.equal(hyphens.status, "inconclusive");
  assert.match(hyphens.evidence.join("\n"), /3 hífens; isso sozinho não indica imitação/);
  const credentials = await check("https://mercadolivre.com.br@golpe.example");
  assert.equal(credentials.status, "high_risk");
  const officialWithUser = await check("https://usuario@mercadolivre.com.br");
  assert.equal(officialWithUser.status, "high_risk");
  assert.match(officialWithUser.evidence.join("\n"), /usuário ou senha/);
  const ip = await check("http://192.168.0.10/login");
  assert.equal(ip.status, "inconclusive");
  assert.match(ip.evidence.join("\n"), /número IP/);
});
test("fora da lista e sem sinal → segue para o registro, nunca verified", async () => {
  const consulted = [];
  const delegated = createLinkVerifier(async (host) => {
    consulted.push(host);
    return { type: "link", status: "verified", evidence: ["x"], sources: [], limitations: [] };
  }, list);
  const result = await delegated(linkInput("https://padaria-exemplo.com.br"));
  assert.deepEqual(consulted, ["padaria-exemplo.com.br"]);
  assert.equal(result.status, "inconclusive"); // rebaixado: nunca verified fora da lista
  assert.match(result.evidence[0], /fora da lista local/);
  const formatValid = await createLinkVerifier(async () => ({ type: "link", status: "format_valid", evidence: [], sources: [] }), list)(linkInput("https://exemplo.org"));
  assert.equal(formatValid.status, "format_valid");
  assert.ok(formatValid.sources.some((item) => /Lista local/.test(item.name)));
});

test("domínios curtos não geram falso alarme por palavras comuns", () => {
  assert.deepEqual(compareHost(linkInput("https://bbc.com"), list).lookalikes, []);
  assert.deepEqual(compareHost(linkInput("https://governo.example"), list).lookalikes, []);
  assert.deepEqual(compareHost(linkInput("https://falha.com.br"), list).lookalikes, []); // não é "caixa"
  assert.equal(compareHost(linkInput("https://caixaa.com.br"), list).lookalikes.length, 1);
});

test("linkInput recusa entradas inválidas", () => {
  for (const value of ["", "ftp://site.com", "javascript:alert(1)", "https://semponto", `https://a.com/${"x".repeat(2100)}`])
    assert.equal(linkInput(value), undefined, value);
});
