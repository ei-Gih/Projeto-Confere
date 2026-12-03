import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { HowItWorks } from "./HowItWorks";

describe("Como funciona", () => {
  it("mostra cinco resultados, incluindo situação irregular na fonte", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <HowItWorks />
      </MemoryRouter>,
    );
    expect(html).toContain("Cinco possibilidades de resultado");
    expect(html).toContain("Situação irregular na fonte");
    expect(html).toContain("Isso não comprova intenção de fraude.");
    expect(html.split('class="outcome ').length - 1).toBe(5);
  });
});
