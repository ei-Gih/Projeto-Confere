import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ResultCard, completeSources, safeUrl } from "./ResultCard";
import {
  FORMAT_VALID_FIXED,
  FORMAT_VALID_NOTICE,
  type VerificationResult,
} from "../../types/verification";

const base: VerificationResult = {
  id: "t-1",
  type: "link",
  status: "inconclusive",
  title: "Resultado inconclusivo",
  summary: "Não foi possível confirmar as informações.",
  evidence: ["Endereço analisado: exemplo.com."],
  sources: [],
  limitations: ["O site não foi aberto nem analisado."],
  recommendations: ["Confirme pelo canal oficial."],
  analyzedAt: "2026-11-29T12:00:00.000Z",
  demonstrative: false,
};

function render(overrides: Partial<VerificationResult> = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <ResultCard result={{ ...base, ...overrides }} />
    </MemoryRouter>,
  );
}

describe("ResultCard — resultado simples e acessível", () => {
  it("não mostra a seção técnica na tela inicial e deixa detalhes fechados", () => {
    const html = render({ sources: [{ name: "Fonte", url: "https://example.com", checkedAt: "2026-11-29T12:00:00Z" }] });
    expect(html).not.toContain("De onde vieram essas informações");
    expect(html).toContain("<summary>Ver mais detalhes</summary>");
    expect(html).not.toMatch(/<details open/);
    expect(html).not.toContain("Fontes consultadas");
  });

  it("não mostra lista de fontes nem links externos na tela", () => {
    const html = render({
      status: "verified",
      title: "Origem verificada",
      sources: [{ name: "Fonte de teste", url: "https://example.com/fonte", checkedAt: "2026-11-29T12:00:00Z" }],
    });
    expect(html).toContain('class="result-heading verified"');
    expect(html).not.toContain("Fonte de teste");
    expect(html).not.toContain('href="https://example.com/fonte"');
  });

  it("não usa verde quando falta fonte completa ou evidência", () => {
    const noSource = render({ status: "verified", sources: [] });
    const noEvidence = render({ status: "verified", evidence: [], sources: [{ name: "Fonte", url: "https://example.com", checkedAt: "2026-11-29T12:00:00Z" }] });
    expect(noSource).toContain('class="result-heading neutral"');
    expect(noEvidence).toContain('class="result-heading neutral"');
  });

  it("mostra o aviso de formato uma vez, sem bloco repetido", () => {
    const html = render({
      status: "format_valid",
      title: "Formato válido",
      summary: `${FORMAT_VALID_NOTICE} Complemento técnico que não deve aparecer.`,
    });
    expect(html).toContain(FORMAT_VALID_FIXED);
    expect(html.slice(0, html.indexOf("<details"))).not.toContain("Complemento técnico");
    expect(html).toContain("Complemento técnico");
    expect(html).not.toContain("layer-format");
  });

  it("mantém situação irregular separada de alto risco e de origem verificada", () => {
    const html = render({ status: "irregular_source", title: "Situação cadastral irregular" });
    expect(html).toContain('class="result-heading irregular_source"');
    expect(html).not.toContain('class="result-heading high_risk"');
    expect(html).not.toContain('class="result-heading verified"');
  });

  it("não chama um formato correto de verificado", () => {
    const html = render({ status: "format_valid", title: "Formato válido" });
    expect(html).not.toMatch(/Verificado com fonte/i);
    expect(html).toContain("Formato válido");
  });

  it("resume os achados e limites visíveis", () => {
    const html = render({
      evidence: ["Primeiro achado", "Segundo achado", "Terceiro achado", "Quarto achado"],
      limitations: ["A lista local é um exemplo mantido manualmente.", "O site não foi aberto nem analisado.", "Limite extra."],
    });
    expect(html).toContain("O que encontramos");
    expect(html).toContain("O que falta confirmar");
    expect(html).toContain("Nossa lista de endereços pode estar incompleta.");
    const visible = html.slice(0, html.indexOf("<details"));
    expect(visible).not.toContain("Limite extra.");
    expect(visible).not.toContain("<li>Quarto achado</li>");
  });

  it.each([
    ["link", "Não abra o link."],
    ["mensagem", "Confirme por outro contato"],
    ["pix", "Confira o nome de quem vai receber"],
    ["telefone", "Desligue e ligue"],
    ["empresa", "Confirme os dados da empresa"],
    ["autenticidade", "Confirme o pedido"],
    ["documento", "Confirme com quem enviou"],
  ] as const)("orienta o próximo passo para %s", (type, text) => {
    const html = render({ type, nextSteps: undefined, recommendations: [] });
    expect(html).toContain("O que fazer agora");
    expect(html).toContain(text);
  });

  it("mantém dicas gerais nos detalhes e orienta o próximo passo", () => {
    const html = render({
      status: "high_risk",
      alertSignals: [{ text: "Pedido de senha ou código.", source: { name: "BCB", url: "https://www.bcb.gov.br/", checkedAt: "2026-11-29T12:00:00Z" } }],
      nextSteps: ["Ligue para o número do cartão."],
    });
    expect(html).toContain("Ligue para o número do cartão.");
    const detailsStart = html.indexOf("<details");
    expect(html.indexOf("Pedido de senha ou código.")).toBeGreaterThan(detailsStart);
    expect(html).toContain("não quer dizer que apareceram no que você enviou");
    expect(html).not.toContain("BCB");
  });

  it("preserva o aviso de exemplo fictício", () => {
    const html = render({ status: "high_risk", demonstrative: true, summary: "Exemplo fictício.", evidence: ["Sinal fictício."], sources: [] });
    expect(html).toContain("Demonstração — exemplo fictício");
    expect(html).toContain("Este resultado não analisa o que você informou.");
  });

  it("deixa dados detalhados da empresa fora do resumo principal", () => {
    const html = render({ type: "empresa", company: { legalName: "Empresa de Teste S/A", cnpj: "00000000000191" } });
    const detailsStart = html.indexOf("<details");
    expect(html.indexOf("Empresa de Teste S/A")).toBeGreaterThan(detailsStart);
    expect(html.indexOf("00000000000191")).toBeGreaterThan(detailsStart);
  });
});

describe("fontes seguras", () => {
  it("recusa protocolo inseguro e links com usuário ou senha", () => {
    expect(safeUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeUrl("https://user:senha@example.com/x")).toBeUndefined();
    expect(safeUrl("https://example.com/x")).toBe("https://example.com/x");
  });

  it("só considera completa a fonte com nome, https e data", () => {
    const full: VerificationResult = {
      ...base,
      sources: [
        { name: "Completa", url: "https://example.com", checkedAt: "2026-11-29T12:00:00Z" },
        { name: "Sem data", url: "https://example.com" },
        { name: "Sem link", checkedAt: "2026-11-29T12:00:00Z" },
      ],
    };
    expect(completeSources(full)).toHaveLength(1);
  });
});
