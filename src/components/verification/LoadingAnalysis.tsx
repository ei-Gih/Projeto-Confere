import { Search } from "lucide-react";

export function LoadingAnalysis({ demonstrative }: { demonstrative: boolean }) {
  return (
    <section className="loading-panel" role="status" aria-live="polite">
      <Search size={54} className="pulse" aria-hidden="true" />
      <h2>
        {demonstrative
          ? "Preparando exemplo de resultado"
          : "Aguardando resultado da consulta"}
      </h2>
      <p>
        {demonstrative
          ? "Esta demonstração não consulta fontes nem analisa o conteúdo."
          : "O serviço está processando as informações. Aguarde um momento."}
      </p>
      <div className="loading-bar" />
    </section>
  );
}
