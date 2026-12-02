import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Testes sem rede: `fetch` é sempre simulado. A URL base é lida em
// src/config.ts no carregamento do módulo, então cada teste recarrega o módulo.
async function loadApi(baseUrl: string) {
  vi.stubEnv("VITE_API_BASE_URL", baseUrl);
  vi.resetModules();
  return import("./api");
}

const validResult = {
  id: "ver-1",
  type: "empresa",
  status: "verified",
  title: "Cadastro verificado",
  summary: "Resultado de teste.",
  evidence: ["Evidência de teste"],
  sources: [{ name: "Fonte de teste", url: "https://example.com/fonte" }],
  limitations: ["Limitação de teste"],
  recommendations: ["Recomendação de teste"],
  analyzedAt: "2026-11-29T12:00:00.000Z",
  demonstrative: false,
};

const BASE = "https://api.test.invalid";

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

describe("verify — contrato da resposta", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("envia POST multipart para /verify/{tipo} sem cookies e devolve o resultado válido", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(validResult));
    vi.stubGlobal("fetch", fetchMock);
    const { verify } = await loadApi(BASE);

    const result = await verify("empresa", {
      value: "11222333000181",
      method: "cnpj",
    });

    expect(result).toEqual(validResult);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${BASE}/verify/empresa`);
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("omit");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("value")).toBe("11222333000181");
    expect((init.body as FormData).get("method")).toBe("cnpj");
  });

  it("rejeita resposta cujo tipo não corresponde à consulta", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ ...validResult, type: "pix" })),
    );
    const { verify } = await loadApi(BASE);

    await expect(
      verify("empresa", { value: "11222333000181", method: "cnpj" }),
    ).rejects.toThrow("resposta inválida");
  });
});

describe("verify — resposta malformada", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("JSON inválido vira mensagem de resposta inválida", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{não é json", { status: 200 })),
    );
    const { verify } = await loadApi(BASE);

    await expect(
      verify("empresa", { value: "11222333000181", method: "cnpj" }),
    ).rejects.toThrow("resposta inválida");
  });

  it.each([
    ["status fora da lista", { status: "talvez" }],
    ["tipo de resultado desconhecido", { type: "desconhecido" }],
    ["evidence não é lista de texto", { evidence: [1, 2] }],
    ["analyzedAt inválido", { analyzedAt: "não é data" }],
    ["demonstrative ausente", { demonstrative: undefined }],
    ["dado fictício", { demonstrative: true }],
    [
      "company com officialChannels inválido",
      { company: { officialChannels: "x" } },
    ],
  ])("rejeita resposta com %s", async (_label, override) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ ...validResult, ...override })),
    );
    const { verify } = await loadApi(BASE);

    await expect(
      verify("empresa", { value: "11222333000181", method: "cnpj" }),
    ).rejects.toThrow("resposta inválida");
  });

  it("aceita resposta válida que inclui bloco company opcional", async () => {
    const withCompany = {
      ...validResult,
      type: "empresa",
      company: {
        legalName: "Empresa Teste Ltda",
        cnpj: "11.222.333/0001-81",
        officialChannels: [],
      },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(withCompany)),
    );
    const { verify } = await loadApi(BASE);

    await expect(
      verify("empresa", { value: "11222333000181", method: "cnpj" }),
    ).resolves.toMatchObject({
      company: { legalName: "Empresa Teste Ltda" },
    });
  });
});

describe("verify — erro de fonte e de rede", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([500, 502, 503, 404])(
    "HTTP %i vira mensagem de serviço indisponível",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response("erro", { status })),
      );
      const { verify } = await loadApi(BASE);

      await expect(
        verify("empresa", { value: "11222333000181", method: "cnpj" }),
      ).rejects.toThrow("indisponível");
    },
  );

  it("falha de conexão (TypeError do fetch) vira mensagem de conexão", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const { verify } = await loadApi(BASE);

    await expect(
      verify("empresa", { value: "11222333000181", method: "cnpj" }),
    ).rejects.toThrow("Não foi possível conectar");
  });

  it("tempo esgotado (20 s) cancela a requisição e informa demora", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
    const { verify } = await loadApi(BASE);

    const pending = verify("empresa", {
      value: "11222333000181",
      method: "cnpj",
    });
    const assertion = expect(pending).rejects.toThrow(
      "demorou mais que o esperado",
    );
    await vi.advanceTimersByTimeAsync(20000);
    await assertion;
  });

  it("cancelamento pelo usuário lança AbortError, não mensagem de erro comum", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
    const { verify } = await loadApi(BASE);

    const controller = new AbortController();
    const pending = verify(
      "empresa",
      { value: "11222333000181", method: "cnpj" },
      controller.signal,
    );
    const assertion = expect(pending).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    await assertion;
  });
});

describe("verify — modalidade e evidência", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    { sources: [] },
    { evidence: [] },
    { sources: undefined },
    { evidence: [" "] },
  ])(
    "rebaixa status conclusivo sem fonte ou evidência suficiente",
    async (override) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => jsonResponse({ ...validResult, ...override })),
      );
      const { verify } = await loadApi(BASE);
      await expect(
        verify("empresa", { value: "11222333000181", method: "cnpj" }),
      ).resolves.toMatchObject({
        status: "inconclusive",
        title: "Verificação inconclusiva",
        demonstrative: false,
      });
    },
  );

  it("aceita format_valid com fonte datada e rebaixa sem fonte", async () => {
    const formatValid = {
      ...validResult,
      type: "pix",
      status: "format_valid",
      sources: [
        {
          name: "Regras de formato do BR Code",
          url: "https://www.bcb.gov.br/estabilidadefinanceira/pix",
          checkedAt: "2026-11-30T21:00:00.000Z",
        },
      ],
    };
    const fetchMock = vi.fn(async () => jsonResponse(formatValid));
    vi.stubGlobal("fetch", fetchMock);
    const { verify } = await loadApi(BASE);
    await expect(
      verify("pix", { value: "000201", method: "colar" }),
    ).resolves.toMatchObject({ status: "format_valid" });
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse({ ...formatValid, sources: [] }),
    );
    await expect(
      verify("pix", { value: "000201", method: "colar" }),
    ).resolves.toMatchObject({ status: "inconclusive" });
    fetchMock.mockImplementationOnce(async () =>
      jsonResponse({
        ...formatValid,
        sources: [{ name: "x", checkedAt: "não é data" }],
      }),
    );
    await expect(
      verify("pix", { value: "000201", method: "colar" }),
    ).rejects.toThrow("resposta inválida");
  });

  it("aceita nextSteps e alertSignals opcionais e recusa formatos inválidos", async () => {
    const guidance = {
      nextSteps: ["Fale com a empresa pelos canais oficiais."],
      alertSignals: [
        {
          text: "Perfil que não aparece na página oficial da empresa.",
          source: {
            name: "Polícia Federal e CERT.br — Golpes: Evite Fraudes",
            url: "https://www.gov.br/pf/",
            checkedAt: "2026-11-30T21:40:00-03:00",
          },
        },
      ],
    };
    const fetchMock = vi.fn(async () =>
      jsonResponse({ ...validResult, ...guidance }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { verify } = await loadApi(BASE);
    const call = () =>
      verify("empresa", { value: "11222333000181", method: "cnpj" });
    await expect(call()).resolves.toMatchObject({
      status: validResult.status,
      ...guidance,
    });
    fetchMock.mockImplementationOnce(async () => jsonResponse(validResult));
    await expect(call()).resolves.not.toHaveProperty("nextSteps");
    for (const bad of [
      { nextSteps: "texto" },
      { nextSteps: [1] },
      { alertSignals: [{ text: "x" }] },
      { alertSignals: [{ text: "x", source: { name: 1 } }] },
      {
        alertSignals: [
          { text: "x", source: { name: "y", checkedAt: "não é data" } },
        ],
      },
    ]) {
      fetchMock.mockImplementationOnce(async () =>
        jsonResponse({ ...validResult, ...bad }),
      );
      await expect(call()).rejects.toThrow("resposta inválida");
    }
  });

  it("mantém buscas por nome e modalidades com arquivos no modo local", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { verify } = await loadApi(BASE);
    const results = Promise.all([
      verify("empresa", { value: "Exemplo", method: "nome" }),
      verify("documento", {
        value: "",
        file: new File(["exemplo"], "arquivo.pdf"),
      }),
    ]);
    await vi.advanceTimersByTimeAsync(650);
    expect((await results).map((result) => result.demonstrative)).toEqual([
      true,
      true,
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("isResult — irregular_source", () => {
  it("aceita o status irregular_source do servidor com fonte e evidência", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "ver-irr",
          type: "empresa",
          status: "irregular_source",
          title: "Situação irregular na fonte",
          summary: "A fonte informa que este CNPJ está baixado na base consultada.",
          evidence: ["Situação cadastral na fonte: BAIXADA."],
          sources: [
            { name: "BrasilAPI — CNPJ", url: "https://brasilapi.com.br/x", checkedAt: "2026-12-01T12:00:00.000Z" },
          ],
          limitations: ["A situação cadastral não comprova intenção de fraude."],
          recommendations: ["Confira por canal oficial."],
          analyzedAt: "2026-12-01T12:00:00.000Z",
          demonstrative: false,
          company: { legalName: "VARIG AGROPECUARIA S/A" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { verify } = await loadApi(BASE);
    const result = await verify("empresa", { value: "06351209000186", method: "cnpj" });
    expect(result.status).toBe("irregular_source");
    vi.useRealTimers();
  });
});

describe("verify — caso de laboratório high_risk", () => {
  const body = (over: Record<string, unknown>) => ({
    id: "ver-lab",
    type: "pix",
    status: "high_risk",
    title: "Exemplo fictício de alto risco",
    summary: "Exemplo fictício para demonstração.",
    evidence: [],
    sources: [],
    limitations: ["Dado de laboratório."],
    recommendations: ["Não pague."],
    analyzedAt: "2026-12-01T12:00:00.000Z",
    demonstrative: true,
    ...over,
  });
  it("aceita high_risk demonstrativo sem fonte, sem rebaixar", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(body({}))));
    const { verify } = await loadApi(BASE);
    const result = await verify("pix", { value: "laboratorio-fictio@exemplo.invalid" });
    expect(result.status).toBe("high_risk");
    expect(result.demonstrative).toBe(true);
    vi.useRealTimers();
  });
  it("high_risk real (demonstrative false) sem fonte continua rebaixado", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(body({ demonstrative: false }))));
    const { verify } = await loadApi(BASE);
    const result = await verify("pix", { value: "x" });
    expect(result.status).toBe("inconclusive");
    vi.useRealTimers();
  });
});

describe("verify — simulados do laboratório (demonstrative true com marca)", () => {
  const sim = (status: string, over: Record<string, unknown> = {}) => ({
    id: "lab-sim",
    type: "empresa",
    status,
    title: "Exemplo fictício — cadastro",
    summary: "Resultado simulado.",
    evidence: ["Exemplo fictício: cadastro conferido."],
    sources: [
      { name: "Base FICTÍCIA do laboratório (teste) — não é fonte real", checkedAt: "2026-12-02T12:00:00.000Z" },
    ],
    limitations: ["Dado fictício."],
    recommendations: ["Confira por canal oficial."],
    analyzedAt: "2026-12-02T12:00:00.000Z",
    demonstrative: true,
    ...over,
  });
  for (const status of ["verified", "irregular_source", "inconclusive", "format_valid"]) {
    it(`aceita o simulado ${status} com a base fictícia, sem rebaixar`, async () => {
      vi.useFakeTimers();
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(sim(status))));
      const { verify } = await loadApi(BASE);
      const result = await verify("empresa", { value: "XX.XXX.XXX/0001-11", method: "cnpj" });
      expect(result.status).toBe(status);
      expect(result.demonstrative).toBe(true);
      vi.useRealTimers();
    });
  }
  it("sem a marca, um verified demonstrativo é rejeitado (regra atual de fonte real)", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(sim("verified", { title: "Cadastro", sources: [{ name: "Fonte qualquer" }] })),
      ),
    );
    const { verify } = await loadApi(BASE);
    await expect(verify("empresa", { value: "x", method: "cnpj" })).rejects.toThrow("resposta inválida");
    vi.useRealTimers();
  });
});

describe("verify — campos opcionais enviados", () => {
  it("envia nome (CNPJ) e empresa (Pix) quando preenchidos, sem espaços extras", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => jsonResponse(validResult));
    vi.stubGlobal("fetch", fetchMock);
    const { verify } = await loadApi(BASE);
    const p = verify("empresa", {
      value: "11222333000181",
      method: "cnpj",
      extra: { nome: "  Padaria Exemplo  " },
    });
    await vi.advanceTimersByTimeAsync(10);
    await p;
    const body = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as FormData;
    expect(body.get("nome")).toBe("Padaria Exemplo");
    expect(body.get("method")).toBe("cnpj");
    vi.useRealTimers();
  });
  it("não envia campo opcional vazio", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => jsonResponse({ ...validResult, type: "pix", status: "format_valid" }));
    vi.stubGlobal("fetch", fetchMock);
    const { verify } = await loadApi(BASE);
    const p = verify("pix", { value: "x", method: "colar", extra: { empresa: "   " } });
    await vi.advanceTimersByTimeAsync(10);
    await p.catch(() => undefined);
    const body = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as FormData;
    expect(body.has("empresa")).toBe(false);
    vi.useRealTimers();
  });
});
