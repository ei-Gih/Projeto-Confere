# Roteiro de apresentação — Confere (3 minutos)

Objetivo: mostrar o desafio, três casos controlados e a fronteira entre o que é real e o que é simulado. Não prometer o que ainda não existe.

## Roteiro falado

**0:00 – 0:40 · Desafio**
"Em pesquisa nacional do DataSenado de 2024, 24% das pessoas brasileiras com 16 anos ou mais disseram ter perdido dinheiro nos 12 meses anteriores por algum crime digital, como fraude na internet, clonagem de cartão ou invasão de conta. O Confere parte de uma pergunta prática: o que dá para conferir antes do clique ou do pagamento, e até onde essa conferência vai?" *(Fonte: DataSenado, [21ª Pesquisa Panorama Político](https://www12.senado.leg.br/noticias/materias/2024/10/01/golpes-digitais-atingem-24-da-populacao-brasileira-revela-datasenado).)*

**0:40 – 1:00 · O que é real hoje**
"Hoje, o Confere confere o formato de chaves e códigos Pix, o formato de telefones e DDD, a situação de CNPJ numa fonte pública e o registro de domínios .br no Registro.br. Também mostra sinais comuns de golpe, com orientação da Polícia Federal e do Banco Central. Não consultamos bancos, não confirmamos quem recebe um Pix e não analisamos documentos."

**1:00 – 1:50 · Caso 1: situação cadastral na fonte** *(real, se a fonte estiver disponível)*
Abrir `/verificar/empresa`, informar um CNPJ de teste numérico conhecido e conferir o resultado e a fonte. Se não houver conexão, usar o laboratório e avisar explicitamente que é fictício.
"Aqui a fonte informa a situação cadastral e a data da consulta. Isso não prova que uma oferta é legítima nem que a empresa está envolvida em fraude. O laboratório é um exemplo separado e sempre identificado como fictício."

**1:50 – 2:20 · Caso 2: formato válido** *(real)*
Abrir `/verificar/pix` e colar uma chave com formato correto.
"O formato está correto. Isso não prova que o conteúdo é legítimo. O resultado diz isso com o mesmo texto fixo, e a tela mostra o que foi conferido e o que não foi."

**2:20 – 2:50 · Caso 3: sinais de golpe** *(motor local real, texto de exemplo fictício)*
Em `/verificar/mensagem`, colar: `URGENTE: sua conta será bloqueada hoje. Confirme sua senha em https://mercado-livre-ofertas.example e pague R$ 19,90 para liberar.`
"Neste exemplo controlado, o Confere encontrou sinais combinados: urgência, ameaça de bloqueio, pedido de senha e pagamento para liberar. O resultado recomenda não clicar nem pagar e confirmar pelo canal oficial. É uma análise de sinais, não um veredito sobre uma pessoa."

**2:50 – 3:00 · Fechamento**
"O Confere não substitui o canal oficial. Ele organiza a conferência e mostra com clareza o que foi e o que não foi verificado."

## Real e simulado

| Item | Situação |
| --- | --- |
| Formato de chave e código Pix | Real (conferência local no servidor) |
| CNPJ numérico na fonte pública e comparação opcional de nome | Real quando a API e a fonte estão disponíveis; busca somente por nome não existe |
| Domínios .br | Real (RDAP do Registro.br) |
| Telefone (formato e DDD) | Real (lista pública da Anatel) |
| Sinais de golpe em mensagens | Real (regras no servidor, sem consulta externa) |
| Autenticidade de códigos emitidos pelo Confere | Real só com chave configurada |
| Documentos | Não analisados; só tipo e tamanho do arquivo |
| Busca de empresa por nome | Indisponível: sem fonte real integrada |
| Painel `/laboratorio` e identificadores fictícios | Simulado, só com `CONFERE_LAB=1` em desenvolvimento |

## Cuidados na apresentação

- Mostrar o painel de laboratório só com um aviso verbal de que é simulado.
- Não dizer "o Confere garante" ou "o Confere comprova a fraude".
- Ao citar o DataSenado, dizer que é uma pesquisa de 2024 sobre pessoas com 16 anos ou mais que relataram perda financeira por crime digital nos 12 meses anteriores. Não apresentar isso como resultado do Confere.
- Se perguntarem sobre bancos ou DICT: a conferência Pix não consulta essas bases.
