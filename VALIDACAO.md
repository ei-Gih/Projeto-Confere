# Validação da entrega

## Revisão documental 18

- A capa do PDF agora usa o slogan vigente: "Antes de confiar, confere.". A revisão 17 foi preservada como versão anterior.
- PDF atualizado renderizado em 10 páginas; texto extraído de todas as páginas e sem caracteres de substituição. Revisão visual de todas as páginas aprovada.

## Resultado simplificado (revisão 17)

- A tela inicial do resultado ficou mais curta em todas as modalidades: mostra até três achados, até dois limites e um próximo passo específico da modalidade. Dicas gerais ficam em detalhes e são identificadas como cuidados, não como sinais detectados.
- A seção "De onde vieram essas informações" saiu da leitura principal. Fontes, links, datas, evidências completas e dados da empresa permanecem em "Ver mais detalhes", fechado por padrão.
- O aviso de formato válido aparece no resumo uma só vez. O cartão segue diferenciando demonstrações fictícias e exige fonte completa + evidência para usar o estado verde.
- `npm test`: 77/77; `npm run test:api`: 129/129; `npm run build`: aprovado.
- Inspeção visual do resultado em desktop (1280 px) e mobile (390 px): cartões alinhados, detalhes fechados por padrão e sem rolagem horizontal. Teste em hardware e acessibilidade com pessoas continuam pendentes.

## Experiência simplificada (revisão 16)

- Implementada dica interativa na inicial, painel de boas práticas e recomendação. O layout usa laterais em telas largas e empilha os painéis em telas menores.
- Slogan alterado para “Antes de confiar, confere.”. A página inicial e os resultados usam frases mais simples e explicam que a decisão é da pessoa.
- Resultado reorganizado em dois cards: itens encontrados e limites que permanecem. Verde só é usado quando há evidência e fonte completa; cautela usa laranja e alto risco vermelho.
- Sinais e próximos passos são específicos por modalidade. As orientações gerais ficam identificadas como dicas e não como sinais detectados.
- TypeScript e build de produção aprovados. Os testes automatizados e a inspeção visual do navegador não foram executados nesta revisão. As capturas do README são da revisão 14 e ainda não mostram os novos painéis.

## Consulta de CNPJ

- Build de produção e checagem TypeScript aprovados. `npm test`: 31 casos aprovados. `npm run test:api`: 11 casos aprovados com fonte simulada, incluindo o cabeçalho `User-Agent` enviado, sem acesso à rede.
- O proxy local retornou HTTP 200 com fonte e evidências quando exercitado com a BrasilAPI simulada.
- Antes da correção, a consulta pontual pelo proxy local retornava erro de serviço (502). Com o CNPJ de teste 00000000000191, a BrasilAPI respondia HTTP 403 ao cliente HTTP padrão do Node, com ou sem `Accept`. Na mesma máquina e na mesma rede, o `curl` recebia HTTP 200. Causa: a borda da fonte recusava a identificação padrão do Node, não o endereço de rede.
- Com autorização, foi feita uma única consulta real pelo backend local com o `User-Agent` fixo `Confere/0.2.0 (verificação de CNPJ; sem dados pessoais)`. A fonte respondeu HTTP 200. O backend devolveu HTTP 200, com status `verified`, a fonte BrasilAPI, data e 2 evidências. Teste realizado em 29/11/2026, por volta das 17h02 no horário de São Paulo. O adaptador passou a enviar esse cabeçalho fixo, sem imitar navegador. Depois da alteração, não houve nova consulta real.
- Uma nova consulta real única, já com o adaptador alterado, recebeu HTTP 200 da fonte. O backend devolveu `verified` com fonte, data e 2 evidências (30/11/2026, por volta de 17h05 em São Paulo, CNPJ 00000000000191).
- Achado no navegador (Gerente): o CNPJ alfanumérico de teste `00000000E08G12` voltava como `verified`. A BrasilAPI ecoou o identificador com a razão social BANCO DO BRASIL SA, situação ATIVA e início em 2026-07-31. Esses dados não correspondem ao cadastro real, que é o numérico 00.000.000/0001-91. Correção: CNPJ alfanumérico agora sempre resulta em `inconclusive`, com a limitação de que a fonte não confirma esse formato e de que o dado não deve ser usado como prova. CNPJ numérico ativo com evidência continua `verified`. Os dois casos têm testes automatizados sem rede. `npm run test:api` passou a ter 11 casos aprovados.
- A interação no navegador e a execução em produção seguem pendentes. A correção do CNPJ alfanumérico ainda não foi reconferida no navegador.

