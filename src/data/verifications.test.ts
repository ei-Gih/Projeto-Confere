import { describe, expect, it } from "vitest";
import { methodology } from "./verifications";

describe("methodology — descreve o que é real e o que é demonstração", () => {
  it("não afirma que todas as modalidades são demonstrativas", () => {
    for (const m of methodology) {
      expect(m.sources).not.toMatch(/Nenhuma fonte externa integrada/);
      expect(m.criteria).not.toMatch(/exemplos fixos, independentes/);
    }
  });

  it("cita o que é consultado de fato por modalidade", () => {
    const byType = Object.fromEntries(methodology.map((m) => [m.type, m.sources]));
    expect(byType.empresa).toMatch(/BrasilAPI/);
    expect(byType.link).toMatch(/Registro\.br/);
    expect(byType.documento).toMatch(/Nenhuma fonte externa/);
  });
});
