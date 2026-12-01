import { useEffect, useState } from "react";
import { ResultCard } from "../components/verification/ResultCard";
import { NotFound } from "./NotFound";
import type { VerificationResult } from "../types/verification";

// Painel de laboratório: só existe no desenvolvimento e só responde com
// CONFERE_LAB=1 no servidor. Sem isso, a rota devolve a página 404.
const BASE = "/api/laboratorio";

/**
 * Só no laboratório: um cenário "verificado" simulado (demonstrative true, sem
 * fonte) recebe uma fonte fictícia rotulada, com URL .invalid e a data do
 * cenário, para exibir o verde "Verificado com fonte". Qualquer outro resultado
 * passa sem alteração. O produto real nunca passa por esta função.
 */
export function withLabSource(result: VerificationResult): VerificationResult {
  if (
    result.demonstrative !== true ||
    result.status !== "verified" ||
    result.sources.length > 0 ||
    !result.evidence.some((e) => e.trim())
  )
    return result;
  return {
    ...result,
    sources: [
      {
        name: "Exemplo fictício — fonte de laboratório",
        url: "https://fonte-ficticia.invalid/",
        checkedAt: result.analyzedAt,
      },
    ],
  };
}

interface Option {
  id: string;
  label: string;
}

interface Scenarios {
  modalidades: Option[];
  situacoes: Option[];
}

function asOptions(list: unknown, idKey: string): Option[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const o = item as Record<string, unknown>;
      const id = String(o?.[idKey] ?? "");
      const label = String(o?.label ?? id);
      return { id, label };
    })
    .filter((o) => o.id);
}

export function Laboratorio() {
  const [scenarios, setScenarios] = useState<Scenarios | null>(null);
  const [missing, setMissing] = useState(false);
  const [type, setType] = useState("");
  const [situacao, setSituacao] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${BASE}/cenarios`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return setMissing(true);
        const data = (await res.json()) as Record<string, unknown>;
        const modalidades = asOptions(data.modalidades, "type");
        const situacoes = asOptions(data.situacoes, "id");
        setScenarios({ modalidades, situacoes });
        setType(modalidades[0]?.id ?? "");
        setSituacao(situacoes[0]?.id ?? "");
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setMissing(true);
        void e;
      });
    return () => controller.abort();
  }, []);

  if (missing) return <NotFound />;
  if (!scenarios) return <p className="container">Carregando…</p>;

  async function simulate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${BASE}/cenario`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, situacao }),
      });
      if (!res.ok) throw new Error("O laboratório não respondeu.");
      const data = (await res.json()) as VerificationResult;
      setResult(withLabSource(data));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Falha no laboratório.");
    }
  }

  return (
    <div className="container result-page">
      <form className="example-selector" onSubmit={simulate}>
        <label htmlFor="lab-type">Modalidade</label>
        <select
          id="lab-type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {scenarios.modalidades.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <label htmlFor="lab-situacao">Situação</label>
        <select
          id="lab-situacao"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value)}
        >
          {scenarios.situacoes.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <button className="button primary" type="submit">
          Simular resultado
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && <ResultCard result={result} />}
    </div>
  );
}
