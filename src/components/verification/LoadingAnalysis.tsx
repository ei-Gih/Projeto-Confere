import { ShieldCheck } from "lucide-react";
export function LoadingAnalysis() {
  return (
    <section className="loading-panel" role="status" aria-live="polite">
      <ShieldCheck size={54} className="pulse" />
      <h2>Aguardando resultado da consulta</h2>
      <p>O serviço está processando as informações. Aguarde um momento.</p>
      <div className="loading-bar" />
    </section>
  );
}
