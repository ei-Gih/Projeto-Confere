import { describe, it, expect } from "vitest";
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
<<<<<<< Updated upstream
=======
<<<<<<< HEAD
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
=======
>>>>>>> 044c760c9788e6fd242e324353ce3b642979eecd
>>>>>>> Stashed changes
});