## Consulta de link (RDAP do Registro.br)

- `npm run test:api`: 29 casos aprovados sem rede (11 de CNPJ e 18 de RDAP). Os testes de RDAP cobrem a extração do host, a rejeição de credenciais, IP, host sem ponto e esquemas diferentes de http/https, a redução ao domínio .br, o host fora de .br sem chamar a fonte, o 404, as falhas 500/503, o JSON inválido, o domínio divergente, o corpo acima de 256 KiB, o redirect bloqueado, o timeout, o User-Agent, o espaçamento com recusa de fila (429), a rota e a garantia de que o status nunca é `verified` nem `high_risk`. Na revisão 06, o link passou a usar `format_valid` (seção "Status format_valid"). `npm test`: 31 casos. Build aprovado.
- Consulta real única pelo backend local (30/11/2026, por volta das 21h09 em São Paulo): POST `/api/verify/link` com `https://registro.br`. A fonte respondeu HTTP 200 (`application/rdap+json`). O backend devolveu HTTP 200, `inconclusive`, `demonstrative: false`, fonte Registro.br — RDAP e 3 evidências: domínio consultado, registro em 1999-02-21 e status EPP `active`. A data da evidência saiu em UTC nessa chamada. Depois foi corrigida para o horário de São Paulo, sem nova consulta real.
- Pendentes: o fluxo no navegador, a produção e a cobertura completa das categorias .br. Domínios de categorias ausentes da lista resultam em "não localizado".

## Pix (fase 1: formato BR Code, local)

- `server/pix.mjs` confere localmente, no servidor, a estrutura TLV EMV, os tamanhos e o CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF, calculado sobre o payload até `6304`, inclusive). Também confere a conta Pix (`br.gov.bcb.pix`), a moeda 986, o país BR, o valor, o código estático ou de uso único e o formato da chave (CPF, CNPJ, e-mail, +55 ou chave aleatória). Não consulta nenhum serviço externo. O host de cobrança de códigos dinâmicos é só citado, sem consulta.
- Status: `format_valid` quando o formato confere; `inconclusive` quando há problema (regra da seção "Status format_valid"). A limitação diz que o Confere não confirma o titular nem se a chave está ativa.
- O CRC confere com o vetor padrão `123456789` → `29B1` e com o exemplo de código estático do manual do Pix (`…6304` → `1D3D`). O exemplo foi reproduzido de memória e não foi conferido na página oficial.
- `npm run test:api`: 40 casos (11 de Pix). `npm test`: 31. Build aprovado. Em uma chamada local pelo backend (`POST /api/verify/pix`, 30/11/2026), o exemplo devolveu HTTP 200 e `inconclusive`. Não há fonte externa para uma checagem real.
- Pendentes: a leitura por câmera e por imagem no navegador e os nomes com acentos (os tamanhos são contados em caracteres).

## Telefone (fase 2: E.164 e DDD, local)

