# Histórico documental do Confere

## 2026-11-29 - aplicação 0.2.2 - revisão documental 05

- Restaurados os botões de consulta. CNPJ abre como opção padrão e utiliza /api quando a configuração não foi definida. As modalidades sem integração exibem erro ao tentar consultar e não geram resultados.

## 2026-11-29 - aplicação 0.2.1 - revisão documental 04

- Removidos resultados fictícios e seletor de exemplos. CNPJ continua disponível com a BrasilAPI habilitada. As demais verificações não enviam dados nem geram resultados.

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
