import { describe, it, expect, vi } from "vitest";
import { demoResult } from "../services/api";
import {
  validateInput,
  validCnpj,
  phoneMask,
  cnpjMask,
  validateFile,
} from "./validation";
describe("Validações de entrada", () => {
  it("rejeita protocolos executáveis e credenciais em links", () => {
    for (const url of [
      "javascript:alert(1)",
      "file:///etc/passwd",
      "https://user:pass@example.com",
    ])
      expect(validateInput("link", url, "")).not.toBe("");
    expect(validateInput("link", "https://example.com", "")).toBe("");
  });
  it("valida dígitos verificadores de CNPJ", () => {
    expect(validCnpj("11.222.333/0001-81")).toBe(true);
    expect(validCnpj("11.222.333/0001-82")).toBe(false);
    expect(validCnpj("00.000.000/0000-00")).toBe(false);
  });
  it("aplica máscaras sem perder os dígitos", () => {
    expect(phoneMask("11999999999")).toBe("(11) 99999-9999");
    expect(cnpjMask("11222333000181")).toBe("11.222.333/0001-81");
  });
  it("mantém letras do CNPJ alfanumérico e valida os dígitos verificadores", () => {
    expect(cnpjMask("00000000e08g12")).toBe("00.000.000/E08G-12");
    expect(validCnpj("00.000.000/E08G-12")).toBe(true);
    expect(validCnpj("00.000.000/E08G-13")).toBe(false);
  });
  it("exige documento e conteúdo", () => {
    expect(validateInput("documento", "", "")).not.toBe("");
    expect(validateInput("mensagem", "  ", "")).not.toBe("");
  });
  it("rejeita arquivo com extensão disfarçada", async () => {
    const file = new File(["<script>alert(1)</script>"], "documento.pdf", {
      type: "application/pdf",
    });
    expect(await validateFile(file)).not.toBe("");
  });
  it("não aplica exemplos a dados reais", () => {
    for (const status of [
      "verified",
      "format_valid",
      "inconclusive",
      "high_risk",
    ] as const) {
      const result = demoResult("link", status);
      expect(result.demonstrative).toBe(true);
      expect(result.sources).toHaveLength(0);
      expect(result.summary).toContain("não foi classificado");
    }
  });
});

describe("CNPJ fictício do laboratório", () => {
  it("isLabCnpj reconhece só o padrão XX.XXX.XXX/0001-NN", async () => {
    const { isLabCnpj } = await import("./validation");
    expect(isLabCnpj("XX.XXX.XXX/0001-11")).toBe(true);
    expect(isLabCnpj("XX.XXX.XXX/0002-11")).toBe(false);
    expect(isLabCnpj("11.222.333/0001-81")).toBe(false);
  });
  it("fora do laboratório, o CNPJ fictício é recusado", async () => {
    const { validateInput } = await import("./validation");
    expect(validateInput("empresa", "XX.XXX.XXX/0001-11", "cnpj")).toMatch(/CNPJ válido/);
  });
  it("com VITE_CONFERE_LAB=1 (sem produção), o CNPJ fictício é aceito", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_CONFERE_LAB", "1");
    const { validateInput } = await import("./validation");
    expect(validateInput("empresa", "XX.XXX.XXX/0001-11", "cnpj")).toBe("");
    expect(validateInput("empresa", "11.222.333/0001-82", "cnpj")).toMatch(/CNPJ válido/);
    vi.unstubAllEnvs();
  });
});
