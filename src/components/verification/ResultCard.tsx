import {
  ShieldCheck,
  ShieldAlert,
  CircleHelp,
  CircleCheck,
  CircleAlert,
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
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : undefined;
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
      match.toLowerCase() === "domínios" ? "endereços de sites" : "endereço do site",
    )
    .replace(/\bRDAP\b/g, "consulta de registro do site")
    .replace(/\bIDN\b/g, "caracteres especiais no endereço");
}

function conciseEvidence(text: string) {
  const value = plainLanguage(text).trim();
  const analyzed = value.match(/^Endereço analisado: (.+)$/i);
  if (analyzed) return `Endereço conferido: ${analyzed[1].replace(/[.]$/, "")}.`;
  const similar = value.match(/^Parecido com .+\(([^)]+)\):/i);
  if (similar) return `O endereço parece com o site de ${similar[1]}.`;
  if (/fora da lista local.*sem sinais de imitação/i.test(value))
    return "Não encontramos sinais conhecidos de imitação.";
  if (/status do registro.*active/i.test(value))
    return "O registro do endereço está ativo.";
  if (/status do registro.*(inactive|pending|clienthold|serverhold)/i.test(value))
    return "O registro do endereço tem uma situação que merece atenção.";
  return value;
}

function conciseLimitation(text: string) {
  const value = plainLanguage(text).trim();
  if (/lista local.*exemplo|lista de exemplo.*manual/i.test(value))
    return "Nossa lista de endereços pode estar incompleta.";
  if (/site não foi aberto nem analisado/i.test(value))
    return "Não abrimos nem analisamos o conteúdo do site.";
  if (/não comprova intenção de fraude/i.test(value))
    return "Isso, sozinho, não prova que seja golpe.";
  return value;
}

function uniqueShort(
  items: string[],
  formatter: (item: string) => string,
  limit: number,
) {
  return [...new Set(items.map(formatter).filter(Boolean))].slice(0, limit);
}

/** Fonte completa para o verde: nome, link seguro e data da consulta. */
export function completeSources(result: VerificationResult) {
  return result.sources.filter(
    (source) => source.name.trim() && safeUrl(source.url) && checkedDate(source.checkedAt),
  );
}

const categoryNextSteps: Record<VerificationType, string> = {
  link: "Não abra o link. Digite o endereço oficial ou use o aplicativo da empresa.",
  mensagem: "Confirme por outro contato ou canal oficial antes de responder ou pagar.",
  pix: "Confira o nome de quem vai receber e o valor no aplicativo do banco antes de pagar.",
  telefone: "Desligue e ligue para a pessoa ou empresa por um número que você já conhece.",
  empresa: "Confirme os dados da empresa por um contato oficial que você já conhece.",
  autenticidade: "Confirme o pedido com a organização por um contato oficial conhecido.",
  documento: "Confirme com quem enviou por outro canal antes de abrir ou compartilhar o arquivo.",
};

const shortStatusSummary: Record<Status, string> = {
  verified: "A fonte confirmou os dados consultados. Isso não garante que uma oferta ou pedido seja seguro.",
  format_valid: FORMAT_VALID_FIXED,
  inconclusive: "Não conseguimos confirmar se é seguro. Confira por um canal oficial antes de continuar.",
  high_risk: "Encontramos sinais de risco. Não continue sem confirmar por outro canal.",
  irregular_source: "A fonte mostra uma situação irregular. Isso, sozinho, não prova fraude.",
};

export function ResultCard({ result }: { result: VerificationResult }) {
  const Icon = icons[result.status];
  const verifiedSources = completeSources(result);
  const isVerified = result.status === "verified";
  const simulatedOk =
    !result.demonstrative ||
    verifiedSources.every((source) => source.name.startsWith("Exemplo fictício"));
  const isVerifiedWithSource =
    isVerified &&
    simulatedOk &&
    result.evidence.some((item) => item.trim()) &&
    verifiedSources.length > 0;
  const isFormatValid = result.status === "format_valid";
  const tone = isVerified && !isVerifiedWithSource ? "neutral" : result.status;
  const decisionTone = isVerifiedWithSource
    ? "verified"
    : result.status === "high_risk"
      ? "risk"
      : "caution";
  const evidence = uniqueShort(result.evidence, conciseEvidence, 3);
  const limitations = uniqueShort(result.limitations, conciseLimitation, 2);
  const nextStep = result.nextSteps?.[0] || result.recommendations[0] || categoryNextSteps[result.type];
  const summary = isFormatValid
    ? FORMAT_VALID_FIXED
    : shortStatusSummary[result.status];

  return (
    <article className="result-card">
      {result.demonstrative && (
        <div className="demo-banner">
          <strong>Demonstração — exemplo fictício</strong>
          <span>Este resultado não analisa o que você informou.</span>
        </div>
      )}
      <div className={`result-heading ${tone}`}>
        <Icon size={44} aria-hidden="true" />
        <p className="eyebrow">{verifications.find((item) => item.type === result.type)?.name}</p>
        <h1>{result.title}</h1>
        <p>{summary}</p>
      </div>

      <div className="result-body">
        <div className="decision-cards" aria-label="Resumo da checagem">
          <section className={`decision-card decision-card--${decisionTone}`}>
            <h2>O que encontramos</h2>
            <ul>
              {evidence.length ? evidence.map((item) => <li key={item}>{item}</li>) : <li>Nenhum sinal importante foi informado.</li>}
            </ul>
          </section>
          <section className="decision-card decision-card--caution">
            <h2>O que falta confirmar</h2>
            <ul>
              {limitations.length ? limitations.map((item) => <li key={item}>{item}</li>) : <li>Esta checagem não garante que a oferta ou mensagem seja segura.</li>}
            </ul>
          </section>
        </div>

        <section className="result-next-step">
          <h2>O que fazer agora</h2>
          <p>{plainLanguage(nextStep)}</p>
        </section>

        <p className="decision-note">O Confere ajuda a conferir. A decisão é sua.</p>

        <details className="result-details">
          <summary>Ver mais detalhes</summary>
          <div className="result-details-content">
            <section>
              <h2>Resumo completo</h2>
              <p>{plainLanguage(result.summary.replace(FORMAT_VALID_NOTICE, "").trim() || result.summary)}</p>
            </section>
            <section>
              <h2>Informações da consulta</h2>
              <h3>O que foi conferido</h3>
              {result.evidence.length ? <ul>{result.evidence.map((item) => <li key={item}>{plainLanguage(item)}</li>)}</ul> : <p>Nenhuma informação adicional.</p>}
              <h3>O que não foi possível confirmar</h3>
              {result.limitations.length ? <ul>{result.limitations.map((item) => <li key={item}>{plainLanguage(item)}</li>)}</ul> : <p>Nenhuma limitação adicional informada.</p>}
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
                  }).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value || "Não informado"}</dd></div>)}
                </dl>
              </section>
            )}
            {result.alertSignals?.length ? (
              <section>
                <h2>Cuidados gerais</h2>
                <p>Estas dicas ajudam a se proteger, mas não quer dizer que apareceram no que você enviou.</p>
                <ul>
                  {result.alertSignals.map((signal) => <li key={signal.text}>{plainLanguage(signal.text)}</li>)}
                </ul>
              </section>
            ) : null}
          </div>
        </details>

        <p className="result-date">Análise realizada em {new Date(result.analyzedAt).toLocaleString("pt-BR")}</p>
        <Link to="/" className="button primary full">Realizar nova verificação</Link>
      </div>
    </article>
  );
}
