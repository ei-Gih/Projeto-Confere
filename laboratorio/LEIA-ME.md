# Laboratório de teste do Confere

Este laboratório testa o Confere com dados **fictícios**. Cada caso diz o que você deve colar e o resultado esperado.

## Antes de começar

- Tenha o projeto na sua máquina, com as dependências instaladas (`npm ci`).
- Tenha o Node.js instalado (versão 22.6 ou mais nova).
- Alguns casos usam a internet (consulta de CNPJ e de domínio `.br`). Sem internet, eles aparecem como **pulados**, e isso não é erro do Confere.
- Só o positivo de CNPJ vale com fonte real. O caso `E01` usa um CNPJ público real, rotulado como PÚBLICO REAL, só para testar a fonte.
- Não use dados reais de pessoas ou empresas nos testes.

## Atalho: um comando só (recomendado)

Na pasta do projeto, rode:

```
npm run demo:lab
```

Ele sobe a API (porta 8787) e o site (porta 5173) já com as variáveis do laboratório, e mostra a URL do painel: `http://127.0.0.1:5173/laboratorio`. Para encerrar, aperte `Ctrl+C` no terminal.

- Se aparecer "porta ocupada", feche o programa que usa a porta 8787 ou 5173 e rode de novo. O comando **não encerra** processos de outras pessoas e não inicia nada nesse caso.
- Os passos abaixo mostram a mesma coisa em partes, caso você precise de controle separado.

## Passo 1: subir a API

Abra um terminal na pasta do projeto e rode:

```
node --experimental-strip-types server/index.mjs
```

Quando aparecer `API do Confere em http://127.0.0.1:8787`, a API está pronta. Deixe esse terminal aberto.

## Passo 2: subir o site

Abra outro terminal na mesma pasta e rode:

```
npm run dev
```

Abra no navegador o endereço que aparecer, normalmente `http://127.0.0.1:5173`.

## Passo 3: testar pelo navegador

Para cada caso de `casos.json`:

1. Abra a modalidade no menu (Site ou link, Pix, Telefone, Mensagem, Documento, Empresa, Verificar código de autenticidade).
2. Cole o valor do campo `entrada`. Para o arquivo, use o arquivo indicado em `dados/`.
3. Clique em **Verificar agora** (ou **Consultar empresa**).
4. Confira se o resultado tem o status e o trecho esperados.

Status possíveis:

- **format_valid**: "Formato válido". O formato está correto, mas isso não prova que o conteúdo é legítimo.
- **verified**: "Verificado com fonte". Só aparece quando a fonte confirma.
- **inconclusive**: "Inconclusivo". Algo não pôde ser conferido ou tem problema.
- **high_risk**: "Alto risco". Aparece quando a assinatura de um código não confere, ou no modo laboratório (EXEMPLO FICTÍCIO, seção abaixo).
- **irregular_source**: "Situação irregular na fonte". A fonte cadastral informa que a empresa está baixada, suspensa, inapta ou nula. É um fato da fonte, não prova de fraude.
- **Erro de formulário**: o campo recusa a entrada e mostra uma mensagem, sem chegar ao resultado.

## Passo 4: rodar tudo automaticamente

Com a API no ar, em outro terminal na pasta do projeto:

```
node --experimental-strip-types laboratorio/executar.mjs
```

Opções:

- `--sem-rede`: pula os casos que precisam de internet.
- `--modalidade=link`: roda só uma modalidade (`empresa`, `link`, `pix`, `telefone`, `mensagem`, `autenticidade`, `documento`).

O script só imprime a tabela na tela. Ele não grava arquivos. Os casos marcados como **MANUAL** são de documento e devem ser feitos no navegador (passo 3).

A API aceita 30 consultas por minuto. Se o limite for atingido, o script espera e continua.

## Autenticidade: quando um caso fica PULADO ou FALHOU

Os casos de autenticidade dependem de configuração. A regra é esta:

- **PULADO** = a configuração necessária não existe. O motivo aparece na linha do caso. Não é erro do Confere.
- **FALHOU** = a configuração existe e o resultado divergiu do esperado. Só nesse caso há problema a investigar.

