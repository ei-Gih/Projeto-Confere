<<<<<<< Updated upstream
import { ShieldCheck } from "lucide-react";
export function LoadingAnalysis() {
  return (
    <section className="loading-panel" role="status" aria-live="polite">
      <ShieldCheck size={54} className="pulse" />
      <h2>Aguardando resultado da consulta</h2>
      <p>O serviço está processando as informações. Aguarde um momento.</p>
=======
<<<<<<< HEAD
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
=======
import { ShieldCheck } from "lucide-react";
export function LoadingAnalysis() {
  return (
    <section className="loading-panel" role="status" aria-live="polite">
      <ShieldCheck size={54} className="pulse" />
      <h2>Aguardando resultado da consulta</h2>
      <p>O serviço está processando as informações. Aguarde um momento.</p>
>>>>>>> 044c760c9788e6fd242e324353ce3b642979eecd
>>>>>>> Stashed changes
      <div className="loading-bar" />
    </section>
  );
}
