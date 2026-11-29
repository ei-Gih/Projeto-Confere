import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { normalizeCnpj } from "../src/utils/cnpj.ts";
import { createCnpjLookup } from "./brasilapi.mjs";

const MAX_REQUEST_BYTES = 4096;
const WINDOW_MS = 60_000;

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify(body));
}

export function createVerificationServer(lookupCnpj = createCnpjLookup()) {
  let windowStart = Date.now();
  let requests = 0;

  return createServer(
    { requestTimeout: 10_000, headersTimeout: 5000 },
    async (request, response) => {
      if (request.url !== "/api/verify/empresa") {
        return send(response, 404, { error: "Verificação indisponível." });
      }
      if (request.method !== "POST") {
        return send(response, 405, { error: "Use POST." }, { allow: "POST" });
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
      if (Number(request.headers["content-length"]) > MAX_REQUEST_BYTES)
        return tooLarge();

      let cnpj;
      try {
        const chunks = [];
        let size = 0;
        for await (const chunk of request.iterator({
          destroyOnReturn: false,
        })) {
          size += chunk.length;
          if (size > MAX_REQUEST_BYTES) return tooLarge();
          chunks.push(chunk);
        }
        const form = await new Response(Buffer.concat(chunks, size), {
          headers: { "content-type": contentType },
        }).formData();
        const value = form.get("value");
        if (
          [...form].length === 2 &&
          form.get("method") === "cnpj" &&
          typeof value === "string"
        )
          cnpj = normalizeCnpj(value);
      } catch {
        return send(response, 400, { error: "Requisição inválida." });
      }
      if (!cnpj)
        return send(response, 400, {
          error: "Informe somente um CNPJ válido.",
        });

      try {
        const result = await lookupCnpj(cnpj);
        send(response, 200, { id: randomUUID(), ...result });
      } catch {
        send(response, 502, { error: "A fonte cadastral está indisponível." });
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
  });
}
