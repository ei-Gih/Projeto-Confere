<div align="center">

<<<<<<< HEAD
<img src="/src/assets/logo.png" alt="Confere — Logo" width="200">

### Antes de confiar, confira.

##### Plataforma pública de segurança digital. Verifique antes de clicar ou pagar.

<br>
</div>

---

## 📌 Sobre o projeto

O **Confere** é uma plataforma web desenvolvida para auxiliar pessoas na identificação de possíveis riscos em comunicações digitais, oferecendo ferramentas para verificar informações antes de clicar em links, realizar pagamentos ou compartilhar dados.

A proposta é tornar a segurança digital mais acessível, proporcionando uma experiência simples e intuitiva para pessoas com diferentes níveis de familiaridade com tecnologia.

Por meio de diferentes modalidades de verificação, a plataforma permite inserir informações, consultar fontes externas quando disponíveis e compreender os cuidados necessários diante de situações suspeitas.

Mais do que apresentar alertas, o Confere busca incentivar decisões conscientes, colocando a informação e a transparência em primeiro lugar.

## ✨ Funcionalidades

A plataforma reúne sete modalidades de verificação:

| Funcionalidade        | Descrição                                                                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 🔗 **Sites e links**  | Compara domínios com uma lista local de exemplos, identifica possíveis imitações e consulta registros RDAP do Registro.br para domínios .br. |
| 💬 **Mensagens**      | Analisa mensagens em busca de links, códigos Pix, telefones e sinais comuns de golpes, utilizando validações e regras locais.                |
| 💳 **Pix e QR Code**  | Verifica a estrutura de chaves Pix e códigos BR Code, incluindo validação de CRC, com leitura de QR Codes por câmera ou imagem.              |
| 📄 **Documentos**     | Valida o tipo e o tamanho de arquivos PDF, JPG e PNG. O conteúdo do documento ainda não é analisado.                                         |
| 📱 **Telefones**      | Verifica o formato internacional E.164 e padrões brasileiros de numeração e DDD, utilizando referências da Anatel.                           |
| 🏢 **Empresas**       | Consulta CNPJs numéricos pela BrasilAPI e permite comparar o nome informado com a razão social e o nome fantasia cadastrados.                |
| 🛡️ **Autenticidade** | Verifica códigos assinados digitalmente pelo Confere e registros DNS de autenticação de e-mail, como SPF, DMARC e DKIM.                      |

### Recursos adicionais

- Interface responsiva para desktop, tablets e dispositivos móveis.
- Navegação entre páginas com React Router.
- Leitura de QR Code utilizando câmera ou imagem.
- Validação de campos e arquivos.
- Máscaras para telefone e CNPJ.
- Pré-visualização de imagens selecionadas.
- Estados de carregamento e tratamento de erros.
- Integração com API própria em Node.js.
- Apresentação de resultados em cinco categorias:
  - Origem verificada.
  - Formato válido.
  - Inconclusivo.
  - Alto risco.
  - Situação irregular na fonte.
- Recomendações e próximos passos para orientar o usuário.
- Sinais de alerta acompanhados de referências.
- Laboratório de demonstração com cenários e dados fictícios.

## 🛠️ Tecnologias utilizadas

O projeto foi desenvolvido utilizando as seguintes tecnologias:

| Tecnologia          | Aplicação                                   |
| ------------------- | ------------------------------------------- |
| React 19            | Construção da interface e componentes.      |
| TypeScript          | Tipagem estática e organização do código.   |
| Vite 7              | Ambiente de desenvolvimento e build.        |
| Tailwind CSS 4      | Estilização da aplicação.                   |
| React Router DOM 7  | Gerenciamento de rotas e navegação.         |
| Lucide React        | Biblioteca de ícones.                       |
| ZXing Browser       | Leitura de QR Codes.                        |
| Node.js             | Desenvolvimento e execução da API.          |
| API REST            | Comunicação entre o front-end e o back-end. |
| Vitest              | Testes automatizados do front-end.          |
| Node.js Test Runner | Testes automatizados da API.                |
| Prettier            | Padronização e formatação do código.        |

## 🎨 Design e experiência do usuário

