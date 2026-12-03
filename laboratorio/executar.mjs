// Executa os casos de laboratorio/casos.json contra a API local via HTTP.
// Não grava nada em disco: só imprime a tabela no stdout.
//
// Uso (com a API no ar, na pasta do projeto):
//   node --experimental-strip-types laboratorio/executar.mjs
//   node --experimental-strip-types laboratorio/executar.mjs --sem-rede
//   node --experimental-strip-types laboratorio/executar.mjs --modalidade=link
//
// Variáveis de ambiente (opcionais):
//   LAB_API_URL          padrão http://127.0.0.1:8787
//   CONFERE_ISSUER_TOKEN usado só para pedir códigos de teste à API nos casos de autenticidade.
//                        Não é gravado. Sem ele, esses casos ficam PULADOS.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const API = (process.env.LAB_API_URL || "http://127.0.0.1:8787").replace(/\/$/, "");
const TOKEN = process.env.CONFERE_ISSUER_TOKEN || "";
const args = process.argv.slice(2);
const semRede = args.includes("--sem-rede");
const filtro = args.find((arg) => arg.startsWith("--modalidade="))?.split("=")[1];

const { casos } = JSON.parse(readFileSync(join(here, "casos.json"), "utf8"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Caso que não pode rodar por configuração ausente: vira PULADO, nunca FALHOU.
class Pulado extends Error {}
const MOTIVO_SEM_CHAVE =
  "servidor sem chave configurada (veja LEIA-ME.md, seção Autenticidade)";

// A API limita 30 consultas por minuto: espera o retry-after e tenta de novo.
async function enviar(rota, method, value, headers = {}, extras = {}) {
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    const form = new FormData();
    form.append("value", value);
    form.append("method", method);
    for (const [campo, valor] of Object.entries(extras)) form.append(campo, valor);
    let res;
    try {
      res = await fetch(API + rota, { method: "POST", body: form, redirect: "error", headers });
    } catch {
      return { http: 0, erro: `API indisponível em ${API}` };
    }
    if (res.status === 429) {
      const espera = Number(res.headers.get("retry-after") || 5);
      await sleep((espera + 1) * 1000);
      continue;
    }
    const texto = await res.text();
    let json = null;
    try {
      json = JSON.parse(texto);
    } catch {
      json = null;
    }
    return { http: res.status, json, texto };
  }
  return { http: 429, json: null, texto: "limite de consultas persistente" };
}

// Pede um código ao servidor (exige CONFERE_ISSUER_TOKEN) e, se pedido, altera a assinatura.
async function codigoDeTeste(variante) {
  const emitido = await enviar("/api/issue/autenticidade", "comunicacao", "emitir", {
    authorization: `Bearer ${TOKEN}`,
  });
  const code = emitido.json?.code;
  if (!code && (emitido.http === 404 || emitido.http === 401 || emitido.http === 503))
    throw new Pulado(
      emitido.http === 401
        ? "CONFERE_ISSUER_TOKEN do executar não confere com o do servidor (veja LEIA-ME.md)"
        : MOTIVO_SEM_CHAVE,
    );
  if (!code) throw new Error(`não foi possível emitir código de teste (HTTP ${emitido.http})`);
  if (variante === "emitido") return code;
  // Troca um caractere do meio da assinatura: os bytes mudam e a assinatura deixa de conferir.
  const partes = code.split(".");
  const sig = partes[2];
  const i = Math.floor(sig.length / 2);
  partes[2] = sig.slice(0, i) + (sig[i] === "A" ? "B" : "A") + sig.slice(i + 1);
  return partes.join(".");
}

async function resolverEntrada(caso) {
  const entrada = caso.entrada;
  if (typeof entrada === "string") return entrada;
  if (entrada.arquivo) return readFileSync(join(here, entrada.arquivo), "utf8").trim();
  if (entrada.gerar === "autenticidade") return codigoDeTeste(entrada.variante);
  throw new Error("entrada desconhecida");
}

function avaliar(caso, resp) {
  if (resp.erro) return { passou: false, motivo: resp.erro };
  const textoBusca = (resp.texto ?? "").toLowerCase();
  if (String(caso.statusEsperado).startsWith("http:")) {
    const esperado = Number(caso.statusEsperado.slice(5));
    if (resp.http !== esperado) return { passou: false, motivo: `HTTP ${resp.http}, esperado ${esperado}` };
    if (caso.trechoEsperado && !textoBusca.includes(caso.trechoEsperado.toLowerCase()))
      return { passou: false, motivo: `mensagem sem "${caso.trechoEsperado}" (veio: ${resp.json?.error ?? "—"})` };
    return { passou: true, motivo: "ok" };
  }
  if (resp.http !== 200) return { passou: false, motivo: `HTTP ${resp.http}, esperado 200` };
  if (resp.json?.status !== caso.statusEsperado)
    return { passou: false, motivo: `status ${resp.json?.status}, esperado ${caso.statusEsperado}` };
  if (caso.trechoEsperado && !textoBusca.includes(caso.trechoEsperado.toLowerCase()))
    return { passou: false, motivo: `sem o trecho "${caso.trechoEsperado}"` };
  return { passou: true, motivo: "ok" };
}

const linhas = [];
for (const caso of casos) {
  if (filtro && caso.modalidade !== filtro) continue;
  const base = { id: caso.id, modalidade: caso.modalidade, esperado: caso.statusEsperado };
  if (caso.manual) {
    linhas.push({ ...base, situacao: "MANUAL", motivo: "execução no navegador (ver LEIA-ME.md)" });
    continue;
  }
  // Modo laboratório (EXEMPLO FICTÍCIO): o executar só roda o caso do modo que está ativo.
  const labLigado = process.env.CONFERE_LAB === "1";
  if (caso.modoLab === "ligado" && !labLigado) {
    linhas.push({ ...base, situacao: "PULADO", motivo: "precisa de CONFERE_LAB=1 (modo laboratório, só apresentação)" });
    continue;
  }
  if (caso.modoLab === "desligado" && labLigado) {
    linhas.push({ ...base, situacao: "PULADO", motivo: "vale só com CONFERE_LAB desligado" });
    continue;
  }
  if (semRede && caso.precisaRede) {
    linhas.push({ ...base, situacao: "PULADO", motivo: "precisa de internet (sem --sem-rede)" });
    continue;
  }
  if (caso.precisaVariavel && !TOKEN) {
    linhas.push({ ...base, situacao: "PULADO", motivo: `defina ${caso.precisaVariavel} para este caso` });
    continue;
  }
  let resp;
  try {
    const entrada = await resolverEntrada(caso);
    const extras = {};
    if (caso.nome) extras.nome = caso.nome;
    if (caso.empresa) extras.empresa = caso.empresa;
    resp = await enviar(caso.rota, caso.metodo, entrada, {}, extras);
  } catch (erro) {
    if (erro instanceof Pulado) {
      linhas.push({ ...base, situacao: "PULADO", motivo: erro.message });
    } else {
      linhas.push({ ...base, situacao: "FALHOU", obtido: "—", motivo: erro.message });
    }
    continue;
  }
  // 503 da rota de autenticidade = o servidor não tem chave pública: não é divergência do caso.
  if (resp.http === 503 && caso.rota === "/api/verify/autenticidade") {
    linhas.push({ ...base, situacao: "PULADO", motivo: MOTIVO_SEM_CHAVE });
    continue;
  }
  const { passou, motivo } = avaliar(caso, resp);
  const obtido = resp.json?.status ?? `HTTP ${resp.http}`;
  linhas.push({ ...base, situacao: passou ? "PASSOU" : "FALHOU", obtido, motivo });
}

const larg = (texto, n) => String(texto ?? "").slice(0, n).padEnd(n);
console.log(`API: ${API}  |  casos lidos: ${casos.length}  |  execução: ${new Date().toISOString()}\n`);
console.log(`${larg("ID", 5)}${larg("MODALIDADE", 14)}${larg("ESPERADO", 22)}${larg("OBTIDO", 14)}${larg("SITUAÇÃO", 10)}MOTIVO`);
for (const l of linhas)
  console.log(`${larg(l.id, 5)}${larg(l.modalidade, 14)}${larg(l.esperado, 22)}${larg(l.obtido ?? "—", 14)}${larg(l.situacao, 10)}${l.motivo}`);

const conta = (campo, valor) => linhas.filter((l) => l[campo] === valor).length;
const porGrupo = (campo) => {
  const mapa = {};
  for (const l of linhas) mapa[l[campo]] = (mapa[l[campo]] ?? 0) + 1;
  return mapa;
};
console.log("\nResumo");
console.log(`  PASSOU: ${conta("situacao", "PASSOU")}  FALHOU: ${conta("situacao", "FALHOU")}  PULADO: ${conta("situacao", "PULADO")}  MANUAL: ${conta("situacao", "MANUAL")}`);
console.log("  Por modalidade:", JSON.stringify(porGrupo("modalidade")));
console.log("  Por status esperado:", JSON.stringify(porGrupo("esperado")));

process.exitCode = conta("situacao", "FALHOU") > 0 ? 1 : 0;
