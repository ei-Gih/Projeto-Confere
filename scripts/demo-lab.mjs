// Demonstração do laboratório: sobe a API (8787) e o site (5173) com as variáveis do
// laboratório e imprime a URL do painel. Não encerra processos de outras pessoas:
// se uma porta estiver ocupada, para com uma mensagem clara e não inicia nada.
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const API_PORT = 8787;
const SITE_PORT = 5173;

function portFree(port) {
  return new Promise((resolve) => {
    const probe = createServer();
    probe.once("error", () => resolve(false));
    probe.once("listening", () => probe.close(() => resolve(true)));
    probe.listen(port, "127.0.0.1");
  });
}

const busy = [];
if (!(await portFree(API_PORT))) busy.push(`${API_PORT} (API)`);
if (!(await portFree(SITE_PORT))) busy.push(`${SITE_PORT} (site)`);
if (busy.length) {
  console.error(
    `Não foi possível iniciar a demonstração: porta ocupada: ${busy.join(", ")}.\n` +
      "Feche o programa que usa essa porta (outro terminal, outro teste) e rode de novo.\n" +
      "Nada foi encerrado nem iniciado.",
  );
  process.exit(1);
}

const children = [];
function stopAll() {
  for (const child of children) child.kill();
}
process.on("SIGINT", () => {
  stopAll();
  process.exit(0);
});

const node = process.execPath;
const api = spawn(node, ["--experimental-strip-types", "server/index.mjs"], {
  cwd: root,
  env: { ...process.env, CONFERE_LAB: "1" },
  stdio: "inherit",
});
const site = spawn(node, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", String(SITE_PORT), "--strictPort"], {
  cwd: root,
  env: { ...process.env, VITE_CONFERE_LAB: "1" },
  stdio: "inherit",
});
children.push(api, site);

for (const child of children) {
  child.on("exit", (code) => {
    if (code) console.error(`Um dos servidores parou com código ${code}. Encerrando a demonstração.`);
    stopAll();
    process.exit(code ?? 0);
  });
}

async function waitFor(url, accepts, label, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = "sem resposta";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (accepts(response)) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`${label} não respondeu a tempo (${lastError}).`);
}

try {
  await Promise.all([
    // GET de uma rota POST-only deve retornar 405 quando a API está pronta.
    waitFor(`http://127.0.0.1:${API_PORT}/api/verify/pix`, (r) => r.status === 405, "API"),
    waitFor(`http://127.0.0.1:${SITE_PORT}/laboratorio`, (r) => r.status === 200, "Site"),
  ]);
  console.log("\nDemonstração do laboratório pronta (EXEMPLO FICTÍCIO, só apresentação).");
  console.log(`Painel: http://127.0.0.1:${SITE_PORT}/laboratorio`);
  console.log("Para encerrar: Ctrl+C.\n");
} catch (error) {
  console.error(`Não foi possível confirmar a inicialização: ${error.message}`);
  stopAll();
  process.exit(1);
}
