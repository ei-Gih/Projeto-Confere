# Histórico documental do Confere

## 2026-12-03 - aplicação 0.2.4 - revisão documental 18

- Corrigida a capa do PDF de continuidade para usar o slogan vigente: "Antes de confiar, confere." A revisão 17 foi preservada; esta é a cópia atual.
- PDF renderizado e conferido visualmente página por página, com extração de texto nas 10 páginas.

## 2026-12-03 - aplicação 0.2.4 - revisão documental 17

- Simplificada a tela de resultado para leitura rápida em todas as modalidades: removida a seção técnica de fontes da tela principal; achados e limites resumidos; o próximo passo aparece em bloco curto. Dicas gerais ficam nos detalhes e não são apresentadas como sinais detectados.
- Fontes, evidências completas, limitações detalhadas e dados cadastrais permanecem disponíveis no painel fechado "Ver mais detalhes", mantendo transparência sem sobrecarregar a leitura inicial.
- Atualizados testes do cartão de resultado, do laboratório e a documentação. `npm test` 77/77, `npm run test:api` 129/129 e `npm run build` aprovados.
- Inspeção visual do resultado em desktop (1280 px) e mobile (390 px): cartões alinhados, detalhes fechados por padrão e sem rolagem horizontal. Teste em hardware e acessibilidade com pessoas continuam pendentes.
- PDF atualizado e conferido em 10 páginas; revisão 17.

## 2026-12-03 - aplicação 0.2.3 - revisão documental 16

- Fechamento da experiência simplificada: dicas interativas e boas práticas na inicial; slogan “Antes de confiar, confere.”; resumo do resultado em cards com cores por status, evidências, limites e decisão da pessoa.
- Cuidados e próximos passos específicos por modalidade, com aviso de que dicas gerais não são sinais encontrados. Termos técnicos na interface, como “domínio”, foram substituídos por “endereço do site”.
- TypeScript e build de produção aprovados. Testes automatizados e inspeção visual no navegador não foram executados. As imagens antigas do README ainda não mostram estes painéis.
- PDF atualizado e conferido em 10 páginas; extração de texto sem caracteres de substituição, cópia ATUAL idêntica à versão 16.

## 2026-12-03 - aplicação 0.2.3 - revisão documental 15

- A página inicial ganhou uma dica de segurança interativa, boas práticas e uma recomendação, posicionadas ao redor das verificações em telas grandes e empilhadas em telas menores.
- Slogan alterado para “Antes de confiar, confere.” com frase de apoio clara, sem promessa de proteção absoluta.
- Resultado reorganizado em cards: o que foi encontrado e o que ainda não sabemos. Verde fica restrito à origem com fonte completa; laranja indica cautela e vermelho alto risco. A decisão permanece com a pessoa.
- Dicas gerais e próximos passos agora usam orientação própria para cada modalidade; a tela explica que dica geral não significa sinal detectado. Termos de interface trocados para linguagem simples, como “endereço do site”.
- Revisão do código concluída; verificações automatizadas ainda não foram executadas. As capturas antigas do README precisam ser atualizadas para mostrar o novo layout.

## 2026-12-03 - aplicação 0.2.2 - revisão documental 14

- Incluídas duas capturas reais da página inicial e da explicação dos cinco resultados no README.
- Revisado o aviso do formulário de link para explicar a lista local de exemplos, a avaliação de sinais de imitação e o alcance restrito do RDAP.
- Atualizada a documentação com a avaliação independente de 72/100 após a revisão 13 e a verificação final em 390, 768 e 1280 px.
- Validação: `npm test` 77/77; `npm run test:api` 129/129; TypeScript/build aprovados. `npm run demo:lab` conferido em HTTP; serviços parados e caches temporários removidos.

## 2026-12-03 - aplicação 0.2.2 - revisão documental 13

