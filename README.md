# Confere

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

Arquivos são validados por extensão, assinatura inicial e tamanho (10 MB por padrão). Imagens têm pré-visualização local; PDFs não são executados nem exibidos em iframe. OCR, verificação de assinatura, análise de malware e reputação seguem fora do MVP. A câmera para leitura local de QR Code exige HTTPS ou localhost, permissão e hardware compatível.

## Consulta de CNPJ

Para habilitar a consulta local, copie `.env.example` para `.env.local`, defina `VITE_API_BASE_URL=/api`, execute `npm run dev:api` e, em outro terminal, `npm run dev`. O Vite encaminha `POST /api/verify/empresa` ao servidor em `127.0.0.1:8787`. A consulta aceita CNPJ numérico e alfanumérico, com ou sem máscara. A busca por nome e as demais modalidades continuam demonstrativas.

O formulário envia apenas `value` e `method=cnpj` em multipart. O backend encaminha somente o CNPJ normalizado à BrasilAPI, com o User-Agent fixo `Confere/0.2.0 (verificação de CNPJ; sem dados pessoais)`, sem imitar navegador. A fonte tem prazo de 5 segundos e limite de 256 KiB por resposta. O servidor usa cache em memória por até 60 segundos, sem gravar consultas ou registrar entradas em logs. O cliente usa o contrato `VerificationResult` em `src/types/verification.ts` e o limite de 20 segundos. Variáveis `VITE_*` são públicas.

Cadastro ativo na fonte confirma apenas a situação cadastral informada. Resposta insuficiente ou ausência de cadastro na base gera resultado inconclusivo. Falha da fonte gera erro de serviço. Rode `npm run test:api` para testar o backend com a fonte simulada.

Ao hospedar, configure fallback de SPA para `index.html` nas rotas do React Router. Fontes e ícones são empacotados localmente. Não há publicação automática ou serviço externo contratado.

## Design e verificação

Identidade, textos e fluxos seguem o briefing fornecido. Referência: https://www.figma.com/design/z92YJ38D2EmcF8KmD72Skg. A consulta ao Figma foi bloqueada pelo limite do plano MCP. A comparação visual com as telas originais segue pendente. O nome público do produto é **Confere**.

Licenças das bibliotecas permanecem nos respectivos pacotes. Não há histórico ou metadados de autoria artificialmente criados.