- `server/telefone.mjs` confere o E.164, o DDD vigente, o celular (9 dígitos começando por 9), o fixo (8 dígitos de 2 a 5) e os números não geográficos (0800, 0300, 0303, 0500, 0900). Para outros países, confere só o tamanho E.164. O status é `format_valid` quando o formato confere e `inconclusive` quando há problema, com a limitação de que o Confere não confirma quem usa o número, a operadora nem se ele está ativo. Nenhum serviço externo é consultado na verificação.
- Lista de DDDs: o arquivo oficial da Anatel `https://www.anatel.gov.br/dadosabertos/paineis_de_dados/areastarifarias/pgcn.zip` (Plano Geral de Códigos Nacionais, `Last-Modified` 23/11/2026) foi obtido em 30/11/2026 pelo link de recurso do conjunto "Códigos Nacionais" no dados.gov.br. SHA-256 do ZIP: `25892b568d9e8ec642f966729acb95bd6b55d9fef11c7e82a9ba3451da1681c8`. São 5.571 municípios vigentes e 67 DDDs. A lista embutida foi comparada por script com o CSV, com resultado idêntico. O hotsite antigo da Anatel respondeu 520 e a página da Resolução 749/2022 respondeu 403. Não houve tentativa de contornar.
- `npm run test:api`: 49 casos (9 de telefone). `npm test`: 31. Build aprovado.
- Pendentes: atualizar a lista quando a Anatel alterar o PGCN e testar o formulário no navegador.

## Mensagem (fase 3: extração e checagens de formato)

- `server/mensagem.mjs` extrai links, códigos Pix (BR Code), chaves aleatórias, e-mails, CPFs com máscara e telefones, e aplica as checagens das fases 1 e 2. Para links, consulta o RDAP somente para domínios .br, até 3 por mensagem. Cada item é limitado a 10 por tipo. O texto nunca é enviado a serviços externos. O CPF aparece mascarado na evidência. Uma falha do RDAP não interrompe a análise. O status é `format_valid` só quando há itens e todos passam; do contrário, é `inconclusive`. A rota aceita até 10.000 caracteres, com corpo de até 48 KiB.
- `npm run test:api`: 55 casos (6 de mensagem). `npm test`: 31. Build aprovado.
- Checagem real única pelo backend local (30/11/2026, à noite, horário de São Paulo): uma mensagem com `https://registro.br` e um telefone fixo de exemplo devolveu HTTP 200 e `inconclusive`. O RDAP respondeu com o registro em 1999-02-21 e o status `active`, e o DDD 11 foi reconhecido.
- Pendentes: o teste no navegador e padrões de telefone ou link menos comuns (por exemplo, links encurtados e números sem DDD).

## Status format_valid (revisão 06, decisão do usuário)

- Novo status `format_valid` ("Formato válido") no contrato (`src/types/verification.ts`), no `isResult`, no `ResultCard` (ícone, cor neutra `#33413B` sobre `#EEF1F0`, aviso fixo e título "Itens conferidos"; o verde `#123D32` só aparece em "Verificado com fonte", com evidência e fonte completa: nome, link http(s) sem credenciais e data da consulta), nos exemplos demonstrativos e em "Como funciona" (quatro resultados).
- Texto fixo e obrigatório: "O formato está correto, mas isso não comprova que o conteúdo é legítimo. Confirme pelo canal oficial." O backend o coloca no início do resumo e o front exibe o aviso sempre que o status é `format_valid`.
- Regras: Pix, telefone e mensagem usam `format_valid` quando todas as checagens locais passam e `inconclusive` quando alguma falha. Link fora de .br, sem punycode, usa `format_valid`. Link .br usa `format_valid` quando o RDAP encontra o domínio sem sinais de atenção: o resumo diz que o domínio está registrado, mas que isso não prova que o conteúdo é legítimo. São sinais de atenção o registro há menos de 30 dias, a expiração vencida, um status EPP restritivo e a falta de data de registro. Nenhum desses casos usa `verified`.
- Empresa: CNPJ numérico ativo continua `verified` com fonte; alfanumérico continua `inconclusive`. Autenticidade: veja a fase 4.
- Fontes: todas as fontes devolvidas pelo backend trazem nome, link oficial (quando existe) e `checkedAt`, a data da consulta, exibida como "consultada em". O cliente rebaixa para `inconclusive` qualquer status diferente de inconclusivo sem fonte ou evidência, e recusa `checkedAt` inválido. Nenhum texto qualifica as fontes. A busca pela palavra proibida no código, nos testes e na documentação só a encontrou na asserção de teste que impede o seu uso.
- Fluxo no navegador (Vite + backend local, 30/11/2026 por volta das 21h30 em São Paulo): Pix com o exemplo do manual, link `https://registro.br` e telefone `(11) 98765-4321` exibiram `format_valid`, o aviso fixo, as evidências e a fonte com data. "Como funciona" mostrou os quatro resultados.

