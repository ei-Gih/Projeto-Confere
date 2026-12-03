import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { normalizeCnpj } from "../src/utils/cnpj.ts";
import { createCnpjLookup } from "./brasilapi.mjs";
import {
  authenticityFromEnv,
  authInput,
  ConfigurationError,
  createAuthenticityVerifier,
  ISSUABLE_TYPES,
} from "./autenticidade.mjs";
import { createMessageVerifier, messageInput } from "./mensagem.mjs";
import { labModeFromEnv, labResult, loadScenarios, scenarioList, scenarioResult } from "./laboratorio.mjs";

const LAB_ROUTES = { "/api/laboratorio/cenarios": "GET", "/api/laboratorio/cenario": "POST" };
const MAX_LAB_BODY = 1024;
import { guidanceFor } from "./orientacao.mjs";
import { enforceEvidence } from "./resultado.mjs";
import { pixInput, verifyPix } from "./pix.mjs";
import { applyNameComparison, companyNameInput } from "./empresa-nome.mjs";
import { createLinkVerifier, linkInput } from "./links.mjs";
import { createRdapLookup, RdapBusyError } from "./rdap.mjs";
import { phoneInput, verifyPhone } from "./telefone.mjs";

const MAX_REQUEST_BYTES = 4096;
// Cada rota aceita só seus métodos e converte o valor; o resto é rejeitado.
// "colar" é o method que o formulário de link envia hoje.
const ROUTES = {
  "/api/verify/empresa": {
    methods: ["cnpj"],
    optional: ["nome"], // nome informado pelo usuário, para comparar com o cadastro
    parse: (value, _method, extras) => {
      const cnpj = normalizeCnpj(value);
      const nome = companyNameInput(extras.nome);
      return cnpj && nome !== null ? { cnpj, nome } : undefined;
    },
    invalid: "Informe somente um CNPJ válido.",
    failure: "A fonte cadastral está indisponível.",
  },
  "/api/verify/link": {
    methods: ["url", "colar"],
    parse: linkInput,
    invalid: "Informe um endereço http ou https com domínio.",
    failure: "A fonte de registro de domínios está indisponível.",
  },
  "/api/verify/pix": {
    methods: ["colar", "camera", "imagem"],
    optional: ["empresa"], // usado só pela base fictícia do laboratório
    labOnly: ["empresa"], // fora do laboratório é aceito e descartado (o Front deve ocultá-lo)
    parse: pixInput,
    invalid: "Informe um código Pix ou uma chave com até 1.024 caracteres.",
    failure: "Não foi possível conferir o formato agora.",
  },
  "/api/verify/telefone": {
    methods: ["+55", "+351", "+1", "+54"], // o formulário envia o país em method
    parse: phoneInput,
    invalid: "Informe um telefone com o código do país.",
    failure: "Não foi possível conferir o formato agora.",
  },
  "/api/verify/mensagem": {
    methods: ["colar"],
    parse: messageInput,
    invalid: "Cole uma mensagem com até 10.000 caracteres.",
    failure: "Não foi possível conferir a mensagem agora.",
    maxBytes: 48 * 1024, // 10.000 caracteres em UTF-8 + multipart
  },
  "/api/verify/autenticidade": {
    methods: ["colar"],
    parse: authInput,
    invalid: "Informe um código do Confere, um domínio, um e-mail ou seletor._domainkey.dominio.",
    failure: "A consulta de DNS está indisponível.",
  },
  "/api/issue/autenticidade": {
    issue: true,
    methods: ISSUABLE_TYPES, // tipo do código em method; value = "emitir"
    parse: (value, method) => (value === "emitir" ? method : undefined),
    invalid: "Envie value=emitir e o tipo do código em method.",
    failure: "Não foi possível emitir o código.",
  },
};
const WINDOW_MS = 60_000;

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify(body));
}

