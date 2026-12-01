import {
  ShieldCheck,
  ShieldAlert,
  CircleHelp,
  CircleCheck,
  ExternalLink,
} from "lucide-react";
import { Link } from "react-router-dom";
import { verifications } from "../../data/verifications";
import { NEXT_STEP, WARNING_SIGNS } from "../../data/warningSigns";
import {
  FORMAT_VALID_FIXED,
  FORMAT_VALID_NOTICE,
  type Status,
  type VerificationResult,
} from "../../types/verification";

const icons: Record<Status, typeof ShieldCheck> = {
  verified: ShieldCheck,
  format_valid: CircleCheck,
  inconclusive: CircleHelp,
  high_risk: ShieldAlert,
};

function checkedDate(value?: string) {
  const time = Date.parse(value || "");
  return Number.isNaN(time)
    ? undefined
    : new Date(time).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

/** Só http/https, sem credenciais embutidas (user:pass@host). */
export function safeUrl(url?: string) {
  try {
    const parsed = new URL(url || "");
    if (parsed.username || parsed.password) return undefined;
    return ["http:", "https:"].includes(parsed.protocol)
      ? parsed.href
      : undefined;
  } catch {
    return undefined;
  }
}

/** Fonte completa para o verde: nome, link seguro e data da consulta. */
export function completeSources(result: VerificationResult) {
  return result.sources.filter(
    (s) => s.name.trim() && safeUrl(s.url) && checkedDate(s.checkedAt),
  );
}

export function ResultCard({ result }: { result: VerificationResult }) {
  const Icon = icons[result.status];
  // Verde só com evidência e fonte completa; caso contrário, cor neutra.
  const verifiedSources = completeSources(result);
  const isVerified = result.status === "verified";
  const isVerifiedWithSource =
    isVerified &&
    result.evidence.some((e) => e.trim()) &&
    verifiedSources.length > 0;
  const isFormatValid = result.status === "format_valid";
  const tone = isVerified && !isVerifiedWithSource ? "neutral" : result.status;

  return (
    <article className="result-card">
<<<<<<< Updated upstream
=======
<<<<<<< HEAD
      {result.demonstrative && (
        <div className="demo-banner">
          <strong>Demonstração — exemplo fictício</strong>
          <span>Este status não se aplica ao conteúdo que você informou.</span>
        </div>
      )}
      <div className={`result-heading ${tone}`}>
        <Icon size={44} aria-hidden="true" />
=======
>>>>>>> Stashed changes
      <div className={`result-heading ${result.status}`}>
        <Icon size={44} />
>>>>>>> 044c760c9788e6fd242e324353ce3b642979eecd
        <p className="eyebrow">
          {verifications.find((v) => v.type === result.type)?.name}
        </p>
        <h1>{result.title}</h1>
        <p>
          {isFormatValid
            ? result.summary.replace(FORMAT_VALID_NOTICE, "").trim() ||
              FORMAT_VALID_NOTICE
            : result.summary}
        </p>
      </div>
      <div className="result-body">
        {/* Camada 1 — Verificado: somente com fonte identificada. */}
        {isVerifiedWithSource && (
          <section className="layer-verified" aria-labelledby="layer-verified">
            <h2 id="layer-verified">Verificado com fonte</h2>
            {result.company?.legalName && (
              <p>
                Nome: <strong>{result.company.legalName}</strong>
              </p>
            )}
            <ul>
              {verifiedSources.map((s, i) => {
                const href = safeUrl(s.url);
                const date = checkedDate(s.checkedAt);
                return (
                  <li key={i}>
                    <span>Fonte: {s.name}</span>
                    {href && (
                      <>
                        {" · "}
                        <a href={href} target="_blank" rel="noreferrer">
                          Link da fonte <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </>
                    )}
                    {date && (
                      <span className="source-date">
                        {" "}
                        · data da consulta: {date}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Camada 2 — Formato válido: texto fixo, sem a palavra "verificado". */}
        {isFormatValid && (
          <section className="layer-format" aria-labelledby="layer-format">
            <h2 id="layer-format">Formato válido</h2>
            <p className="format-notice">{FORMAT_VALID_FIXED}</p>
            <p>Confirme pelo canal oficial.</p>
          </section>
        )}

        <section>
          <h2>
            {isFormatValid ? "Itens conferidos" : "O que encontramos?"}
          </h2>
          <ul>
            {result.evidence.length ? (
              result.evidence.map((e) => <li key={e}>{e}</li>)
            ) : (
              <li>Nenhuma evidência informada pelo serviço.</li>
            )}
          </ul>
        </section>
<<<<<<< HEAD

        {!isVerified && (
          <section>
            <h2>Fontes consultadas</h2>
            {result.sources.length ? (
              <ul>
                {result.sources.map((s, i) => (
                  <li key={i}>
                    {safeUrl(s.url) ? (
                      <a href={safeUrl(s.url)} target="_blank" rel="noreferrer">
                        {s.name} <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    ) : (
                      s.name
                    )}
                    {checkedDate(s.checkedAt) && (
                      <span className="source-date">
                        {" "}
                        · consultada em {checkedDate(s.checkedAt)}
                      </span>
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
        )}

=======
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
            <p>Nenhuma fonte foi informada pelo serviço.</p>
          )}
        </section>
>>>>>>> 044c760c9788e6fd242e324353ce3b642979eecd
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

        {/* Camada 3 — Sinais de alerta e próximo passo: sempre orientação, nunca veredito. */}
        <section className="layer-signs" aria-labelledby="layer-signs">
          <h2 id="layer-signs">Sinais de alerta e próximo passo</h2>
          <p className="signs-note">
            Orientação baseada em cartilhas públicas do Banco Central e da
            Polícia Federal. Não é um veredito sobre este conteúdo.
          </p>
          {result.alertSignals?.length ? (
            <>
              <p>Sinais comuns de golpe:</p>
              <ul>
                {result.alertSignals.map((signal) => {
                  const href = safeUrl(signal.source.url);
                  const date = checkedDate(signal.source.checkedAt);
                  return (
                    <li key={signal.text}>
                      {signal.text}
                      <span className="source-date">
                        {" "}
                        · Fonte:{" "}
                        {href ? (
                          <a href={href} target="_blank" rel="noreferrer">
                            {signal.source.name}{" "}
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        ) : (
                          signal.source.name
                        )}
                        {date && <> · consultada em {date}</>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <>
              <p>Sinais comuns de golpe:</p>
              <ul>
                {WARNING_SIGNS.map((sign) => (
                  <li key={sign}>{sign}</li>
                ))}
              </ul>
            </>
          )}
          {result.nextSteps?.length ? (
            <div className="next-steps">
              <p>
                <strong>Próximo passo:</strong>
              </p>
              <ul>
                {result.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p>
              <strong>Próximo passo:</strong> {NEXT_STEP}
            </p>
          )}
        </section>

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
          Análise realizada em{" "}
          {new Date(result.analyzedAt).toLocaleString("pt-BR")}
        </p>
        <Link to="/" className="button primary full">
          Realizar nova verificação
        </Link>
      </div>
    </article>
  );
}
