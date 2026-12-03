import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { VerificationForm } from "./VerificationForm";
import { isUnavailableQuery } from "../../services/api";
import type { VerificationType } from "../../types/verification";

function render(type: VerificationType) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <VerificationForm type={type} />
    </MemoryRouter>,
  );
}

describe("consultas sem fonte real", () => {
  it("isUnavailableQuery: documento e empresa por nome, não CNPJ", () => {
    expect(isUnavailableQuery("documento")).toBe(true);
    expect(isUnavailableQuery("empresa", "nome")).toBe(true);
    expect(isUnavailableQuery("empresa", "cnpj")).toBe(false);
    expect(isUnavailableQuery("link", "colar")).toBe(false);
  });

  it.each(["documento"] as const)("%s mostra o aviso e desabilita o envio", (type) => {
    const html = render(type);
    expect(html).toContain("Consulta real indisponível");
    expect(html).toContain("A análise de documentos ainda não está integrada.");
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled/);
    expect(html).not.toContain("Consulta indisponível. Nenhuma API");
  });
});

describe("campo de Pix com empresa", () => {
  it("não aparece sem LAB_MODE", () => {
    const html = render("pix");
    expect(html).not.toContain("Empresa que deveria receber");
  });
});

describe("CNPJ mostra o campo de nome", () => {
  it("empresa por CNPJ mostra Nome informado (opcional)", () => {
    const html = render("empresa");
    expect(html).toContain("Nome informado (opcional)");
    expect(html).not.toMatch(/<button[^>]*type="submit"[^>]*disabled/);
  });
});

