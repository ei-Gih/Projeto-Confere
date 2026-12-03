// Análise local de mensagem: extrai links, códigos/chaves Pix e telefones e
// aplica as checagens de formato. O texto nunca é enviado a serviços externos;
// só domínios .br extraídos podem ir ao RDAP (no máximo MAX_DOMAINS).
// Sem reputação: o melhor resultado é "format_valid", quando há itens e todos
// passam nas checagens; qualquer problema ou item não conferido gera "inconclusive".

import { compareHost, linkInput, loadOfficialDomains } from "./links.mjs";
import { analyzeBrCode, PIX_REFERENCE, pixKeyKind } from "./pix.mjs";
import { registrableBrDomain } from "./rdap.mjs";
import { FORMAT_VALID_NOTICE, source } from "./resultado.mjs";
import { classifyRisk, detectTextSignals, SIGNALS_REFERENCE } from "./sinais.mjs";
import { analyzeBrazilian, DDD_REFERENCE } from "./telefone.mjs";

const URL_REFERENCE = ["Padrão de URL (WHATWG) — conferência local", "https://url.spec.whatwg.org/"];

const MAX_TEXT_LENGTH = 10_000;
const MAX_ITEMS = 10;
const MAX_DOMAINS = 3;

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
const BRCODE_PATTERN = /000201[^\r\n]*?6304[0-9A-Fa-f]{4}/g;
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const EVP_PATTERN = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const CPF_PATTERN = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;
const PHONE_PATTERN =
  /(?:\+?55[\s.-]?)?(?:\(\d{2}\)|\b\d{2})[\s.-]?9?\d{4}[\s.-]?\d{4}\b|\b0[3589]00[\s.-]?\d{3}[\s.-]?\d{4}\b/g;

const unique = (items) => [...new Set(items)].slice(0, MAX_ITEMS);
const trimUrl = (url) => url.replace(/[.,;:!?)\]}]+$/, "");

/** Extrai os itens verificáveis do texto, sem alterá-lo. */
export function extractItems(text) {
  const brCodes = unique(text.match(BRCODE_PATTERN) ?? []);
  // Remove os códigos para não confundir partes deles com telefones ou chaves.
  const rest = brCodes.reduce((acc, code) => acc.split(code).join(" "), text);
  const urls = unique((rest.match(URL_PATTERN) ?? []).map(trimUrl));
  const withoutUrls = urls.reduce((acc, url) => acc.split(url).join(" "), rest);
  return {
    urls,
    brCodes,
    emails: unique(withoutUrls.match(EMAIL_PATTERN) ?? []),
    evps: unique(withoutUrls.match(EVP_PATTERN) ?? []),
    cpfs: unique(withoutUrls.match(CPF_PATTERN) ?? []),
    phones: unique(
      (withoutUrls.replace(CPF_PATTERN, " ").match(PHONE_PATTERN) ?? []).map((item) => item.trim()),
    ),
  };
}

const maskCpf = (cpf) => `***.***.***-${cpf.slice(-2)}`;

export function messageInput(value) {
  if (typeof value !== "string") return;
  const text = value.trim();
  return text && [...text].length <= MAX_TEXT_LENGTH ? text : undefined;
}

