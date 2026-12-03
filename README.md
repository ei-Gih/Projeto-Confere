# Confere

**Antes de confiar, confirme.** O Confere reúne verificações de segurança digital e explica o que foi conferido, quais evidências apareceram e onde a análise termina.

## Por que existe

Em pesquisa nacional do DataSenado de 2024, 24% das pessoas brasileiras com 16 anos ou mais disseram ter perdido dinheiro nos 12 meses anteriores por algum crime digital. Esse dado descreve a pesquisa, não mede a eficácia do Confere. [Fonte: DataSenado, 21ª edição da Pesquisa Panorama Político](https://www12.senado.leg.br/noticias/materias/2024/10/01/golpes-digitais-atingem-24-da-populacao-brasileira-revela-datasenado).

O produto é um MVP de apresentação, de autoria de Gisele. Não substitui bancos, autoridades nem canais oficiais.

## Visão do produto

![Página inicial do Confere](docs/imagens/confere-inicio.png)

*Página inicial do produto em execução local.*

![Cinco possibilidades de resultado no Confere](docs/imagens/confere-resultados.png)

*Como funciona: cinco resultados possíveis e seus limites.*

## O que funciona com a API local

- **Empresa:** consulta CNPJ numérico na BrasilAPI e pode comparar o nome informado com o cadastro. A busca apenas por nome não está disponível.
- **Link:** compara com uma pequena lista local de exemplos e consulta RDAP do Registro.br apenas para domínios `.br`. Não é serviço de reputação.
- **Pix:** valida formato de chave e BR Code localmente. Não consulta titular, bancos ou DICT.
- **Telefone:** valida formato e DDD com lista pública da Anatel. Não consulta operadora nem titular.
- **Mensagem:** extrai itens e avalia sinais por regras locais; pode consultar RDAP para até três domínios `.br`. O texto não é enviado a serviço externo.
- **Autenticidade:** verifica códigos assinados pelo Confere e registros DNS SPF, DMARC e DKIM. A confirmação de código depende de chave pública configurada.
- **Documento:** valida tipo e tamanho do arquivo; não lê nem analisa o conteúdo. O envio para análise fica indisponível.

Os resultados distinguem origem verificada, formato válido, inconclusivo, alto risco e situação irregular informada pela fonte. Um formato válido não comprova legitimidade; sinais de risco não são um veredito sobre pessoas ou empresas.

Sem API configurada, os exemplos do navegador são demonstrativos e não analisam o dado enviado. O laboratório usa dados fictícios e só deve ser habilitado em desenvolvimento.

## Executar localmente

Requer Node.js 22.12 ou superior. Instale dependências e inicie o site e a API em terminais separados:

```powershell
npm ci
npm run dev:api
npm run dev
```

Abra a URL local exibida pelo Vite. Para uma demonstração do laboratório, use `npm run demo:lab`; o painel informa que os exemplos são fictícios. Não use o laboratório como consulta real.

## Validação

```powershell
npm test
npm run test:api
npm run build
```

O modo de desenvolvimento encaminha `/api` ao servidor local em `127.0.0.1:8787`. Variáveis `VITE_*` são públicas. Consulte [VALIDACAO.md](VALIDACAO.md) para evidências e limitações e [docs/ROTEIRO_PITCH.md](docs/ROTEIRO_PITCH.md) para a apresentação.

## Limites atuais

Não há implantação pública, consulta de beneficiário Pix, reputação real de links ou telefones, busca de empresa por nome, nem análise de conteúdo de documentos. Ainda faltam validação com pessoas, teste de câmera e QR em hardware real e homologação em produção. A comparação completa com o Figma depende de acesso ao projeto.

## Tecnologias

React, TypeScript, Vite, Tailwind CSS, React Router, Lucide, Inter local e ZXing. As sete modalidades compartilham formulários configuráveis. Fontes e ícones são empacotados localmente; não há publicação automática nem serviço pago contratado.
