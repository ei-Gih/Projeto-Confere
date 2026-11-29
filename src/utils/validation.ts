import type { VerificationType } from "../types/verification";
import { MAX_UPLOAD_BYTES } from "../config";
export const digits = (value: string) => value.replace(/\D/g, "");
export function phoneMask(value: string) {
  const n = digits(value).slice(0, 11);
  return n.length > 6
    ? `(${n.slice(0, 2)}) ${n.slice(2, n.length > 10 ? 7 : 6)}-${n.slice(n.length > 10 ? 7 : 6)}`
    : n.length > 2
      ? `(${n.slice(0, 2)}) ${n.slice(2)}`
      : n;
}
export function cnpjMask(value: string) {
  return digits(value)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}
export function validCnpj(value: string) {
  const n = digits(value);
  if (n.length !== 14 || /^(\d)\1+$/.test(n)) return false;
  const check = (base: string) => {
    let weight = base.length - 7;
    let sum = 0;
    for (const c of base) {
      sum += Number(c) * weight--;
      if (weight < 2) weight = 9;
    }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return (
    check(n.slice(0, 12)) === Number(n[12]) &&
    check(n.slice(0, 13)) === Number(n[13])
  );
}
export function pixKind(value: string) {
  return value.trim().startsWith("000201")
    ? "Código de pagamento Pix (formato aparente)"
    : "Possível chave Pix ou conteúdo de QR Code";
}
export function validateInput(
  type: VerificationType,
  value: string,
  method: string,
  file?: File,
) {
  if (type === "documento")
    return file ? "" : "Selecione um documento antes de continuar.";
  if (!value.trim()) return "Preencha o campo antes de continuar.";
  if (value.length > 10000) return "Use no máximo 10.000 caracteres.";
  if (type === "link") {
    try {
      const url = new URL(value);
      if (
        !["http:", "https:"].includes(url.protocol) ||
        !url.hostname.includes(".") ||
        url.username ||
        url.password
      )
        return "Informe um endereço http ou https válido, sem credenciais.";
    } catch {
      return "Informe o endereço completo, incluindo https://.";
    }
  }
  if (
    type === "telefone" &&
    (digits(value).length < (method === "+55" ? 10 : 6) ||
      digits(value).length > (method === "+55" ? 11 : 15 - method.length + 1))
  )
    return "Confira o número e o código do país.";
  if (type === "empresa" && method === "cnpj" && !validCnpj(value))
    return "Informe um CNPJ válido, com 14 dígitos.";
  if (type === "empresa" && method === "nome" && value.trim().length < 2)
    return "Digite pelo menos dois caracteres.";
  return "";
}
export async function validateFile(file: File, imageOnly = false) {
  if (file.size > MAX_UPLOAD_BYTES)
    return `O arquivo deve ter até ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`;
  const extension = file.name.split(".").pop()?.toLowerCase();
  const allowed = imageOnly
    ? ["jpg", "jpeg", "png"]
    : ["pdf", "jpg", "jpeg", "png"];
  if (!extension || !allowed.includes(extension))
    return (
      "Formato não permitido. Selecione " +
      (imageOnly ? "JPG ou PNG." : "PDF, JPG ou PNG.")
    );
  const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const valid =
    extension === "pdf"
      ? b[0] === 37 && b[1] === 80 && b[2] === 68 && b[3] === 70
      : extension === "png"
        ? b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71
        : b[0] === 255 && b[1] === 216 && b[2] === 255;
  return valid
    ? ""
    : "O conteúdo não corresponde ao formato do arquivo. Escolha outro arquivo.";
}
