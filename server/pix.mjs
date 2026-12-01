// Verificação local de formato Pix: BR Code (EMV/TLV + CRC) ou chave avulsa.
// Não consulta banco nem DICT: formato correto gera "format_valid", nunca
// "verified"; qualquer problema gera "inconclusive".

import { normalizeCnpj } from "../src/utils/cnpj.ts";
import { FORMAT_VALID_NOTICE, source } from "./resultado.mjs";

const MAX_PAYLOAD_LENGTH = 1024;
const GUI_PIX = "br.gov.bcb.pix";
export const PIX_REFERENCE = [
  "Regras de formato do BR Code e do Pix (Banco Central) — conferência local",
  "https://www.bcb.gov.br/estabilidadefinanceira/pix",
];
const LIMITATIONS = [
  "A conferência é só de formato. O Confere não confirma o titular, se a chave está ativa nem se o pagamento é legítimo.",
  "Um código Pix com formato válido pode ser usado em golpes. Confira nome, instituição e valor no aplicativo do seu banco antes de pagar.",
];
const RECOMMENDATIONS = [
  "Antes de confirmar, compare no app do banco o nome do recebedor, a instituição e o valor.",
  "Desconfie de urgência, desconto incomum ou pedido para pagar a pessoa diferente da esperada.",
];

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF, sem reflexão, xorout 0). */
export function crc16(text) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Lê uma sequência TLV EMV (ID 2 dígitos, tamanho 2 dígitos). Lança em erro. */
export function parseTlv(text) {
  const chars = [...text]; // tamanhos contados em caracteres
  const fields = [];
  let i = 0;
  while (i < chars.length) {
    const head = chars.slice(i, i + 4).join("");
    if (!/^\d{4}$/.test(head)) throw new Error(`Campo malformado na posição ${i}`);
    const id = head.slice(0, 2);
    const length = Number(head.slice(2));
    const value = chars.slice(i + 4, i + 4 + length).join("");
    if ([...value].length !== length)
      throw new Error(`Campo ${id} com tamanho declarado maior que o conteúdo`);
    fields.push({ id, value });
    i += 4 + length;
  }
  return fields;
}

const field = (fields, id) => fields.find((item) => item.id === id)?.value;