## Autenticidade (fase 4: código assinado e DNS)

- `server/autenticidade.mjs`: o código tem o formato `CNF1.<payload base64url>.<assinatura Ed25519 base64url>`. O payload mínimo é `{v, k, t, iat, id}`: versão, identificador da chave (16 hex do SHA-256 da chave pública), tipo (`comunicacao`, `email`, `sms` ou `documento`), emissão em segundos e identificador aleatório de 12 bytes. A assinatura cobre `CNF1.<payload>`.
- Resultados: assinatura válida → `verified`, só para o fato de o código ter sido emitido pelo Confere, com limitação explícita. Assinatura inválida com chave conhecida → `high_risk`. Chave desconhecida, estrutura inválida ou emissão no futuro → `inconclusive`. Sem chave pública configurada → HTTP 503. Não há lista de códigos emitidos: um código válido pode ter sido copiado de outra comunicação.
- DNS (SPF, DMARC e DKIM): o Cloudflare DNS over HTTPS (`https://cloudflare-dns.com/dns-query`) é consultado com `Accept: application/dns-json`, `User-Agent` fixo, redirect bloqueado, 5 s, 64 KiB e cache pelo menor TTL, entre 30 e 300 s. O DKIM só é consultado com o seletor, no formato `seletor._domainkey.dominio`. Vira `verified`, só para a origem do domínio e com a ressalva de que não prova a legitimidade da mensagem, quando há um único SPF com `-all`, DMARC com `p=quarantine` ou `p=reject` e chave DKIM publicada no seletor. Qualquer falta, ou política fraca, gera `inconclusive`.
- Emissão: `POST /api/issue/autenticidade` (multipart `value=emitir`, `method=<tipo>`). Fica desativada (404) sem chave privada e token, exige `Authorization: Bearer <CONFERE_ISSUER_TOKEN>` (token de pelo menos 32 caracteres, comparado em tempo constante), recusa requisições com `Origin` e não passa pelo proxy do Vite, que só encaminha `/api/verify`.
- Como gerar e guardar a chave (procedimento; a chave real foi gerada assim na revisão 08, veja "Chave de assinatura real"). Em uma máquina sob seu controle, fora do repositório, execute `node -e "const k=require('crypto').generateKeyPairSync('ed25519').privateKey.export({format:'jwk'});console.log('CONFERE_SIGNING_PRIVATE_KEY='+k.d);console.log('CONFERE_SIGNING_PUBLIC_KEY='+k.x)"`. Para o token, use `node -e "console.log('CONFERE_ISSUER_TOKEN='+require('crypto').randomBytes(32).toString('base64url'))"`. Guarde os valores no cofre de segredos da hospedagem ou em um arquivo de ambiente fora do repositório (por exemplo, `node --env-file=<caminho fora do repo> --experimental-strip-types server/index.mjs`). Nunca grave esses valores em `.env.local`, em commit, em log ou em documento compartilhado. O servidor que só verifica precisa apenas de `CONFERE_SIGNING_PUBLIC_KEY`. A chave privada e o token ficam só no ambiente de emissão. Trocar a chave invalida os códigos antigos, que passam a aparecer como chave desconhecida.
- `npm run test:api`: 68 casos ao fim da revisão 06 (11 de autenticidade, com chaves efêmeras geradas só na memória). `npm test`: 32. Build aprovado.
- Checagem real única de DNS pelo backend local (30/11/2026, por volta das 21h23 em São Paulo): `registro.br`, com 2 consultas DoH com HTTP 200 (`application/dns-json`). Resultado: SPF `-all` e DMARC `p=reject`. O DKIM não foi conferido, por falta de seletor, e o resultado foi `inconclusive`.
- Pendentes: testar no navegador o modo código e conferir o link de documentação da Cloudflare, que respondeu 403 a clientes automatizados.

