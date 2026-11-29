import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ResultCard } from "../components/verification/ResultCard";
import { demoResult, statuses } from "../mocks/results";
import type { Status, VerificationResult } from "../types/verification";
export function Results() {
  const location = useLocation();
  const initial = location.state?.result as VerificationResult | undefined;
  const [example, setExample] = useState<VerificationResult>();
  const result = example || initial;
  if (!result)
    return (
      <div className="empty-state container">
        <h1>Nenhuma verificação por aqui ainda.</h1>
        <p>Escolha o que deseja verificar para começar.</p>
        <Link className="button primary" to="/">
          Iniciar verificação
        </Link>
      </div>
    );
  return (
    <div className="container result-page">
      {initial?.demonstrative && (
        <div className="example-selector">
          <label htmlFor="demo-status">
            Explorar exemplos fictícios de resultado
          </label>
          <select
            id="demo-status"
            value={result.status}
            onChange={(e) =>
              setExample(demoResult(result.type, e.target.value as Status))
            }
          >
            {Object.entries(statuses).map(([key, s]) => (
              <option key={key} value={key}>
                {s.title} — exemplo
              </option>
            ))}
          </select>
        </div>
      )}
      <ResultCard result={result} />
    </div>
  );
}