- Ajustado o breakpoint do painel de cinco resultados: desktop exibe três cards e dois centralizados; telas menores mantêm uma coluna.
- A documentação registra a checagem visual, a fonte DataSenado e os limites ainda pendentes, sem atribuir eficácia ao produto.
- Validação: Vitest 77/77, API 129/129, TypeScript e build aprovados; modo laboratório respondeu HTTP 200 no site e HTTP 405 (método esperado) na rota POST-only da API. Serviços desligados.
- Avaliação independente: 72/100, com aumento de 3 pontos sobre 69/100.

## 2026-12-03 - aplicação 0.2.2 - revisão documental 12

- README reescrito para corresponder ao estado real das sete modalidades, aos comandos e às limitações; incluída a fonte DataSenado de 2024 com ressalva de que o dado não mede a eficácia do produto.
- Roteiro de pitch atualizado com a fonte, CNPJ real quando disponível e mensagem de exemplo controlado pelo motor real; corrigidas as fronteiras entre laboratório, demonstração e consulta real.
- Corrigidas descrições de modalidade e casos manuais de laboratório; a página Como funciona agora identifica Documento e busca por nome como indisponíveis.
- Layout dos cinco resultados centralizado em desktop. Corrigidos textos do campo Pix e o comando demo:lab agora aguarda resposta HTTP da API e do site.
- Validação em 03/12/2026: `npm test` 77/77, `npm run test:api` 129/129, TypeScript e build aprovados; demo real iniciada e conferida por HTTP (`API 405` para GET em rota POST-only; site 200), com serviços encerrados depois.
- Avaliação independente após a revisão 11: 69/100 (Impacto 14, Criatividade 13, Validação 15, Relevância 15, Apresentação 12). A revisão 12 implementou correções de apresentação e texto; as revisões 13 e 14 elevaram a avaliação para 72/100.

## 2026-12-03 - aplicação 0.2.2 - revisão documental 11

- Calibração de falsos positivos: na mensagem, alto risco só com sinal crítico ou 2 ou mais sinais; no link, hífens, acentos ou IP isolados viram inconclusivo.
- Conferência de links com lista local de EXEMPLO de domínios (nunca gera verificado), comparação do nome da empresa com o cadastro e sinais de golpe em mensagens.
- verified passa a exigir fonte com link e data. O campo empresa do Pix fica restrito ao laboratório. Bases fictícias e 28 cenários simulados no laboratório.
- Aprovados o build, 77 testes de aplicação e 129 do backend, todos aprovados.

## 2026-12-01 - aplicação 0.2.2 - revisão documental 10

- Novo status irregular_source para CNPJ com situação nula, suspensa, inapta ou baixada na BrasilAPI, com limitação explícita de que a situação cadastral não comprova intenção de fraude. Caso real E07 no laboratório.
- Modo laboratório fictício, ativado só com CONFERE_LAB=1 e nunca em produção, para apresentações.
- A versão da aplicação passou a 0.2.2, a do package.json (commit 044c760). Esta revisão unifica as duas revisões 09 existentes (v0.2.0 e v0.2.2), que foram preservadas.
- Aprovados o build, 52 testes de aplicação e 90 do backend.

## 2026-11-30 - aplicação 0.2.0 - revisão documental 09

- Correções da auditoria: evidência e fonte datada obrigatórias para status conclusivo, limite contado antes do token na emissão, recusa de Sec-Fetch-Site, trim do token e cache de DNS com limite e evicção.
- Documentação: mapa de arquivos com orientacao.mjs e warningSigns.ts, campos nextSteps e alertSignals no contrato, contagens reais de testes e estado da capa atualizado.
- Inclui as correções do Front-end (M1, B2, B3 e documentação de cores) registradas no VALIDACAO.md e no DOCUMENTACAO.json.
- Aprovados o build, 50 testes de aplicação e 79 do backend.

## 2026-11-30 - aplicação 0.2.0 - revisão documental 08

