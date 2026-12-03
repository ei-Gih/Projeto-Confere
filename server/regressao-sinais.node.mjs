// Regressão de falsos positivos (mensagens legítimas que não devem ser high_risk)
// e de verdadeiros positivos (golpe clássico com link imitador). Sem rede.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createMessageVerifier } from "./mensagem.mjs";

const verify = createMessageVerifier(async () => ({ status: "format_valid", sources: [], evidence: [] }));

const LEGITIMAS = {
  "SMS de código legítimo": "Seu código de verificação é 482910. Não compartilhe este código com ninguém.",
  "Esqueci a senha (aviso do próprio site)": "Recebemos seu pedido para redefinir a senha. Se não foi você, ignore esta mensagem.",
  "Boleto disponível na área do cliente": "Seu boleto já está disponível na área do cliente. Vencimento em 10/12.",
};

for (const [nome, texto] of Object.entries(LEGITIMAS)) {
  test(`falso positivo evitado: ${nome} não é high_risk`, async () => {
    const result = await verify(texto);
    assert.notEqual(result.status, "high_risk", `${nome}: ${JSON.stringify(result.evidence)}`);
  });
}

test("golpe clássico com link imitador é high_risk", async () => {
  const texto =
    "URGENTE: sua conta será bloqueada hoje. Confirme sua senha em https://mercado-livre-ofertas.example e pague R$ 19,90 para liberar.";
  const result = await verify(texto);
  assert.equal(result.status, "high_risk");
  assert.match(result.evidence.join("\n"), /Urgência|senha ou código|Pagamento para liberar|Ameaça de bloqueio/);
});