## Orientação por modalidade (revisão 07)

- Campos opcionais `nextSteps` (até 3 textos) e `alertSignals` (até 4 itens, com texto e fonte com nome, link oficial e `checkedAt`) no contrato e no `isResult`. São orientação, nunca veredito: o backend os acrescenta por modalidade sem alterar status, evidências nem fontes (`server/orientacao.mjs`). Documento e modalidades demonstrativas não recebem orientação.
- Fontes lidas em 30/11/2026: Banco Central, Segurança no Pix (`https://www.bcb.gov.br/estabilidadefinanceira/pix-seguranca`), e Polícia Federal com CERT.br, fascículos Golpes: Evite Fraudes (PDF de 30/03/2026) e Golpes: Não se Deixe Enganar (março/2026), na página de cartilhas da PF. A página `https://www.bcb.gov.br/meubc/golpes` respondeu 404. Os textos são resumos curtos das fontes, sem trechos inventados.
- `npm test`: 42 casos, incluindo a validação dos campos no `isResult`. `npm run test:api`: 72 casos (4 de orientação). Build aprovado. A renderização no front fica com a equipe de Front-end. O cadastro de canais oficiais não foi feito: depende de decisão do usuário.

## Chave de assinatura real (revisão 08)

- Gerada localmente em 30/11/2026, por volta das 21h44 em São Paulo, com `node:crypto` (`generateKeyPairSync('ed25519')` e `randomBytes(32)` para o token), com autorização da usuária repassada pelo Gerente. Não houve site externo nem custo.
- Chave pública (`CONFERE_SIGNING_PUBLIC_KEY`): `6vziM6HsUOT2GRsY-1SUwUudHsKjC0sQ6PeAbPKMobI`. Identificador da chave (`k`): `efb0a91acc730ea1`.
- A chave privada e o token de emissão ficam em um arquivo de ambiente fora do repositório, na pasta do usuário, com acesso restrito ao próprio usuário (ACL sem herança). Nunca entram em código, git, PDF ou mensagens. Uma varredura de 239 arquivos do repositório (sem `node_modules` e `dist`) não encontrou nenhum dos dois valores.
- O `.gitignore` passou a ignorar qualquer `.env.*`, exceto `.env.example`.
- Testes com a chave real, com as variáveis carregadas só no processo de teste, que também rodou o servidor: (1) sem rede, a emissão seguida de verificação deu `verified` e o código com assinatura alterada deu `high_risk`; (2) ponta a ponta com o servidor HTTP local, a emissão sem token deu 401, a emissão com token deu 200 e a verificação em `POST /api/verify/autenticidade` deu HTTP 200, `verified`, título "Código emitido pelo Confere", fonte da chave pública Ed25519, 3 evidências e orientação. Os códigos de teste não foram guardados.
- Canais oficiais: o projeto é um MVP de apresentação. Nenhum cadastro real de empresas foi criado; se for exibido, deve usar dados fictícios rotulados como demonstração.

## Correções da auditoria (revisão 09)

- M1: `enforceEvidence` (`server/resultado.mjs`), aplicado pela rota a toda resposta de verificação, rebaixa para `inconclusive` qualquer `verified`, `format_valid` ou `high_risk` sem evidência não vazia e sem ao menos uma fonte com `name` e `checkedAt` válido.
- M2: em `POST /api/issue/autenticidade`, o limite de 30 requisições por minuto é contado antes da checagem do token. Após 30 tentativas sem token, até o token certo recebe 429.
- M3: o cache de DNS de `server/autenticidade.mjs` remove os expirados a cada inserção e guarda no máximo 500 entradas, descartando a mais antiga.
- B1: a emissão recusa qualquer `Sec-Fetch-Site` (`cross-site`, `same-site`, `same-origin` ou `none`), além de `Origin`, porque só navegadores enviam esse cabeçalho. O tamanho mínimo do token (32) é medido após `trim`.
- Testes: `server/auditoria.node.mjs` (7 casos). `npm run test:api`: 79 casos. `npm test`: 50 casos, incluindo os testes do Front. Build aprovado.