- Chave Ed25519 real e token de emissão gerados localmente, fora do repositório. Documentadas só a chave pública e o identificador (k = efb0a91acc730ea1). A emissão e a verificação foram testadas sem rede e ponta a ponta com o servidor local, com resultado verified.
- O .gitignore passou a cobrir qualquer .env.* local. Canais oficiais seguem fora do MVP.

## 2026-11-30 - aplicação 0.2.0 - revisão documental 07

- Campos opcionais nextSteps e alertSignals por modalidade, com fontes datadas do Banco Central e da Polícia Federal/CERT.br. Os status não mudaram.
- Aprovados o build, 42 testes de aplicação e 72 do backend.

## 2026-11-30 - aplicação 0.2.0 - revisão documental 06

- Novas verificações no backend local: Pix (BR Code e chave), telefone (E.164 e DDD pela lista oficial da Anatel), mensagem (extração e checagens, sem enviar o texto) e autenticidade (código assinado Ed25519 e SPF, DMARC e DKIM via DNS sobre HTTPS). Documento fica planejado (fase 5).
- Novo status format_valid, com texto fixo obrigatório, para checagens que só confirmam formato. Fontes passam a trazer a data da consulta.
- Aprovados o build, 32 testes de aplicação e 68 do backend. Pix, link e telefone foram conferidos no navegador local. Nenhuma chave nem código real foi gerado.

## 2026-11-30 - aplicação 0.2.0 - revisão documental 05

- Adicionada a consulta de link pelo RDAP do Registro.br, só para domínios .br. O resultado é sempre inconclusivo e traz dados públicos de registro, nunca reputação nem dados do titular. As outras buscas, exceto CNPJ, continuam demonstrativas.
- Aprovados o build, 31 testes de aplicação e 29 testes do backend. Uma consulta real com registro.br pelo backend local recebeu HTTP 200. O fluxo no navegador e a produção não foram verificados.

## 2026-11-30 - aplicação 0.2.0 - revisão documental 04

- Achado no navegador: o CNPJ alfanumérico de teste 00000000E08G12 voltava como verificado, com dados que não correspondem ao cadastro real. Agora CNPJ alfanumérico sempre resulta em inconclusivo, com limitação explícita. CNPJ numérico ativo com evidência continua verificado.
- Aprovados o build, 31 testes de aplicação e 11 testes do backend. A correção ainda não foi reconferida no navegador.

## 2026-11-29 - aplicação 0.2.0 - revisão documental 03

- O adaptador BrasilAPI passou a enviar o User-Agent fixo `Confere/0.2.0 (verificação de CNPJ; sem dados pessoais)`. Antes, a fonte recusava com HTTP 403 a identificação padrão do Node.
- Uma consulta real autorizada pelo backend local recebeu HTTP 200 e um resultado com fonte e evidências. O fluxo no navegador e a execução em produção continuam sem homologação.
- Aprovados o build, 31 testes de aplicação e 9 testes do backend, incluindo o cabeçalho enviado.

## 2026-11-29 - aplicação 0.2.0 - revisão documental 02

- Adotado Confere como nome público.
- Adicionada consulta pontual de CNPJ numérico e alfanumérico com backend local e adaptador BrasilAPI. As outras buscas continuam demonstrativas.
- Aprovados o build, 31 testes de aplicação e 8 testes do backend com fonte simulada. O acesso real à fonte recebeu HTTP 403 neste ambiente.

## 2026-11-29 - aplicação 0.1.0 - revisão documental 01

- Criada documentação portátil em PDF com contexto do produto, arquitetura, rotas, contratos, comandos, validações e pendências.
- Registrada a exigência de atualizar o PDF em cada entrega ou nova versão no AGENTS.md.
- Adicionados fonte estruturada JSON, gerador Python e cópia dos requisitos originais.
- Preservado o código da aplicação; esta entrega é documental.
- A compilação e os seis testes aprovados referem-se à entrega anterior do MVP; não foram reexecutados para esta alteração documental.
- Figma e testes interativos de upload, QR Code e câmera continuam com as limitações registradas em VALIDACAO.md.
