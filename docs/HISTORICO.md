# Histórico documental do Confere

<<<<<<< Updated upstream
=======
<<<<<<< HEAD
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
=======
>>>>>>> Stashed changes
## 2026-11-29 - aplicação 0.2.2 - revisão documental 05

- Restaurados os botões de consulta. CNPJ abre como opção padrão e utiliza /api quando a configuração não foi definida. As modalidades sem integração exibem erro ao tentar consultar e não geram resultados.

## 2026-11-29 - aplicação 0.2.1 - revisão documental 04

- Removidos resultados fictícios e seletor de exemplos. CNPJ continua disponível com a BrasilAPI habilitada. As demais verificações não enviam dados nem geram resultados.
<<<<<<< Updated upstream
=======
>>>>>>> 044c760c9788e6fd242e324353ce3b642979eecd
>>>>>>> Stashed changes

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
