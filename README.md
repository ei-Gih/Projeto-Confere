 <div align="center">

<<<<<<< HEAD
<img src="assets/logo.png" alt="Confirme — Logo" width="200">
=======
**Antes de confiar, confirme.** Plataforma pública de segurança digital. Autora: **Gisele e Matheus**.

### Antes de confiar, confira.
##### Verifique antes de clicar ou pagar.

<br>

[![Acessar aplicação](https://img.shields.io/badge/Acessar%20aplica%C3%A7%C3%A3o-Confirme-164D40?style=for-the-badge)](https://confere-ai.netlify.app) <br>
[![GitHub](https://img.shields.io/badge/GitHub-Reposit%C3%B3rio-181717?style=for-the-badge&logo=github)](https://github.com/ei-Gih/Projeto-Confere)
[![Figma](https://img.shields.io/badge/Design-Figma-9747FF?style=for-the-badge&logo=figma&logoColor=white)](https://www.figma.com/design/z92YJ38D2EmcF8KmD72Skg)

</div>

---

## 📌 Sobre o projeto

O **Confere** é uma plataforma web desenvolvida para auxiliar pessoas na identificação de possíveis riscos em comunicações digitais, oferecendo ferramentas para verificar informações antes de clicar em links, realizar pagamentos ou compartilhar dados.

A proposta é tornar a segurança digital mais acessível, proporcionando uma experiência simples e intuitiva para pessoas com diferentes níveis de familiaridade com tecnologia.

Por meio de diferentes modalidades de verificação, a plataforma permite inserir informações, consultar exemplos de resultados e compreender os cuidados necessários diante de situações suspeitas.

Mais do que apresentar alertas, o Confere busca incentivar decisões conscientes, colocando a informação e a transparência em primeiro lugar.

## ✨ Funcionalidades

A plataforma reúne sete modalidades de verificação:

| Funcionalidade | Descrição |
|---|---|
| 🔗 **Sites e links** | Validação do formato de endereços e identificação de entradas suspeitas. |
| 💬 **Mensagens** | Interface para inserir e examinar mensagens recebidas por diferentes canais. |
| 💳 **Pix e QR Code** | Entrada de códigos Pix, leitura de QR Codes por câmera ou imagem. |
| 📄 **Documentos** | Seleção e validação de arquivos PDF, JPG e PNG. |
| 📱 **Telefones** | Entrada de números com seleção de código internacional e máscaras. |
| 🏢 **Empresas** | Consulta por nome empresarial ou CNPJ, com validação do formato. |
| 🛡️ **Autenticidade** | Interface para verificação de códigos associados a comunicações oficiais. |

### Recursos adicionais

- Interface responsiva para desktop, tablets e dispositivos móveis.
- Navegação entre páginas com React Router.
- Leitura de QR Code utilizando câmera ou imagem.
- Validação de campos e arquivos.
- Máscaras para telefone e CNPJ.
- Pré-visualização de imagens selecionadas.
- Estados de carregamento e tratamento de erros.
- Apresentação de resultados em três categorias:
  - Origem verificada.
  - Inconclusivo.
  - Alto risco de fraude.
- Exemplos demonstrativos para exploração da interface.

## 🛠️ Tecnologias utilizadas

O projeto foi desenvolvido utilizando as seguintes tecnologias:

| Tecnologia | Aplicação |
|---|---|
| React 19 | Construção da interface e componentes. |
| TypeScript | Tipagem estática e organização do código. |
| Vite | Ambiente de desenvolvimento e build. |
| Tailwind CSS 4 | Estilização da aplicação. |
| React Router DOM | Gerenciamento de rotas e navegação. |
| Lucide React | Biblioteca de ícones. |
| ZXing Browser | Leitura de QR Codes. |
| Vitest | Testes automatizados. |
| Prettier | Padronização e formatação do código. |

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
│   ├── BRIEF_ORIGINAL.txt
│   ├── DOCUMENTACAO.json
│   ├── Confirme_Documentacao_ATUAL.pdf
│   └── HISTORICO.md
│
├── public/
│   └── favicon.svg
│
├── scripts/
│   ├── gerar_documentacao.py
│   └── requirements-docs.txt
│
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   └── Layout.tsx
│   │   ├── ui/
│   │   │   └── FileUpload.tsx
│   │   └── verification/
│   │       ├── LoadingAnalysis.tsx
│   │       ├── QRScanner.tsx
│   │       ├── ResultCard.tsx
│   │       └── VerificationForm.tsx
│   │
│   ├── data/
│   │   └── verifications.ts
│   │
│   ├── hooks/
│   │   └── useVerification.ts
│   │
│   ├── mocks/
│   │   └── results.ts
│   │
│   ├── pages/
│   │   ├── About.tsx
│   │   ├── Home.tsx
│   │   ├── HowItWorks.tsx
│   │   ├── Results.tsx
│   │   └── NotFound.tsx
│   │
│   ├── services/
│   │   └── api.ts
│   │
│   ├── types/
│   │   └── verification.ts
│   │
│   ├── utils/
│   │   ├── validation.ts
│   │   └── validation.test.ts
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
└── README.md
```

## ⚙️ Instalação e execução

Para executar o projeto localmente, é necessário ter o [Node.js](https://nodejs.org/) e o npm instalados.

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

Crie um arquivo `.env` na raiz do projeto, utilizando o `.env.example` como referência.

```env
VITE_API_BASE_URL=
VITE_MAX_UPLOAD_MB=10
```

**5. Execute a aplicação**

```bash
npm run dev
```

A aplicação estará disponível no endereço local informado pelo Vite no terminal.

## 📜 Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o ambiente de desenvolvimento. |
| `npm run build` | Executa a verificação TypeScript e gera a versão de produção. |
| `npm run preview` | Executa uma prévia da versão de produção. |
| `npm run test` | Executa os testes automatizados. |

## 🔐 Segurança e privacidade

O Confirme adota cuidados importantes durante a entrada e o processamento das informações:

- Validação de URLs para rejeitar protocolos executáveis e credenciais embutidas.
- Validação de CNPJ e formatos de telefone.
- Verificação de arquivos e seus formatos antes da utilização.
- Limitação configurável para o tamanho dos arquivos enviados.
- Não abertura automática de links suspeitos.
- Encerramento da câmera após a leitura do QR Code.
- Orientações para evitar o compartilhamento de senhas e informações bancárias.

**Importante:** a versão atualmente publicada utiliza resultados demonstrativos quando não existe uma API configurada. Esses resultados são exemplos fictícios e não representam análises reais de autenticidade ou fraude.

A ausência de um alerta não significa que uma informação seja segura.

## 🚀 Aplicação

Acesse a versão publicada do projeto:

<div align="center">

[![Confirme](https://img.shields.io/badge/CONFIRME-Acessar%20plataforma-164D40?style=for-the-badge)](https://confere-ai.netlify.app)

**[confere.com](https://confere-ai.netlify.app)**

</div>

## 👩‍💻 Autoria

Desenvolvido por **Gisele Paula e Matheus Costa**.

Projeto criado com o propósito de contribuir para uma experiência digital mais consciente, acessível e segura.

<table>
  <tr>
    <td align="center">
      <strong>Gisele Paula</strong><br><br>
      <a href="https://github.com/ei-Gih">
        <img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white">
      </a>
      <a href="https://www.linkedin.com/in/gisele-lais/">
        <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white">
      </a>
    </td>
    <td align="center">
      <strong>MathCosta</strong><br><br>
      <a href="https://github.com/MathCosta1">
        <img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white">
      </a>
      <a href="https://www.linkedin.com/in/matheus-costa-90aa48215/">
        <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white">
      </a>
    </td>
  </tr>
</table>

---

<div align="center">

**Confere © 2026**

*Antes de confiar, confira. Verifique antes de clicar ou pagar.*

</div>