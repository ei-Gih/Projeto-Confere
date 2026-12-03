import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ResultCard } from "./ResultCard";
import {
  FORMAT_VALID_FIXED,
  FORMAT_VALID_NOTICE,
  type VerificationResult,
} from "../../types/verification";

const base: VerificationResult = {
  id: "t-1",
  type: "link",
  status: "inconclusive",
  title: "Título de teste",
  summary: "Resumo de teste.",
  evidence: ["Item de teste"],
  sources: [],
  limitations: ["Limitação de teste"],
  recommendations: ["Recomendação de teste"],
  analyzedAt: "2026-11-29T12:00:00.000Z",
  demonstrative: false,
};

function render(overrides: Partial<VerificationResult>) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <ResultCard result={{ ...base, ...overrides }} />
    </MemoryRouter>,
  );
}

describe("ResultCard — modelo de três camadas", () => {
  it("verified com fonte: camada Verificado, cor verde e link da fonte", () => {
    const html = render({
      status: "verified",
      title: "Origem verificada",
      sources: [
        {
          name: "Fonte de teste",
          url: "https://example.com/fonte",
          checkedAt: "2026-11-29T12:00:00.000Z",
        },
      ],
    });
    expect(html).toContain("Verificado com fonte");
    expect(html).toContain("Fonte: Fonte de teste");
    expect(html).toContain('href="https://example.com/fonte"');
    expect(html).toContain("data da consulta:");
    expect(html).toContain('class="result-heading verified"');
    expect(html).not.toContain("layer-format");
  });

  it("verified sem fonte identificada: não usa verde nem a camada Verificado", () => {
    const html = render({ status: "verified", sources: [] });
    expect(html).not.toContain("Verificado com fonte");
    expect(html).toContain('class="result-heading neutral"');
    expect(html).not.toContain('class="result-heading verified"');
  });

  it("format_valid: texto fixo, cor neutra e nunca a palavra verificado", () => {
    const html = render({
      status: "format_valid",
      title: "Formato válido",
      summary: `${FORMAT_VALID_NOTICE} Complemento do servidor.`,
      evidence: ["Chave Pix conferida"],
      sources: [
        {
          name: "Fonte",
          url: "https://example.com",
          checkedAt: "2026-11-29T12:00:00.000Z",
        },
      ],
    });
    expect(html).toContain(FORMAT_VALID_FIXED);
    expect(html).toContain("Confirme pelo canal oficial.");
    expect(html).toContain("O que foi encontrado");
    expect(html).toContain('class="result-heading format_valid"');
    expect(html).not.toContain("Verificado com fonte");
    const layer = html.slice(
      html.indexOf("layer-format"),
      html.indexOf("layer-signs"),
    );
    expect(layer).not.toMatch(/verificad/i);
    expect(html).not.toMatch(/confiável/i);
  });

  it("format_valid não repete o aviso do servidor no resumo", () => {
    const html = render({
      status: "format_valid",
      summary: `${FORMAT_VALID_NOTICE} Complemento.`,
    });
    expect(html.split(FORMAT_VALID_NOTICE).length - 1).toBe(0);
    expect(html).toContain("Complemento.");
  });

  it.each(["verified", "format_valid", "inconclusive", "high_risk"] as const)(
    "%s mostra dicas da modalidade sem tratá-las como sinais detectados",
    (status) => {
      const html = render({ status });
      expect(html).toContain("Cuidados com link ou site");
      expect(html).toContain(
        "Estas são dicas gerais para este tipo de checagem.",
      );
      expect(html).toContain(
        "Confira se o endereço do site está escrito como o oficial.",
      );
      expect(html).toContain("O que fazer agora:");
      expect(html).not.toContain("Sinais comuns de golpe:");
    },
  );

  it("não expõe link de fonte com protocolo não permitido", () => {
    const html = render({
      status: "verified",
      sources: [{ name: "Fonte perigosa", url: "javascript:alert(1)" }],
    });
    expect(html).not.toContain("Verificado com fonte");
    expect(html).not.toContain("javascript:");
  });
});

describe("ResultCard — orientação vinda do back-end", () => {
  it("usa alertSignals e nextSteps quando presentes, com a fonte de cada sinal", () => {
    const html = render({
      status: "format_valid",
      alertSignals: [
        {
          text: "Pedido de senha ou código.",
          source: {
            name: "BCB — Segurança no Pix",
            url: "https://www.bcb.gov.br/",
            checkedAt: "2026-11-30T21:40:00-03:00",
          },
        },
      ],
      nextSteps: ["Ligue para o número do cartão."],
    });
    expect(html).toContain("Pedido de senha ou código.");
    expect(html).toContain("BCB — Segurança no Pix");
    expect(html).toContain("Ligue para o número do cartão.");
    expect(html).not.toContain(
      "Confira se o endereço do site está escrito como o oficial.",
    );
    expect(html).not.toContain(
      "Abra o site digitando o endereço que você já conhece",
    );
  });

  it("sem campos do back-end mostra orientação própria da modalidade", () => {
    const html = render({ status: "inconclusive", type: "pix" });
    expect(html).toContain("Cuidados com pix");
    expect(html).toContain(
      "Esta checagem não confirma quem é o dono da chave Pix.",
    );
    expect(html).toContain(
      "Só confirme o pagamento se reconhecer o destinatário e o valor.",
    );
  });
});

