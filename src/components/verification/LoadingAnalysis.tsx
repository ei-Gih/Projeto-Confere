import { ShieldCheck } from "lucide-react";
import { DEMO_MODE } from "../../config";
export function LoadingAnalysis() {
  return (
    <section className="loading-panel" role="status" aria-live="polite">
      <ShieldCheck size={54} className="pulse" />
      <h2>
        {DEMO_MODE
          ? "Preparando exemplo de resultado"
          : "Aguardando resultado da consulta"}
      </h2>
      <p>
        {DEMO_MODE
          ? "Esta demonstração não consulta fontes nem analisa o conteúdo."
          : "O serviço está processando as informações. Aguarde um momento."}
      </p>
      <div className="loading-bar" />
    </section>
  );
}