## Situação irregular na fonte e modo laboratório (revisão 10)

- `irregular_source`: CNPJ numérico com situação 1 (NULA), 3 (SUSPENSA), 4 (INAPTA) ou 8 (BAIXADA) na BrasilAPI. O título é "Situação irregular na fonte" e o resumo é "A fonte informa que este CNPJ está <nulo|suspenso|inapto|baixado> na base consultada.". A evidência traz a situação e a data da situação, a fonte vem com `checkedAt` e `limitations[0]` é "A situação cadastral não comprova intenção de fraude.". CNPJ ativo continua `verified`; alfanumérico e não localizado continuam `inconclusive`. O Front incluiu o status no tipo, no `isResult` e na tela.
- Caso real do laboratório (E07): CNPJ público 06.351.209/0001-86 (VARIG AGROPECUARIA S/A). Na consulta de 01/12/2026, às 18h56 de São Paulo, a BrasilAPI informou situação 8 BAIXADA desde 1999-03-10. Pelo backend local, o resultado foi HTTP 200 com `irregular_source`.
- Modo laboratório (`server/laboratorio.mjs`): liga só com `CONFERE_LAB=1` e nunca com `NODE_ENV=production`. Em Pix, mensagem ou link, um valor que contenha `laboratorio-fictio@exemplo.invalid` volta `high_risk` com "Exemplo fictício de alto risco", `demonstrative: true`, sem fonte e sem consulta externa. Desligado, o identificador é texto comum. CNPJ inválido continua recusado.
- `npm run test:api`: 90 casos (CNPJ 17, laboratório 5). `npm test`: 52. Build aprovado.

## Calibração de risco, lista de exemplo de domínios e laboratório (revisão 11)

- Mensagem (`server/sinais.mjs`, `server/mensagem.mjs`): `high_risk` só com sinal crítico (link que imita marca ou traz usuário e senha; pedido de senha ou código junto com pagamento ou link encurtado) ou com 2 ou mais sinais independentes. Um sinal isolado gera `inconclusive` ("Mensagem com um ponto de atenção"). O pedido de senha exige verbo de pedido e ignora negações como "não compartilhe". Casos cobertos: SMS de código legítimo, "esqueceu a senha" e boleto disponível não viram `high_risk`; a mensagem clássica de golpe continua `high_risk`. Uso de IA só é apontado por marcador explícito.
- Link (`server/links.mjs`): comparação local com `server/dominios-oficiais.json`, lista de EXEMPLO (versão 1) que não é a lista oficial das empresas. Imitação de marca ou credencial na URL → `high_risk`. Hífens, IDN ou acento e IP isolados → `inconclusive`. Domínio da lista → `format_valid` ("Domínio consta na lista de exemplo"), nunca `verified`. Fora da lista e sem sinal → RDAP, como antes.
- Regra geral: `verified` só sai com fonte que tenha link https e data da consulta. A fonte da assinatura Ed25519 passou a apontar para a especificação RFC 8032.
- Empresa: campo opcional `nome` comparado com a razão social e o nome fantasia; divergência → `inconclusive`, explicada, sem falar em fraude.
- Pix: o campo `empresa` só tem efeito no laboratório; fora dele, o servidor o descarta e o Front deve ocultá-lo.
- Laboratório (só com `CONFERE_LAB=1`): bases fictícias de empresas, Pix e telefone em `laboratorio/dados` e 28 cenários simulados em `laboratorio/cenarios.json`, sempre com `demonstrative: true` e aviso de exemplo fictício.
- Testes: `npm test` 77/77; `npm run test:api` 129/129, incluindo as regressões de falsos positivos da QA; build aprovado.

## Revisão de apresentação e textos (revisão 12)