function validCpf(value) {
  if (!/^\d{11}$/.test(value) || /^(\d)\1{10}$/.test(value)) return false;
  const digit = (length) => {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(value[i]) * (length + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(9) === Number(value[9]) && digit(10) === Number(value[10]);
}

/** Classifica o formato de uma chave Pix, sem confirmar existência. */
export function pixKeyKind(raw) {
  const key = String(raw).trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key))
    return "chave aleatória";
  if (/^\+55\d{10,11}$/.test(key)) return "telefone";
  if (key.length <= 77 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return "e-mail";
  if (validCpf(key)) return "CPF";
  if (/^\d{14}$/.test(key) && normalizeCnpj(key)) return "CNPJ";
  return undefined;
}

function result(title, summary, evidence, valid = false) {
  return {
    type: "pix",
    status: valid ? "format_valid" : "inconclusive",
    analyzedAt: new Date().toISOString(),
    demonstrative: false,
    title,
    summary: valid ? `${FORMAT_VALID_NOTICE} ${summary}` : summary,
    evidence,
    sources: [source(...PIX_REFERENCE)],
    limitations: LIMITATIONS,
    recommendations: RECOMMENDATIONS,
  };
}

/** Analisa um BR Code. Devolve { valid, problems, evidence } sem lançar. */
export function analyzeBrCode(payload) {
  const problems = [];
  const evidence = [];
  let fields;
  try {
    fields = parseTlv(payload);
  } catch (error) {
    return { valid: false, problems: [error.message], evidence };
  }
  if (field(fields, "00") !== "01" || fields[0]?.id !== "00")
    problems.push("O código não começa com o indicador de formato 01.");

  const last = fields.at(-1);
  if (last?.id !== "63" || !/^[0-9A-Fa-f]{4}$/.test(last.value ?? "")) {
    problems.push("O campo de CRC (63) não é o último ou é inválido.");
  } else {
    const expected = crc16(payload.slice(0, payload.length - 4));
    if (expected !== last.value.toUpperCase())
      problems.push("O CRC não confere: o código foi alterado ou está incompleto.");
    else evidence.push("CRC-16 do código confere.");
  }

  const account = fields
    .filter((item) => Number(item.id) >= 26 && Number(item.id) <= 51)
    .map((item) => {
      try {
        return parseTlv(item.value);
      } catch {
        return [];
      }
    })
    .find((sub) => field(sub, "00")?.toLowerCase() === GUI_PIX);
  if (!account) {
    problems.push("Não há informação de conta Pix (br.gov.bcb.pix).");
  } else {
    const key = field(account, "01");
    const location = field(account, "25");
    if (key) {
      const kind = pixKeyKind(key);
      evidence.push(
        kind
          ? `Chave Pix no código com formato de ${kind}.`
          : "Chave Pix no código com formato não reconhecido.",
      );
      if (!kind) problems.push("A chave Pix do código tem formato não reconhecido.");
    } else if (location) {
      const host = location.split("/")[0];
      evidence.push(
        `Código dinâmico: os dados de pagamento ficam em ${host} (não consultado pelo Confere).`,
      );
    } else {
      problems.push("O código não traz chave Pix nem endereço de cobrança.");
    }
  }

  const initiation = field(fields, "01");
  if (initiation === "11") evidence.push("Código estático (reutilizável).");
  if (initiation === "12") evidence.push("Código de uso único.");
  if (field(fields, "53") && field(fields, "53") !== "986")
    problems.push("A moeda declarada não é o real (986).");
  const amount = field(fields, "54");
  if (amount) {
    if (/^\d{1,10}(\.\d{1,2})?$/.test(amount))
      evidence.push(`Valor declarado no código: R$ ${amount}.`);
    else problems.push("O valor declarado tem formato inválido.");
  }
  if (field(fields, "58") && field(fields, "58") !== "BR")
    problems.push("O país declarado não é BR.");
  const name = field(fields, "59");
  const city = field(fields, "60");
  if (name) evidence.push(`Nome do recebedor declarado no código: ${name}.`);
  if (city) evidence.push(`Cidade declarada no código: ${city}.`);

  return { valid: problems.length === 0, problems, evidence };
}

/** Verificação Pix por texto colado ou lido do QR Code. */
export function verifyPix(raw) {
  const value = String(raw).trim();
  if (value.startsWith("000201")) {
    const { valid, problems, evidence } = analyzeBrCode(value);
    return valid
      ? result(
          "Formato de código Pix válido",
          "A estrutura e o CRC do código conferem; o recebedor não foi confirmado.",
          ["Estrutura BR Code (EMV) lida sem erros.", ...evidence],
          true,
        )
      : result(
          "Código Pix com problemas de formato",
          "O código não segue o padrão BR Code. Não pague com ele antes de confirmar com quem cobrou.",
          [...problems, ...evidence],
        );
  }
  const kind = pixKeyKind(value);
  return result(
    kind ? "Formato de chave Pix reconhecido" : "Formato não reconhecido",
    kind
      ? `O valor tem formato de chave Pix do tipo ${kind}; a existência da chave e o titular não foram confirmados.`
      : "O valor não é um código Pix (BR Code) nem tem formato de chave Pix reconhecido.",
    kind
      ? [`Formato compatível com chave Pix do tipo ${kind}.`]
      : ["O texto não começa com 000201 e não corresponde a CPF, CNPJ, e-mail, telefone +55 ou chave aleatória."],
    Boolean(kind),
  );
}

/** Aceita o texto bruto para a rota; rejeita vazio ou longo demais. */
export function pixInput(value) {
  if (typeof value !== "string") return;
  const text = value.trim();
  return text && [...text].length <= MAX_PAYLOAD_LENGTH ? text : undefined;
}