O design e a experiência do usuário (UI/UX) foram desenvolvidos no **Figma**, considerando princípios de acessibilidade, simplicidade, consistência visual e facilidade de navegação.

A interface foi planejada para que o usuário consiga encontrar rapidamente a ferramenta desejada, compreender as informações apresentadas e realizar suas verificações sem a necessidade de cadastro.

**Acesse o projeto de design:**

[Visualizar protótipo e identidade visual no Figma](https://www.figma.com/design/z92YJ38D2EmcF8KmD72Skg)

## 📂 Estrutura do projeto

```text
Projeto-Confere/
│
├── assets/
│   └── logo.png
│
├── docs/
│   ├── imagens/
│   ├── versoes/
│   ├── DOCUMENTACAO.json
│   ├── HISTORICO.md
│   └── ROTEIRO_PITCH.md
│
├── laboratorio/
│   ├── dados/
│   ├── cenarios.json
│   └── LEIA-ME.md
│
├── public/
│
├── scripts/
│   ├── demo-lab.mjs
│   └── gerar_documentacao.py
│
├── server/
│   ├── index.mjs
│   ├── brasilapi.mjs
│   ├── rdap.mjs
│   ├── links.mjs
│   ├── pix.mjs
│   ├── telefone.mjs
│   ├── mensagem.mjs
│   ├── autenticidade.mjs
│   ├── empresa-nome.mjs
│   ├── orientacao.mjs
│   ├── resultado.mjs
│   └── laboratorio.mjs
│
├── src/
│   ├── components/
│   │   ├── layout/
│   │   ├── ui/
│   │   └── verification/
│   │
│   ├── data/
│   ├── hooks/
│   ├── mocks/
│   ├── pages/
│   ├── services/
│   ├── types/
│   ├── utils/
│   │
│   ├── App.tsx
│   ├── config.ts
│   ├── main.tsx
│   └── styles.css
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── VALIDACAO.md
```

## ⚙️ Instalação e execução

Para executar o projeto localmente, é necessário ter o [Node.js](https://nodejs.org/) versão 22.12 ou superior e o npm instalados.

**1. Clone o repositório**

```bash
git clone https://github.com/ei-Gih/Projeto-Confere.git
```

**2. Entre na pasta do projeto**

```bash
cd Projeto-Confere
```

**3. Instale as dependências**

```bash
npm install
```

**4. Configure as variáveis de ambiente**

Crie um arquivo `.env.local` na raiz do projeto, utilizando o `.env.example` como referência.

```env
VITE_API_BASE_URL=/api
VITE_MAX_UPLOAD_MB=10
```

**5. Inicie a API**

Em um terminal, execute:

```bash
npm run dev:api
```

A API estará disponível em:

`http://127.0.0.1:8787`

**6. Execute a aplicação**

Em outro terminal, execute:

```bash
npm run dev
```

A aplicação estará disponível no endereço local informado pelo Vite no terminal.

## 📜 Scripts disponíveis

| Comando            | Descrição                                                     |
| ------------------ | ------------------------------------------------------------- |
| `npm run dev`      | Inicia o ambiente de desenvolvimento do front-end.            |
| `npm run dev:api`  | Inicia o servidor da API.                                     |
| `npm run build`    | Executa a verificação TypeScript e gera a versão de produção. |
| `npm run preview`  | Executa uma prévia da versão de produção.                     |
| `npm run test`     | Executa os testes automatizados do front-end.                 |
| `npm run test:api` | Executa os testes automatizados da API.                       |
| `npm run demo:lab` | Executa o laboratório de demonstração.                        |

## 🔐 Segurança e privacidade

O Confere adota cuidados importantes durante a entrada e o processamento das informações:

- Validação de URLs para rejeitar protocolos executáveis e credenciais embutidas.
- Validação de CNPJ e formatos de telefone.
- Verificação da estrutura de códigos Pix e BR Code.
- Limitação do tamanho das requisições e entradas.
- Não abertura automática de links suspeitos.
- Encerramento da câmera após a leitura do QR Code.
- Consultas externas limitadas às fontes específicas de cada modalidade.
- Resultados acompanhados de evidências, fontes e limitações.
- Chaves privadas e tokens de emissão mantidos exclusivamente no ambiente protegido do servidor.

**Importante:** nem todas as modalidades possuem consulta externa. A verificação de documentos limita-se ao tipo e tamanho do arquivo, sem analisar seu conteúdo. A consulta de Pix não confirma titularidade ou beneficiário, e a verificação de telefone não identifica o proprietário ou a atividade do número.

Quando a API não está configurada, o front-end pode apresentar resultados demonstrativos, que não representam análises reais do conteúdo informado.

O laboratório utiliza dados fictícios e deve ser utilizado exclusivamente para demonstrações e testes, nunca como fonte de informações reais.

A ausência de um alerta não significa que uma informação seja segura.

## 🚀 Aplicação

Acesse a versão publicada do projeto:

\<div align="center">



[**confere-ai.netlify.app**](https://confere-ai.netlify.app)

\</div>

## 👩‍💻 Autoria

Desenvolvido por **Gisele Paula e Matheus Costa**.

Projeto criado com o propósito de contribuir para uma experiência digital mais consciente, acessível e segura.

\<table>   \<tr>     \<td align="center">       \<strong>Gisele Paula\</strong>\<br>\<br>       \<a href="[https://github.com/ei-Gih](https://github.com/ei-Gih)">         \<img src="[https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white](https://img.shields.io/badge/GitHub-181717?style=for-the-badge\&logo=github\&logoColor=white)">       \</a>       \<a href="[https://www.linkedin.com/in/gisele-lais/](https://www.linkedin.com/in/gisele-lais/)">         \<img src="[https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge\&logo=linkedin\&logoColor=white)">       \</a>     \</td>     \<td align="center">       \<strong>Matheus Costa\</strong>\<br>\<br>       \<a href="[https://github.com/MathCosta1](https://github.com/MathCosta1)">         \<img src="[https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white](https://img.shields.io/badge/GitHub-181717?style=for-the-badge\&logo=github\&logoColor=white)">       \</a>       \<a href="[https://www.linkedin.com/in/matheus-costa-90aa48215/](https://www.linkedin.com/in/matheus-costa-90aa48215/)">         \<img src="[https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge\&logo=linkedin\&logoColor=white)">       \</a>     \</td>   \</tr> \</table>

---

<div align="center">

**Confere © 2026**

*Antes de confiar, confira. Verifique antes de clicar ou pagar.*
</div>



=======
**Antes de confiar, confere.** Uma ajuda clara para você entender os sinais antes de clicar, pagar ou compartilhar dados. O Confere explica o que foi conferido e o que ainda não dá para confirmar; a decisão é sua.

## Por que existe

Em pesquisa nacional do DataSenado de 2024, 24% das pessoas brasileiras com 16 anos ou mais disseram ter perdido dinheiro nos 12 meses anteriores por algum crime digital. Esse dado descreve a pesquisa, não mede a eficácia do Confere. [Fonte: DataSenado, 21ª edição da Pesquisa Panorama Político](https://www12.senado.leg.br/noticias/materias/2024/10/01/golpes-digitais-atingem-24-da-populacao-brasileira-revela-datasenado).

O produto é um MVP de apresentação, de autoria de Gisele. Não substitui bancos, autoridades nem canais oficiais.

## Visão do produto

![Página inicial do Confere](docs/imagens/confere-inicio.png)

_Página inicial do produto em execução local._

![Cinco possibilidades de resultado no Confere](docs/imagens/confere-resultados.png)

_Como funciona: cinco resultados possíveis e seus limites._

## O que funciona com a API local

- **Empresa:** consulta CNPJ numérico na BrasilAPI e pode comparar o nome informado com o cadastro. A busca apenas por nome não está disponível.
- **Link:** compara o endereço do site com exemplos locais e consulta dados públicos do Registro.br apenas para sites terminados em `.br`. Isso não mede a reputação do site.
- **Pix:** valida formato de chave e BR Code localmente. Não consulta titular, bancos ou DICT.
- **Telefone:** valida formato e DDD com lista pública da Anatel. Não consulta operadora nem titular.
- **Mensagem:** encontra links, chaves Pix, telefones e outros itens; pode consultar dados públicos do Registro.br para até três sites `.br`. O texto não é enviado a outro serviço.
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
>>>>>>> 57706de1831a06a22070b1333d3ca17040e3c7f4