| Caso | O que precisa | Se faltar |
|---|---|---|
| A03 (código de formato errado) | Chave pública **no servidor** (`CONFERE_SIGNING_PUBLIC_KEY` ou `CONFERE_SIGNING_PRIVATE_KEY`) | PULADO: "servidor sem chave configurada" (a API responde 503) |
| A01 (código emitido válido) | Chave **no servidor** + `CONFERE_ISSUER_TOKEN` **no servidor e no terminal do executar**, com o mesmo valor | PULADO: "defina CONFERE_ISSUER_TOKEN" (terminal) ou "servidor sem chave configurada" (servidor sem chave: a emissão responde 404) |
| A02 (assinatura adulterada) | Igual ao A01 | Igual ao A01 |
| A04 (texto que não é código) | Nada | Sempre roda |

Variáveis necessárias:

- `CONFERE_SIGNING_PRIVATE_KEY` (servidor): semente Ed25519 de 32 bytes em base64url. Com ela, o servidor também emite códigos.
- `CONFERE_SIGNING_PUBLIC_KEY` (servidor, alternativa à anterior): chave pública Ed25519 bruta de 32 bytes em base64url. Basta para verificar códigos, sem emitir.
- `CONFERE_ISSUER_TOKEN` (servidor e terminal do executar): senha de emissão com pelo menos 32 caracteres. O valor precisa ser idêntico nos dois lados.

Onde obter: os valores são guardados pela responsável pela chave de assinatura do Confere, que deve entregar a chave pública e, se você for emitir códigos de teste, o token. Não existe valor de exemplo neste laboratório. Se você gerar valores locais para testar, use um gerador aleatório (por exemplo, `node -e` com `crypto.randomBytes`) e guarde-os só em variáveis de ambiente do terminal.

Regras de segurança:

- Não grave esses valores em arquivo do projeto nem no LEIA-ME.
- Não cole os valores no chat, em issues ou em capturas de tela.
- Se os valores vazarem, troque-os e avise a responsável pela chave.

## Passo 5: encerrar

Feche os dois terminais (API e site) com `Ctrl+C`. Confira que a porta 8787 e a 5173 ficaram livres.

## Modo laboratório (EXEMPLO FICTÍCIO, só para apresentação)

Existe um modo de demonstração que **não existe em produção**. Ele serve apenas para mostrar, numa apresentação, um caso de alto risco.

- Ativação: somente com `CONFERE_LAB=1` no **servidor** (ao subir a API) **e** no terminal do executar. O servidor também ignora o modo quando `NODE_ENV=production`, e avisa no console quando ele está ativo.
- Identificador fictício: `laboratorio-fictio@exemplo.invalid`. O domínio `.invalid` é reservado e não existe.
- Com `CONFERE_LAB=1`, esse identificador retorna **alto risco fictício** em Pix e em mensagem.
- Sem a variável (o normal), o mesmo identificador é só um e-mail com formato válido: `format_valid`. Nunca vira alto risco.
- Os casos `X01` e `X02` rodam só com a variável ligada. Os casos `X03` e `X04` rodam só com ela desligada. O outro grupo fica PULADO com o motivo.
- Não use este modo com dados reais de pessoas ou empresas. Os exemplos do laboratório são todos fictícios.
- Não ative `CONFERE_LAB` em nenhum ambiente de produção ou de uso real.

Como rodar os dois modos:

Sem o modo (normal), no Git Bash ou no PowerShell:

```
node --experimental-strip-types server/index.mjs
node --experimental-strip-types laboratorio/executar.mjs
```

Com o modo (apresentação). No Git Bash:

```
CONFERE_LAB=1 node --experimental-strip-types server/index.mjs
CONFERE_LAB=1 node --experimental-strip-types laboratorio/executar.mjs
```

No PowerShell, defina a variável antes de cada comando:

```
$env:CONFERE_LAB = "1"; node --experimental-strip-types server/index.mjs
$env:CONFERE_LAB = "1"; node --experimental-strip-types laboratorio/executar.mjs
```

Para o terminal voltar ao modo normal no PowerShell: `Remove-Item Env:CONFERE_LAB`.

## Painel /laboratorio (EXEMPLO FICTÍCIO, só apresentação)

Com `CONFERE_LAB=1` no servidor e o site rodando (`npm run dev`), abra `http://127.0.0.1:5173/laboratorio`.