- Reescritos README e roteiro de pitch para descrever o estado real das sete modalidades e explicar claramente laboratório, demonstração e recursos ausentes.
- Abertura do pitch e página Sobre citam a pesquisa do DataSenado: em 2024, 24% das pessoas com 16 anos ou mais relataram perda financeira nos 12 meses anteriores por crime digital. Fonte oficial consultada em 03/12/2026: https://www12.senado.leg.br/noticias/materias/2024/10/01/golpes-digitais-atingem-24-da-populacao-brasileira-revela-datasenado. O número contextualiza o problema e não mede a eficácia do Confere.
- Roteiro atualizado para mostrar checagem de CNPJ quando a fonte estiver disponível, formato Pix e um texto de exemplo controlado avaliado pelo motor real. Laboratório segue rotulado como fictício.
- Revisão visual reportada pelo Front-end: em 390 px e 1280 px, sem sobreposição ou rolagem horizontal nas telas verificadas; borda dos campos corrigida de contraste 1,64:1 para 3,71:1, placeholder de 3,77:1 para 5,94:1. Em 1280 px, Empresa e Documento foram medidos sem captura. Setas decorativas do fluxo: 2,37:1, `aria-hidden`. O grid desktop com cinco resultados mostra três cards na primeira linha e dois centralizados na segunda; abaixo de 900 px mantém uma coluna.
- Checagens executadas nesta revisão: `npm test` 77/77; `npm run test:api` 129/129; TypeScript e build aprovados. `npm run demo:lab` iniciou API e site; a rota POST-only respondeu 405 ao GET de disponibilidade e o painel respondeu HTTP 200. Serviços encerrados após a checagem.
- Pendentes: teste humano com 3–5 pessoas, Figma, câmera e QR em hardware, capturas em 1280 px de Documento/Empresa e homologação de produção.

## Avaliação e capturas finais (revisões 13–14)

- Auditoria independente da revisão 13: **72/100** — Impacto 14, Criatividade 13, Validação 15, Relevância 15 e Apresentação 15. Foi um avanço de 3 pontos sobre os 69/100 da revisão 11.
- A auditoria confirmou o uso correto do dado do DataSenado e distinguiu o texto fictício `.example` do processamento pelo motor real de regras locais. Isso não é reputação externa nem validação humana.
- Revisão visual final reportada pelo Front-end: Como funciona em 390, 768 e 1280 px sem overflow nem sobreposição; no desktop, três resultados na primeira linha e dois centralizados na segunda. Pix no laboratório mantém o campo opcional restrito à flag de laboratório.
- Foram incluídas no README duas capturas reais da página inicial e da seção de cinco resultados. Documento e Empresa por nome em 1280 px foram medidos sem captura.
- Permanecem pendentes: teste humano, Figma, câmera e leitura de QR em dispositivo real, produção e validação dos fluxos de arquivo no navegador.

## Validações anteriores

- Build de produção e checagem TypeScript executados.
- Testes automatizados: protocolos de URL, CNPJ, máscaras, campos obrigatórios, arquivo com extensão disfarçada e isolamento de resultados demonstrativos.
- Todas as rotas visitadas no navegador, incluindo resultado vazio e 404.
- Fluxo de link: erro para campo vazio, envio válido, resultado inconclusivo e alternância entre os três exemplos.
- Menu mobile: abertura e fechamento automático ao selecionar página.
- Layout inspecionado em desktop, tablet (768 px) e mobile (390 px).
- Rolagem horizontal identificada no campo oculto de upload e corrigida no CSS.
- Dependências: a instalação final informou zero vulnerabilidades.

## Verificações pendentes

- Comparação com o Figma: acesso MCP bloqueado pelo limite do plano. Implementação baseada no briefing detalhado.
- Upload e leitura de QR Code por imagem: implementação presente, mas teste interativo interrompido por expiração da sessão da ferramenta de navegador.
- Câmera: requer teste em hardware e permissão do usuário.
- Revisão visual completa de todas as telas em todos os tamanhos e reconferência visual do ajuste de upload.
- Reputação não é consultada; Documento está indisponível para análise do conteúdo e só valida tipo/tamanho. A verificação de assinatura está implementada (fase 4) e foi testada com a chave real gerada na revisão 08.

Somente consultas com API habilitada retornam resultados.
