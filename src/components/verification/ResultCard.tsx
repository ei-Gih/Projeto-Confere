import {
  ShieldCheck,
  ShieldAlert,
  CircleHelp,
  CircleCheck,
  CircleAlert,
  ExternalLink,
} from "lucide-react";
import { Link } from "react-router-dom";
import { verifications } from "../../data/verifications";
import {
  FORMAT_VALID_FIXED,
  FORMAT_VALID_NOTICE,
  type Status,
  type VerificationType,
  type VerificationResult,
} from "../../types/verification";

const icons: Record<Status, typeof ShieldCheck> = {
  verified: ShieldCheck,
  format_valid: CircleCheck,
  inconclusive: CircleHelp,
  high_risk: ShieldAlert,
  irregular_source: CircleAlert,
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

function plainLanguage(text: string) {
  return text
    .replace(/domínios? \.br/gi, (match) =>
      match.toLowerCase().startsWith("domínios")
        ? "sites terminados em .br"
        : "site terminado em .br",
    )
    .replace(/domínios?/gi, (match) =>
      match.toLowerCase() === "domínios"
        ? "endereços de sites"
        : "endereço do site",
    )
    .replace(/\bRDAP\b/g, "consulta de registro do site")
    .replace(/\bIDN\b/g, "caracteres especiais no endereço");
}

/** Fonte completa para o verde: nome, link seguro e data da consulta. */
export function completeSources(result: VerificationResult) {
  return result.sources.filter(
    (s) => s.name.trim() && safeUrl(s.url) && checkedDate(s.checkedAt),
  );
}

const categoryGuidance: Record<
  VerificationType,
  { label: string; cautions: string[]; nextSteps: string[] }
> = {
  link: {
    label: "Link ou site",
    cautions: [
      "Confira se o endereço do site está escrito como o oficial.",
      "Não digite senha ou dados de pagamento em um site aberto por link recebido.",
    ],
    nextSteps: [
      "Abra o site digitando o endereço que você já conhece ou use o aplicativo oficial.",
    ],
  },
  mensagem: {
    label: "Mensagem",
    cautions: [
      "Desconfie de pressa, pedido de segredo, senha ou código.",
      "Uma mensagem pode parecer verdadeira mesmo quando vem de uma conta conhecida.",
    ],
    nextSteps: [
      "Confirme a história por outro contato ou canal oficial antes de responder ou pagar.",
    ],
  },
  pix: {
    label: "Pix",
    cautions: [
      "Confira o nome de quem vai receber e o valor na tela do seu banco.",
      "Esta checagem não confirma quem é o dono da chave Pix.",
    ],
    nextSteps: [
      "Só confirme o pagamento se reconhecer o destinatário e o valor.",
    ],
  },
  telefone: {
    label: "Telefone",
    cautions: [
      "Um número com formato correto não confirma quem está falando.",
      "Desconfie de pedido de dinheiro feito por um número novo.",
    ],
    nextSteps: [
      "Desligue e ligue para a pessoa ou empresa por um número que você já conhece.",
    ],
  },
  empresa: {
    label: "Empresa",
    cautions: [
      "Um CNPJ ativo não prova que uma oferta ou cobrança é verdadeira.",
      "Confira se nome e CNPJ batem com quem você pretendia contratar.",
    ],
    nextSteps: [
      "Procure o contato da empresa no site ou documento oficial e confirme por lá.",
    ],
  },
  autenticidade: {
    label: "Código de autenticidade",
    cautions: [
      "Um código válido confirma somente o que a checagem consegue verificar.",
      "A assinatura não garante que todo pedido ou pagamento seja seguro.",
    ],
    nextSteps: [
      "Confirme a solicitação com a organização por um contato oficial que você já conhece.",
    ],
  },
  documento: {
    label: "Documento",
    cautions: [
      "O Confere não analisa o conteúdo do arquivo neste momento.",
      "Não abra um arquivo inesperado antes de confirmar quem enviou.",
    ],
    nextSteps: [
      "Confirme com quem enviou por outro canal conhecido antes de abrir ou compartilhar o arquivo.",
    ],
  },
};

export function ResultCard({ result }: { result: VerificationResult }) {
  const Icon = icons[result.status];
  // Verde só com evidência e fonte completa; caso contrário, cor neutra.
  const verifiedSources = completeSources(result);
  const isVerified = result.status === "verified";
  // Fonte real verde; simulado do laboratório só verde com a fonte "Exemplo fictício" do painel.
  const simulatedOk =
    !result.demonstrative ||
    verifiedSources.every((s) => s.name.startsWith("Exemplo fictício"));
  const isVerifiedWithSource =
    isVerified &&
    simulatedOk &&
    result.evidence.some((e) => e.trim()) &&
    verifiedSources.length > 0;
  const isFormatValid = result.status === "format_valid";
  // Status de fonte irregular não usa a palavra "golpe": é orientação, não veredito.
  const tone = isVerified && !isVerifiedWithSource ? "neutral" : result.status;
  const guidance = categoryGuidance[result.type];
  const decisionTone = isVerifiedWithSource
    ? "verified"
    : result.status === "high_risk"
      ? "risk"
      : "caution";
  const nextSteps = result.nextSteps?.length
    ? result.nextSteps
    : guidance.nextSteps;

  return (
    <article className="result-card">
      {result.demonstrative && (
        <div className="demo-banner">
          <strong>Demonstração — exemplo fictício</strong>
          <span>Este status não se aplica ao conteúdo que você informou.</span>
        </div>
      )}
      <div className={`result-heading ${tone}`}>
        <Icon size={44} aria-hidden="true" />
        <p className="eyebrow">
          {verifications.find((v) => v.type === result.type)?.name}
        </p>
        <h1>{result.title}</h1>
        <p>
          {plainLanguage(
            isFormatValid
              ? result.summary.replace(FORMAT_VALID_NOTICE, "").trim() ||
                  FORMAT_VALID_NOTICE
              : result.summary,
          )}
        </p>
      </div>
      <div className="result-body">
        <div className="decision-cards" aria-label="Resumo da checagem">
          <section className={`decision-card decision-card--${decisionTone}`}>
            <h2>O que foi encontrado</h2>
            <ul>
              {result.evidence.length ? (
                result.evidence.map((e) => <li key={e}>{plainLanguage(e)}</li>)
              ) : (
                <li>Nenhuma evidência foi informada nesta checagem.</li>
              )}
            </ul>
          </section>
          <section className="decision-card decision-card--caution">
            <h2>O que ainda não sabemos</h2>
            <ul>
              {result.limitations.length ? (
                result.limitations.map((item) => (
                  <li key={item}>{plainLanguage(item)}</li>
                ))
              ) : (
                <li>
                  Este resultado não garante que a oferta, mensagem ou pessoa
                  seja legítima.
                </li>
              )}
            </ul>
          </section>
        </div>
        <p className="decision-note">
          O Confere mostra informações e limites da checagem. A decisão é sua;
          em caso de dúvida, confirme por um canal oficial.
        </p>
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
                    <span>Fonte: {plainLanguage(s.name)}</span>
                    {href && (
                      <>
                        {" · "}
                        <a href={href} target="_blank" rel="noreferrer">
                          Link da fonte{" "}
                          <ExternalLink size={14} aria-hidden="true" />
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

        {!isVerifiedWithSource && (
          <section>
            <h2>De onde vieram essas informações</h2>
            {result.sources.length ? (
              <ul>
                {result.sources.map((s, i) => (
                  <li key={i}>
                    {safeUrl(s.url) ? (
                      <a href={safeUrl(s.url)} target="_blank" rel="noreferrer">
                        {plainLanguage(s.name)}{" "}
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    ) : (
                      plainLanguage(s.name)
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

        {/* Orientações gerais, separadas do que foi realmente encontrado na checagem. */}
        <section className="layer-signs" aria-labelledby="layer-signs">
          <h2 id="layer-signs">Cuidados com {guidance.label.toLowerCase()}</h2>
          <p className="signs-note">
            Estas são dicas gerais para este tipo de checagem. Não significa que
            todos estes sinais apareceram no que você informou.
          </p>
          {result.alertSignals?.length ? (
            <>
              <p>
                <strong>Vale observar:</strong>
              </p>
              <ul>
                {result.alertSignals.map((signal) => {
                  const href = safeUrl(signal.source.url);
                  const date = checkedDate(signal.source.checkedAt);
                  return (
                    <li key={signal.text}>
                      {plainLanguage(signal.text)}
                      <span className="source-date">
                        {" "}
                        · Fonte:{" "}
                        {href ? (
                          <a href={href} target="_blank" rel="noreferrer">
                            {plainLanguage(signal.source.name)}{" "}
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        ) : (
                          plainLanguage(signal.source.name)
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
              <p>
                <strong>Vale observar:</strong>
              </p>
              <ul>
                {guidance.cautions.map((sign) => (
                  <li key={sign}>{plainLanguage(sign)}</li>
                ))}
              </ul>
            </>
          )}
          {nextSteps.length > 0 && (
            <div className="next-steps">
              <p>
                <strong>O que fazer agora:</strong>
              </p>
              <ul>
                {nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <section className="recommendation">
          <h2>Nossa recomendação</h2>
          {result.recommendations.map((e) => (
            <p key={e}>{plainLanguage(e)}</p>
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