- Escolha uma **modalidade** (empresa, link, pix, telefone, mensagem, autenticidade, documento) e uma **situação** (positivo, falso, inconclusivo, formato válido) e clique em **Simular resultado**. São 28 combinações.
- Todo resultado do painel traz o aviso "Demonstração — exemplo fictício" e textos com "Exemplo fictício". Nenhum dado real é consultado.
- Em positivo com fonte, a fonte mostrada é "Exemplo fictício — fonte de laboratório", com endereço `.invalid`.
- Nos cartões de **falso** e **inconclusivo**, não aparece um selo de status. O caso se identifica pelo título e pelo texto de simulação (por exemplo, "Simulação de alto risco" ou "cadastro não localizado"). Os cartões de positivo e formato válido mostram os selos "Verificado com fonte" e "Formato válido".
- Sem `CONFERE_LAB=1` (produção ou uso normal), `/laboratorio` responde **404** e o endpoint `/api/laboratorio/cenarios` também responde 404.

Os casos `C01` (documentação) são conferidos à mão: leia esta seção e confirme que ela diz que o modo é só para apresentação, que é ativado só com `CONFERE_LAB=1`, que não existe em produção e que não usa dados reais.

## Funções novas: passo a passo para o testador

Tudo nesta seção é **fictício**. Os domínios oficiais são uma **lista de exemplo** do Confere, mantida à mão. Ela não é a lista oficial de nenhuma empresa. As empresas e chaves Pix são **bases fictícias** do laboratório.

Antes de começar, suba a API e o site como nos Passos 1 e 2, com as variáveis da tabela. Nenhuma delas é segredo.

| Teste | Variáveis no servidor (API) | Variáveis no site (Vite) |
|---|---|---|
| Links (1) | nenhuma | nenhuma |
| Mensagens (2) | nenhuma | nenhuma |
| Empresa fictícia (3) | `CONFERE_LAB=1` | `VITE_CONFERE_LAB=1` |
| Pix fictício (4) | `CONFERE_LAB=1` | `VITE_CONFERE_LAB=1` (mostra o campo de empresa) |
| Telefone fictício (5) | `CONFERE_LAB=1` | `VITE_CONFERE_LAB=1` |
| Painel (6) | `CONFERE_LAB=1` | `VITE_CONFERE_LAB=1` |

### (1) Links com domínios oficiais de exemplo

Abra **Site ou link**, cole cada endereço e clique em **Verificar agora**.

| Digite | Deve aparecer | NÃO deve aparecer |
|---|---|---|
| `https://www.correios.com.br` | "Domínio consta na lista de exemplo" e "pertence a correios.com.br" | um selo de "seguro" ou "golpe" |
| `https://www.bb.com.br` | "Domínio consta na lista de exemplo" (Banco do Brasil) | — |
| `https://www.caixa.gov.br` | "Domínio consta na lista de exemplo" (Caixa) | — |
| `https://www.nubank.com.br` | "Domínio consta na lista de exemplo" (Nubank) | — |
| `https://www.gov.br` | "Domínio consta na lista de exemplo" (Governo Federal) | — |
| `https://www.mercadolivre.com.br/ofertas` | "Domínio consta na lista de exemplo" (Mercado Livre) | — |
| `https://mercado-livre-ofertas.example` (**parecido**) | "Endereço com sinais de imitação ou risco" e a lista de sinais | "Domínio consta na lista de exemplo" |

**Link com credenciais** (usuário e senha no endereço): digite `https://usuario:senhateste@www.mercadolivre.com.br`. No navegador, o formulário **recusa antes do envio**: "Informe um endereço http ou https válido, sem credenciais." Esse é o comportamento da tela. O resultado de alto risco vem da API, e você o vê pelo terminal (casos `L04` e `L08` do `executar.mjs`), que devolvem "Endereço com sinais de imitação ou risco". Não use credenciais reais.

Os endereços acima são só de teste: nenhum precisa estar no ar.

### (2) Mensagens com sinais de golpe, e a mensagem com IA marcada

Abra **Mensagem**, cole o texto e clique em **Verificar agora**.

**Mensagem com sinais de golpe:** cole `Urgente! Pague agora o boleto para liberar sua conta: https://mercado-livre-ofertas.example`

- Deve aparecer: "Mensagem com sinais comuns em golpes", com a lista "Sinal: Urgência ou prazo curto (trecho: "urgente")" e outros sinais.
- NÃO deve aparecer "Formato válido" como resultado final. O aviso é de cautela, não um veredito.

**Mensagem com IA marcada:** cole `X-AI-Generated: sim Confirme seu cadastro em https://www.correios.com.br`