describe("ResultCard — verde exige evidência e fonte completa", () => {
  const complete = {
    name: "Fonte de teste",
    url: "https://example.com/fonte",
    checkedAt: "2026-11-29T12:00:00.000Z",
  };

  it("verified sem evidência não usa verde, mesmo com fonte completa", () => {
    const html = render({
      status: "verified",
      evidence: [],
      sources: [complete],
    });
    expect(html).not.toContain("Verificado com fonte");
    expect(html).toContain('class="result-heading neutral"');
  });

  it("verified com fonte sem data não usa verde", () => {
    const html = render({
      status: "verified",
      sources: [{ name: "Fonte", url: "https://example.com" }],
    });
    expect(html).not.toContain("Verificado com fonte");
  });

  it("verified com fonte sem link seguro não usa verde", () => {
    const html = render({
      status: "verified",
      sources: [
        {
          name: "Fonte",
          url: "ftp://example.com",
          checkedAt: complete.checkedAt,
        },
      ],
    });
    expect(html).not.toContain("Verificado com fonte");
  });

  it("não aceita link com credenciais embutidas", async () => {
    const { safeUrl, completeSources } = await import("./ResultCard");
    expect(safeUrl("https://user:senha@example.com/x")).toBeUndefined();
    expect(safeUrl("https://user@example.com/x")).toBeUndefined();
    expect(safeUrl("https://example.com/x")).toBe("https://example.com/x");
    const html = render({
      status: "verified",
      sources: [{ ...complete, url: "https://user:senha@example.com/x" }],
    });
    expect(html).not.toContain("user:senha");
    expect(html).not.toContain("Verificado com fonte");
    expect(completeSources(base as VerificationResult)).toEqual([]);
  });
});

describe("ResultCard — irregular_source", () => {
  const irregular = {
    title: "Situação irregular na fonte",
    summary: "A fonte informa que este CNPJ está baixado na base consultada.",
    evidence: [
      "Razão social: VARIG AGROPECUARIA S/A",
      "Situação cadastral na fonte: BAIXADA.",
      "Data da situação cadastral na fonte: 1999-01-01",
    ],
    sources: [
      {
        name: "BrasilAPI — CNPJ",
        url: "https://brasilapi.com.br/api/cnpj/v1/06351209000186",
        checkedAt: "2026-12-01T12:00:00.000Z",
      },
    ],
    limitations: ["A situação cadastral não comprova intenção de fraude."],
    company: { legalName: "VARIG AGROPECUARIA S/A", cnpj: "06351209000186" },
  };

  it("renderiza título, resumo, fonte, data e limitação do servidor, com a classe própria", () => {
    const html = render({
      ...irregular,
      status: "irregular_source",
      type: "empresa",
    });
    expect(html).toContain("Situação irregular na fonte");
    expect(html).toContain("A fonte informa que este CNPJ está baixado");
    expect(html).toContain("BrasilAPI — CNPJ");
    expect(html).toContain(
      "A situação cadastral não comprova intenção de fraude.",
    );
    expect(html).toContain('class="result-heading irregular_source"');
    expect(html).not.toContain('class="result-heading verified"');
    expect(html).not.toContain('class="result-heading high_risk"');
  });

  it("não usa a palavra golpe, e fraude só na limitação exigida", () => {
    const html = render({
      ...irregular,
      status: "irregular_source",
      type: "empresa",
    });
    expect(html).not.toMatch(/golpe/i);
    const withoutLimitation = html.replace(
      "A situação cadastral não comprova intenção de fraude.",
      "",
    );
    expect(withoutLimitation).not.toMatch(/fraude/i);
    expect(html).toContain("Cuidados com empresa");
  });
});

describe("ResultCard — caso de laboratório", () => {
  it("high_risk demonstrativo mostra o aviso de exemplo fictício, sem verde", () => {
    const html = render({
      status: "high_risk",
      demonstrative: true,
      title: "Exemplo fictício de alto risco",
      summary: "Exemplo fictício para demonstração.",
      sources: [],
      evidence: ["Exemplo fictício de alto risco."],
    });
    expect(html).toContain("Demonstração — exemplo fictício");
    expect(html).toContain("Exemplo fictício de alto risco");
    expect(html).toContain('class="result-heading high_risk"');
    expect(html).not.toContain("Verificado com fonte");
    expect(html).not.toContain('class="result-heading verified"');
  });
});

describe("ResultCard — simulado do laboratório com base fictícia", () => {
  const base2 = {
    type: "empresa" as const,
    title: "Exemplo fictício — cadastro",
    summary: "Resultado simulado.",
    evidence: ["Exemplo fictício: cadastro conferido."],
    limitations: ["Dado fictício."],
    recommendations: ["Confira por canal oficial."],
    analyzedAt: "2026-12-02T12:00:00.000Z",
    demonstrative: true,
  };
  it("verified com a base fictícia não mostra o selo verde, mostra a fonte e o aviso", () => {
    const html = render({
      ...base2,
      status: "verified",
      sources: [
        {
          name: "Base FICTÍCIA do laboratório (teste) — não é fonte real",
          checkedAt: "2026-12-02T12:00:00.000Z",
        },
      ],
    });
    expect(html).not.toContain("Verificado com fonte");
    expect(html).toContain('class="result-heading neutral"');
    expect(html).toContain("Base FICTÍCIA do laboratório");
    expect(html).toContain("Demonstração — exemplo fictício");
  });
});
