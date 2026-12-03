// Regressão de links com hífen e nome internacionalizado (IDN) sem imitação. Sem rede.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createLinkVerifier, linkInput, loadOfficialDomains } from "./links.mjs";

const noNetwork = async () => {
  throw new Error("não deveria consultar a fonte");
};
const verify = createLinkVerifier(noNetwork, loadOfficialDomains());
// Para .br fora da lista, o verificador consulta a fonte: aqui a fonte simulada responde sem rede.
const verifyWithSource = createLinkVerifier(async () => ({ status: "format_valid", evidence: [], sources: [] }), loadOfficialDomains());

test("hífen comum (dois hífens) não vira high_risk", async () => {
  const result = await verifyWithSource(linkInput("https://loja-da-ana.com.br"));
  assert.notEqual(result.status, "high_risk", JSON.stringify(result.evidence));
});

test("nome com acento sem imitação de marca não vira high_risk por si só", async () => {
  const result = await verify(linkInput("https://café-do-centro.com.br"));
  assert.notEqual(result.status, "high_risk", JSON.stringify(result.evidence));
});