- Deve aparecer: "Formato dos itens da mensagem correto" e, nas evidências, a linha "A mensagem traz um marcador explícito de conteúdo gerado por IA: "X-AI-Generated: sim". Isso não indica, sozinho, golpe."
- NÃO deve aparecer o marcador tratado como prova de golpe. O status continua sendo de formato.

### (3) Empresa com CNPJ fictício (`XX`)

Use as variáveis da tabela. Abra **Empresa**, escolha **CNPJ** e digite:

- `XX.XXX.XXX/0001-11`: deve aparecer "Exemplo fictício — cadastro ativo na base". NÃO deve aparecer "Verificado com fonte" com uma fonte real (Receita ou BrasilAPI).
- `XX.XXX.XXX/0001-12`: deve aparecer "Exemplo fictício — situação irregular na fonte" e "suspenso". NÃO deve aparecer "ativo".

**Campo de nome:** no modo CNPJ aparece o campo **"Nome informado (opcional)"**, em qualquer modo do site (com ou sem laboratório). Digite o CNPJ no campo CNPJ e o nome no campo opcional. Os casos abaixo também podem ser rodados pelo terminal, com `F06` e `F07`:

```
node --experimental-strip-types laboratorio/executar.mjs --modalidade=empresa
```

- Nome divergente (`F06`, `F07`): deve aparecer "Exemplo fictício — Nome informado não corresponde ao cadastro" (inconclusivo). NÃO deve aparecer "Verificado".
- Nome que confere (`F08`): o nome informado é a razão social `BRISA ELETRONICOS FICTICIOS LTDA`. Deve aparecer "coincide com a razão social", com "cadastro ativo na base". NÃO deve aparecer "não corresponde".

### (4) Pix com chave fictícia e a empresa informada

Abra **Pix ou QR Code**, escolha **Copia e cola** e digite a chave `pagamentos@oficina-horizonte.invalid`.

- Com `VITE_CONFERE_LAB=1`, aparece o campo **"Empresa que deveria receber (opcional)"** ao lado da chave. Fora do laboratório, o Pix não mostra esse campo. Os casos `X05` e `X06` também rodam pelo terminal:

```
node --experimental-strip-types laboratorio/executar.mjs --modalidade=pix
```

- Empresa certa (`X05`, "Oficina Horizonte Fictícia"): deve aparecer "Exemplo fictício — chave cadastrada da empresa" e "Empresa informada coincide com o cadastro".
- Empresa errada (`X06`, "Padaria Aurora Fictícia"): deve aparecer "Exemplo fictício — chave de outra empresa" e "não coincide com a do cadastro". NÃO deve aparecer "coincide".

### (5) Telefone fictício com DDD 00

Abra **Telefone**, deixe **BR +55** e digite:

- `00900000001` (suspeito): deve aparecer "Exemplo fictício — número suspeito" e "Simulação de alto risco". NÃO deve aparecer "Formato válido" como resultado final.
- `00900000010` (válido na base): deve aparecer "Exemplo fictício — número válido na base", com o selo "Formato válido". NÃO deve aparecer "Verificado com fonte": a base fictícia não é fonte real.

Sem `CONFERE_LAB`, o DDD 00 é recusado como inexistente (caso `T02`). É o esperado no modo normal.

### (6) Painel /laboratorio com o verde simulado

Com as variáveis da tabela, abra `http://127.0.0.1:5173/laboratorio`.

1. Escolha **Modalidade: empresa** e **Situação: positivo**.
2. Clique em **Simular resultado**.

- Deve aparecer o cartão verde **"Verificado com fonte"**, com o título "Exemplo fictício — cadastro ativo na base", a fonte **"Exemplo fictício — fonte de laboratório"** e o aviso "Demonstração — exemplo fictício".
- NÃO deve aparecer uma fonte real (órgão, banco ou empresa verdadeira). O verde é simulado e não comprova nada sobre um CNPJ real.

Sem `CONFERE_LAB=1` no servidor, `/laboratorio` responde **404**.

## O que não é testado aqui

- Documento real: a API não tem rota de documento; a tela informa que a consulta está indisponível e bloqueia o envio. O arquivo é validado localmente por tipo e tamanho, sem análise de conteúdo.
- Busca de empresa por nome: não existe. O campo de nome só compara com um CNPJ informado, nunca faz busca.
- Câmera e QR Code: dependem do aparelho e da permissão do navegador.
- Reputação real de links e de mensagens: a lista local de domínios é apenas uma lista de exemplos; a análise de mensagens usa regras de texto. Não é consulta de reputação.
