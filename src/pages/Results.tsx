import { Link, useLocation } from "react-router-dom";
import { ResultCard } from "../components/verification/ResultCard";
import type { VerificationResult } from "../types/verification";
export function Results() {
  const location = useLocation();
  const result = location.state?.result as VerificationResult | undefined;
  if (result?.demonstrative !== false)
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
      <ResultCard result={result} />
    </div>
  );
}
