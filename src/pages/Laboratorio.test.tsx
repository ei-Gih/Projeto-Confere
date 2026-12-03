import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ResultCard } from "../components/verification/ResultCard";
import { withLabSource } from "./Laboratorio";
import type { VerificationResult } from "../types/verification";

const positive = (over: Partial<VerificationResult> = {}): VerificationResult => ({
  id: "lab-1",
  type: "empresa",
  status: "verified",
  title: "Exemplo fictício — cadastro ativo na fonte",
  summary: "Resultado simulado.",
  evidence: ["Exemplo fictício: cadastro ativo."],
  sources: [],
  limitations: ["Exemplo fictício do laboratório."],
  recommendations: ["Confirme por canal oficial."],
  analyzedAt: "2026-12-02T12:00:00.000Z",
  demonstrative: true,
  ...over,
});

describe("withLabSource — só cenários simulados do laboratório", () => {
  it.each(["empresa", "autenticidade", "documento"] as const)(
    "positivo de %s ganha fonte fictícia rotulada, com URL .invalid e data do cenário",
    (type) => {
      const r = withLabSource(positive({ type }));
      expect(r.sources).toHaveLength(1);
      expect(r.sources[0].name).toMatch(/^Exemplo fictício/);
      expect(r.sources[0].url).toMatch(/\.invalid\/$/);
      expect(r.sources[0].checkedAt).toBe("2026-12-02T12:00:00.000Z");
    },
  );

  it("verificado sem demonstrative (produto real) não recebe fonte", () => {
    const r = withLabSource(positive({ demonstrative: false }));
    expect(r.sources).toHaveLength(0);
  });

  it("não altera outros status", () => {
    const r = withLabSource(positive({ status: "format_valid" }));
    expect(r.sources).toHaveLength(0);
  });

  it("verde aparece no simulado com fonte e aviso de exemplo; sem fonte real continua neutro", () => {
    const green = renderToStaticMarkup(
      <MemoryRouter>
        <ResultCard result={withLabSource(positive())} />
      </MemoryRouter>,
    );
    expect(green).toContain("Verificado com fonte");
    expect(green).toContain('class="result-heading verified"');
    expect(green).toContain("Demonstração — exemplo fictício");
    expect(green).toContain(".invalid/");

    const neutral = renderToStaticMarkup(
      <MemoryRouter>
        <ResultCard result={positive({ demonstrative: false })} />
      </MemoryRouter>,
    );
    expect(neutral).not.toContain("Verificado com fonte");
    expect(neutral).toContain('class="result-heading neutral"');
  });
});
