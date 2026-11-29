import {
  ShieldCheck,
  ShieldAlert,
  CircleHelp,
  ExternalLink,
} from "lucide-react";
import { Link } from "react-router-dom";
import { verifications } from "../../data/verifications";
import type { VerificationResult } from "../../types/verification";
const icons = {
  verified: ShieldCheck,
  inconclusive: CircleHelp,
  high_risk: ShieldAlert,
};
function safeUrl(url?: string) {
  try {
    const parsed = new URL(url || "");
    return ["http:", "https:"].includes(parsed.protocol)
      ? parsed.href
      : undefined;
  } catch {
    return undefined;
  }
}
export function ResultCard({ result }: { result: VerificationResult }) {
  const Icon = icons[result.status];
  return (
    <article className="result-card">
      {result.demonstrative && (
        <div className="demo-banner">
          <strong>Demonstração — exemplo fictício</strong>
          <span>Este status não se aplica ao conteúdo que você informou.</span>
        </div>
      )}
      <div className={`result-heading ${result.status}`}>
        <Icon size={44} />
        <p className="eyebrow">
          {verifications.find((v) => v.type === result.type)?.name}
        </p>
        <h1>{result.title}</h1>
        <p>{result.summary}</p>
      </div>
      <div className="result-body">
        <section>
          <h2>O que encontramos?</h2>
          <ul>
            {result.evidence.length ? (
              result.evidence.map((e) => <li key={e}>{e}</li>)
            ) : (
              <li>Nenhuma evidência informada pelo serviço.</li>
            )}
          </ul>
        </section>
        <section>
          <h2>Fontes consultadas</h2>
          {result.sources.length ? (
            <ul>
              {result.sources.map((s, i) => (
                <li key={i}>
                  {safeUrl(s.url) ? (
                    <a href={safeUrl(s.url)} target="_blank" rel="noreferrer">
                      {s.name} <ExternalLink size={14} />
                    </a>
                  ) : (
                    s.name
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {result.demonstrative
                ? "Nenhuma fonte externa consultada nesta demonstração."
                : "Nenhuma fonte foi informada pelo serviço."}
            </p>
          )}
        </section>
        {result.type === "empresa" && result.company && (
          <section>
            <h2>Dados da empresa</h2>
            <dl>
              {Object.entries({
                "Razão social": result.company.legalName,
                "Nome fantasia": result.company.tradeName,
                CNPJ: result.company.cnpj,
                "Situação cadastral": result.company.registrationStatus,
                "Data de abertura": result.company.openedAt,
              }).map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value || "Não informado pela fonte"}</dd>
                </div>
              ))}
            </dl>
            <p>
              Canais oficiais:{" "}
              {result.company.officialChannels?.join(", ") || "Não informados"}
            </p>
            <p>
              CNPJ ativo não comprova a legitimidade de uma oferta ou
              comunicação.
            </p>
          </section>
        )}
        <section>
          <h2>Limitações da análise</h2>
          <ul>
            {result.limitations.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </section>
        <section className="recommendation">
          <h2>Nossa recomendação</h2>
          {result.recommendations.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </section>
        <p className="result-date">
          {result.demonstrative ? "Exemplo preparado" : "Análise realizada"} em{" "}
          {new Date(result.analyzedAt).toLocaleString("pt-BR")}
        </p>
        <Link to="/" className="button primary full">
          Realizar nova verificação
        </Link>
      </div>
    </article>
  );
}