export function createVerificationServer(
  lookupCnpj = createCnpjLookup(),
  lookupDomain = createRdapLookup(),
  {
    authenticity = authenticityFromEnv(),
    resolveTxt,
    labMode = labModeFromEnv(),
    ...handlers
  } = {},
) {
  let windowStart = Date.now();
  let requests = 0;
  const issuer = authenticity.issuer;
  // handlers permite substituir verificações nos testes, por rota.
  const lookups = {
    "/api/verify/empresa": async ({ cnpj, nome }) => applyNameComparison(await lookupCnpj(cnpj), nome),
    "/api/verify/link": createLinkVerifier(lookupDomain),
    "/api/verify/pix": verifyPix,
    "/api/verify/telefone": verifyPhone,
    "/api/verify/mensagem": createMessageVerifier(lookupDomain),
    "/api/verify/autenticidade": createAuthenticityVerifier({
      publicKey: authenticity.publicKey,
      ...(resolveTxt ? { resolveTxt } : {}),
    }),
    "/api/issue/autenticidade": (type) => issuer.issue(type),
    ...handlers,
  };
  // Catálogo de cenários simulados: carregado e validado só com o modo ligado.
  const catalog = labMode ? loadScenarios() : undefined;

  async function handleLab(request, response) {
    if (request.method === "GET") return send(response, 200, scenarioList(catalog));
    if (!/^application\/json\s*(;|$)/i.test(request.headers["content-type"] || ""))
      return send(response, 415, { error: "Use application/json." });
    if (Number(request.headers["content-length"]) > MAX_LAB_BODY)
      return send(response, 413, { error: "Requisição muito grande." }, { connection: "close" });
    let body;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > MAX_LAB_BODY)
          return send(response, 413, { error: "Requisição muito grande." }, { connection: "close" });
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks, size).toString("utf8"));
    } catch {
      return send(response, 400, { error: "Requisição inválida." });
    }
    const result =
      body && typeof body.type === "string" && typeof body.situacao === "string"
        ? scenarioResult(catalog, body.type, body.situacao)
        : undefined;
    if (!result) return send(response, 400, { error: "Escolha uma modalidade e uma situação do catálogo." });
    return send(response, 200, { id: randomUUID(), ...guidanceFor(result.type), ...result });
  }

  return createServer(
    { requestTimeout: 10_000, headersTimeout: 5000 },
    async (request, response) => {
      const route = ROUTES[request.url];
      // Rotas do laboratório só existem com o modo ligado; senão, 404.
      const labMethod = labMode ? LAB_ROUTES[request.url] : undefined;
      if (!route && !labMethod) {
        return send(response, 404, { error: "Verificação indisponível." });
      }
      const allowed = labMethod ?? "POST";
      if (request.method !== allowed) {
        return send(response, 405, { error: `Use ${allowed}.` }, { allow: allowed });
      }
      if (route?.issue && !issuer) {
        // Emissão desativada sem chave e token.
        return send(response, 404, { error: "Verificação indisponível." });
      }
      if (
        request.headers.origin &&
        !["http", "https"].some(
          (protocol) =>
            request.headers.origin === `${protocol}://${request.headers.host}`,
        )
      ) {
        return send(response, 403, { error: "Origem não autorizada." });
      }

      const now = Date.now();
      if (now - windowStart >= WINDOW_MS) {
        windowStart = now;
        requests = 0;
      }
      if (++requests > 30) {
        return send(
          response,
          429,
          { error: "Limite de consultas atingido." },
          {
            "retry-after": String(
              Math.ceil((WINDOW_MS - (now - windowStart)) / 1000),
            ),
          },
        );
      }
      if (labMethod) return handleLab(request, response);
      if (route.issue) {
        // Conta no limite antes do token (M2). Nunca acessível pelo navegador:
        // recusa Origin e qualquer Sec-Fetch-Site, que só navegadores enviam (B1).
        if (request.headers.origin || request.headers["sec-fetch-site"])
          return send(response, 403, { error: "Origem não autorizada." });
        if (!issuer.authorized(request.headers.authorization))
          return send(response, 401, { error: "Não autorizado." }, { "www-authenticate": "Bearer" });
      }

      const contentType = request.headers["content-type"] || "";
      if (!/^multipart\/form-data\s*;/i.test(contentType)) {
        return send(response, 415, { error: "Use multipart/form-data." });
      }
      const tooLarge = () =>
        send(
          response,
          413,
          { error: "Requisição muito grande." },
          {
            connection: "close",
          },
        );
      const maxBytes = route.maxBytes ?? MAX_REQUEST_BYTES;
      if (Number(request.headers["content-length"]) > maxBytes)
        return tooLarge();

      let input;
      let lab;
      try {
        const chunks = [];
        let size = 0;
        for await (const chunk of request.iterator({
          destroyOnReturn: false,
        })) {
          size += chunk.length;
          if (size > maxBytes) return tooLarge();
          chunks.push(chunk);
        }
        const form = await new Response(Buffer.concat(chunks, size), {
          headers: { "content-type": contentType },
        }).formData();
        const value = form.get("value");
        // Só value, method e os campos opcionais da rota, cada um uma vez e como texto.
        const allowed = new Set(["value", "method", ...(route.optional ?? [])]);
        const keys = [...form.keys()];
        // Campos só do laboratório (ex.: "empresa" do Pix) são descartados fora do modo laboratório.
        const extras = Object.fromEntries(
          (route.optional ?? [])
            .filter((key) => labMode || !(route.labOnly ?? []).includes(key))
            .map((key) => [key, form.get(key) ?? undefined]),
        );
        if (
          keys.every((key) => allowed.has(key)) &&
          new Set(keys).size === keys.length &&
          keys.includes("method") &&
          [...form.values()].every((item) => typeof item === "string") &&
          route.methods.includes(form.get("method")) &&
          typeof value === "string"
        ) {
          lab = labResult(labMode, request.url, value, extras);
          if (!lab) input = route.parse(value, form.get("method"), extras);
        }
      } catch {
        return send(response, 400, { error: "Requisição inválida." });
      }
      if (lab)
        return send(response, 200, { id: randomUUID(), ...guidanceFor(lab.type), ...lab });
      if (!input) return send(response, 400, { error: route.invalid });

      try {
        const raw = await lookups[request.url](input);
        // M1: status conclusivo exige evidência e fonte datada.
        const result = route.issue ? raw : enforceEvidence(raw);
        // Camada de orientação: acrescenta, sem alterar o status.
        const guidance = route.issue ? {} : guidanceFor(result?.type);
        send(response, 200, { id: randomUUID(), ...guidance, ...result });
      } catch (error) {
        if (error instanceof ConfigurationError)
          return send(response, 503, { error: "Verificação de código não configurada neste servidor." });
        if (error instanceof RdapBusyError)
          return send(
            response,
            429,
            { error: "Muitas consultas seguidas. Tente em instantes." },
            { "retry-after": String(Math.ceil(error.retryAfterMs / 1000)) },
          );
        send(response, 502, { error: route.failure });
      }
    },
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  createVerificationServer().listen(8787, "127.0.0.1", () => {
    console.log("API do Confere em http://127.0.0.1:8787");
    if (labModeFromEnv())
      console.log("ATENÇÃO: modo laboratório ativo (CONFERE_LAB=1). Não use em produção.");
  });
}
