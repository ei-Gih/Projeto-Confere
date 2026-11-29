# Confere - instruções permanentes para agentes e IAs

Autora do produto: Gisele. Nome público: Confere.

## Fontes de dados

- Integre somente fontes de custo zero aprovadas para a modalidade.
- Não integre APIs pagas, de contrato, com cobrança por consulta ou que exijam conta com cartão.
- Antes de integrar uma fonte, confirme nas páginas oficiais que o uso é gratuito e permitido para o caso do Confere, e registre a data da consulta.

## Documentação obrigatória em cada entrega

Por solicitação explícita de Gisele, toda atualização entregue ou nova versão do projeto deve incluir um PDF atualizado da documentação, adequado para levar o trabalho a outras IAs. A regra vale também para alterações apenas documentais. Não é necessário gerar um PDF para cada edição intermediária dentro da mesma entrega.

1. Leia README.md, VALIDACAO.md, docs/DOCUMENTACAO.json e esta instrução antes de alterar o projeto. Consulte docs/BRIEF_ORIGINAL.txt para os requisitos originais; requisitos futuros da usuária prevalecem.
2. Confira o código atual. Atualize docs/DOCUMENTACAO.json com mudanças, arquitetura, contratos, estado real das funcionalidades, testes feitos, limitações e próximos passos. Nunca declare testes não executados ou integrações inexistentes.
3. Registre a entrega em docs/HISTORICO.md. Incremente a revisão documental em toda entrega; atualize a versão da aplicação em package.json quando houver uma nova versão da aplicação. Uma alteração apenas documental não precisa mudar a versão do aplicativo.
4. Gere o PDF pelo script scripts/gerar_documentacao.py (dependências em scripts/requirements-docs.txt). Salve o PDF versionado em docs/versoes/ e mantenha docs/Confirme_Documentacao_ATUAL.pdf como cópia idêntica da versão mais recente. Não apague PDFs anteriores.
5. Renderize e confira todas as páginas: acentos, tabelas, quebras, numeração, cortes e sobreposições. Confira também a extração do texto. Se não conseguir gerar ou verificar, explique o bloqueio; não apresente documentação desatualizada como atual.
6. Entregue o link do PDF atualizado com o resumo da alteração. Inclua versão da aplicação, revisão documental e data, com fuso America/Sao_Paulo.

## Continuidade entre IAs

Documente contexto, decisões, estrutura de arquivos, rotas, comandos, variáveis públicas, contrato REST, distinção entre real/demonstrativo/planejado, pendências e critérios de aceite. Preserve autoria, licenças e histórico verdadeiro. O PDF é contexto; para modificar a aplicação é necessário também o código-fonte.

Não inclua credenciais, arquivos .env locais, dados pessoais enviados em verificações, node_modules ou segredos em documentos de compartilhamento. Não invente APIs, fontes de reputação, parceiros ou evidências. Sem API real, todos os resultados permanecem demonstrativos e não classificam o conteúdo informado.

Essas instruções são portáveis, mas nem toda ferramenta lê AGENTS.md automaticamente. Ao transferir o projeto, forneça explicitamente o PDF atual e esta regra à nova IA.