/** Cria o verificador; lookupDomain é o mesmo adaptador RDAP da rota de link. */
export function createMessageVerifier(lookupDomain, officialDomains = loadOfficialDomains()) {
  return async function verifyMessage(text) {
    const hosts = [];
    const linkSignals = [];
    const items = extractItems(text);
    const evidence = [];
    const sources = new Map();
    const addSource = (item) => item && sources.set(item.name, item);
    let allOk = true;
    const note = (ok, text) => {
      if (!ok) allOk = false;
      evidence.push(text);
    };

    for (const code of items.brCodes) {
      const { valid, problems } = analyzeBrCode(code);
      note(valid, valid
        ? "Código Pix (BR Code) com estrutura e CRC válidos."
        : `Código Pix com problema de formato: ${problems[0]}`);
    }
    if (items.evps.length)
      note(true, `${items.evps.length} chave(s) Pix aleatória(s) com formato válido.`);
    for (const email of items.emails)
      note(true, `E-mail com formato válido, que pode ser chave Pix (domínio ${email.split("@")[1].toLowerCase()}).`);
    for (const cpf of items.cpfs) {
      const ok = pixKeyKind(cpf.replace(/\D/g, "")) === "CPF";
      note(ok, ok
        ? `CPF ${maskCpf(cpf)} com dígitos verificadores válidos (pode ser chave Pix).`
        : `Número com máscara de CPF ${maskCpf(cpf)} e dígitos verificadores inválidos.`);
    }

    for (const phone of items.phones) {
      let national = phone.replace(/\D/g, "");
      if (national.startsWith("55") && national.length >= 12) national = national.slice(2);
      const { problems, evidence: found } = analyzeBrazilian(national);
      note(!problems.length, problems.length
        ? `Telefone ${phone}: ${problems[0]}`
        : `Telefone ${phone}: ${found.join(" ")}`);
    }
    if (items.phones.length) addSource(source(...DDD_REFERENCE));
    if (items.brCodes.length || items.evps.length || items.emails.length || items.cpfs.length)
      addSource(source(...PIX_REFERENCE));

    let consulted = 0;
    const seenDomains = new Set();
    for (const raw of items.urls) {
      const parsed = linkInput(raw.startsWith("www.") ? `https://${raw}` : raw);
      if (!parsed) {
        note(false, `Endereço com formato inválido: ${raw.slice(0, 80)}.`);
        continue;
      }
      addSource(source(...URL_REFERENCE));
      const host = parsed.host;
      hosts.push(host);
      // Mesma comparação da rota de link: imitação de domínio oficial ou sinais no endereço.
      const compared = compareHost(parsed, officialDomains);
      if (compared.lookalikes.length || compared.signals.length) {
        const detail = [
          ...compared.lookalikes.map(({ entry, reason }) => `parecido com ${entry.domain} (${entry.company}): ${reason}`),
          ...compared.signals,
        ].join("; ");
        linkSignals.push({ id: "link_suspeito", critical: true, label: "Link com sinais de imitação ou risco", trecho: host, advice: "Não abra o link. Digite o endereço oficial no navegador." });
        note(false, `Link para ${host}: ${detail}`);
        continue;
      }
      if (compared.cautions.length) {
        // Hífens, IDN/acentos ou IP isolados: registrados como cautela, não como sinal de golpe.
        note(false, `Link para ${host}: ${compared.cautions.join(" ")}`);
        continue;
      }
      const domain = registrableBrDomain(host);
      if (!domain) {
        const punycode = host.split(".").some((label) => label.startsWith("xn--"));
        const outside = !/(^|\.)br$/.test(host);
        note(outside && !punycode, punycode
          ? `Link para ${host}: usa caracteres internacionais (punycode), comuns em imitações de endereços.`
          : outside
            ? `Link para ${host}: formato válido; domínio fora de .br, registro não consultado.`
            : `Link para ${host}: não é um domínio .br registrável.`);
        continue;
      }
      if (seenDomains.has(domain)) continue;
      seenDomains.add(domain);
      if (consulted >= MAX_DOMAINS) {
        note(false, `Link para ${host}: não consultado (limite de ${MAX_DOMAINS} domínios por mensagem).`);
        continue;
      }
      consulted++;
      try {
        const result = await lookupDomain(host);
        result.sources?.forEach(addSource);
        note(result.status === "format_valid",
          `Link para ${host}: ${result.evidence?.filter((item) => !item.startsWith("Endereço http") && !item.startsWith("Domínio consultado")).join(" ") || result.summary}`);
      } catch {
        note(false, `Link para ${host}: a fonte de registro de domínios não respondeu.`);
      }
    }

    const total =
      items.urls.length + items.brCodes.length + items.evps.length +
      items.emails.length + items.cpfs.length + items.phones.length;
    const valid = total > 0 && allOk;
    const { signals: textSignals, aiMarker } = detectTextSignals(text, items, hosts);
    const signals = [...textSignals, ...linkSignals];
    const aiNote = aiMarker
      ? [`A mensagem traz um marcador explícito de conteúdo gerado por IA: "${aiMarker}". Isso não indica, sozinho, golpe.`]
      : [];
    const noAiInference = "O Confere não deduz uso de inteligência artificial pelo estilo do texto; só reconhece marcadores explícitos.";
    const risk = classifyRisk(signals);
    if (risk.level === "high") {
      return {
        type: "mensagem",
        status: "high_risk",
        analyzedAt: new Date().toISOString(),
        demonstrative: false,
        title: "Mensagem com sinais comuns em golpes",
        summary: `O Confere encontrou ${signals.length} sinal(is) comuns em tentativas de golpe. Os sinais não provam que a mensagem é golpe, mas pedem cautela.`,
        evidence: [
          `Critério: ${risk.reason}`,
          ...signals.map((item) => `Sinal: ${item.label}${item.trecho ? ` (trecho: "${item.trecho}")` : ""}.`),
          ...aiNote,
          ...evidence,
        ],
        sources: [source(...SIGNALS_REFERENCE), ...sources.values()],
        limitations: [
          "Os sinais são reconhecidos por palavras e padrões do texto; o Confere não avalia a intenção de quem enviou.",
          noAiInference,
          "O texto não foi gravado nem enviado a serviços externos; apenas domínios .br extraídos podem ser consultados no RDAP do Registro.br.",
        ],
        recommendations: [...new Set(signals.map((item) => item.advice))],
      };
    }
    if (risk.level === "caution") {
      const [only] = signals;
      return {
        type: "mensagem",
        status: "inconclusive",
        analyzedAt: new Date().toISOString(),
        demonstrative: false,
        title: "Mensagem com um ponto de atenção",
        summary: `O Confere encontrou um sinal isolado (${only.label.toLowerCase()}). Ele também aparece em mensagens legítimas e, sozinho, não indica golpe.`,
        evidence: [
          `Ponto de atenção: ${only.label}${only.trecho ? ` (trecho: "${only.trecho}")` : ""}.`,
          `Critério: ${risk.reason}`,
          ...aiNote,
          ...evidence,
        ],
        sources: [source(...SIGNALS_REFERENCE), ...sources.values()],
        limitations: [
          "Os sinais são reconhecidos por palavras e padrões do texto; o Confere não avalia a intenção de quem enviou.",
          noAiInference,
          "O texto não foi gravado nem enviado a serviços externos; apenas domínios .br extraídos podem ser consultados no RDAP do Registro.br.",
        ],
        recommendations: [only.advice],
      };
    }
    return {
      type: "mensagem",
      status: valid ? "format_valid" : "inconclusive",
      analyzedAt: new Date().toISOString(),
      demonstrative: false,
      title: !total
        ? "Nenhum item verificável encontrado"
        : valid
          ? "Formato dos itens da mensagem correto"
          : "Itens da mensagem com problemas ou não conferidos",
      summary: !total
        ? "A mensagem não traz links, códigos Pix, chaves ou telefones reconhecíveis."
        : valid
          ? `${FORMAT_VALID_NOTICE} Foram conferidos ${total} itens (links, códigos Pix, chaves ou telefones); a mensagem em si não foi avaliada.`
          : `Foram encontrados ${total} itens, e ao menos um tem problema de formato ou não pôde ser conferido. Isso não indica se a mensagem é golpe.`,
      evidence: [...(total ? ["Nenhum sinal de golpe reconhecido no texto."] : []), ...aiNote, ...evidence],
      sources: [...sources.values()],
      limitations: [
        "O Confere conferiu o formato dos itens e procurou sinais conhecidos de golpe no texto; não encontrar sinais não garante que a mensagem é segura.",
        noAiInference,
        "O texto não foi enviado a serviços externos; apenas domínios .br extraídos foram consultados no RDAP do Registro.br.",
      ],
      recommendations: [
        "Desconfie de urgência, prêmios e pedidos de pagamento ou de dados. Confirme pelo canal oficial, sem usar os contatos da mensagem.",
      ],
    };
  };
}
