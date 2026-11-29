import { ShieldCheck } from "lucide-react";
export function LoadingAnalysis({ demonstrative }: { demonstrative: boolean }) {
  return (
    <section className="loading-panel" role="status" aria-live="polite">
      <ShieldCheck size={54} className="pulse" />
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
