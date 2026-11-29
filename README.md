# Confirme

**Antes de confiar, confirme.** Plataforma pública de segurança digital. Autora: **Gisele e Matheus**.

## Executar

Requer Node.js 22.12 ou superior (Node 24 recomendado).

```powershell
cd C:\Users\Gisele\OneDrive\Documentos\Github\Confere
npm install
npm run dev
```

Abra a URL local exibida pelo Vite. Para produção: `npm run build`. Para conferir a compilação: `npm run preview`. Testes de validação: `npm test`.

## Stack e organização

React, TypeScript, Vite, Tailwind CSS, React Router, Lucide, Inter local e ZXing para leitura de QR Code. Páginas em `src/pages`, componentes em `src/components`, conteúdo em `src/data`, serviços REST em `src/services`, hooks em `src/hooks`, tipos em `src/types`, demonstrações em `src/mocks` e validações em `src/utils`. As sete modalidades usam um formulário reutilizável configurado por tipo, sem duplicação de páginas equivalentes.

## Escopo do MVP

As rotas `/`, `/verificar/link`, `/verificar/mensagem`, `/verificar/pix`, `/verificar/documento`, `/verificar/telefone`, `/verificar/empresa`, `/verificar/autenticidade`, `/resultado`, `/como-funciona`, `/sobre` e 404 estão implementadas.

Sem API configurada, **todas as respostas são exemplos fictícios**, por padrão inconclusivos. O seletor de resultados demonstra os três estados sem classificar o conteúdo fornecido. Nenhum dado da verificação é enviado, persistido ou registrado em logs pela aplicação nesse modo. A navegação mantém o resultado apenas no estado da sessão da página; uma entrada direta sem resultado oferece iniciar nova consulta.

Arquivos são validados por extensão, assinatura inicial e tamanho (10 MB por padrão). Imagens têm pré-visualização local; PDFs não são executados nem exibidos em iframe. Não há OCR, validação de assinatura, análise de malware, reputação ou consulta cadastral nesta fase. Validação local não substitui validação no servidor. QR Codes são decodificados localmente por câmera ou imagem: isso **não autentica um pagamento**. A câmera exige contexto seguro (HTTPS ou localhost), permissão e hardware compatível.

## API futura

Copie `.env.example` para `.env.local` e configure `VITE_API_BASE_URL` somente quando existir um serviço real. A aplicação envia `POST /verify/{tipo}` com `FormData` (`value`, `method` e `file`, se aplicável). Os tipos de rota são os mesmos em português listados acima. O contrato está em `src/types/verification.ts`: identificador, tipo, status, título, resumo, evidências, fontes, limitações, recomendações, data e indicador demonstrativo. Dados cadastrais podem ser enviados no objeto opcional `company`.

O back-end deve validar uploads integralmente, aplicar limites, proteger dados e fundamentar os resultados em fontes autorizadas. Somente configure `demonstrative: false` quando a consulta tiver sido realmente executada. A interface não finge progresso de consultas inexistentes. O serviço tem cancelamento e tempo limite de 20 segundos. Variáveis `VITE_*` são públicas: não inclua segredos.

Ao hospedar, configure fallback de SPA para `index.html` nas rotas do React Router. Fontes e ícones são empacotados localmente. Não há publicação automática ou serviço externo contratado.

## Design e verificação

Identidade, textos e fluxos seguem o briefing fornecido. Referência: https://www.figma.com/design/z92YJ38D2EmcF8KmD72Skg. A consulta ao Figma foi bloqueada pelo limite do plano MCP; a fidelidade às telas originais ainda precisa de comparação com acesso disponível. O nome do produto é **Confirme**; o diretório **Confere** foi mantido conforme solicitado.

Licenças das bibliotecas permanecem nos respectivos pacotes. Não há histórico ou metadados de autoria artificialmente criados.
