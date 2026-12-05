import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Accessibility,
  Eye,
  HeartHandshake,
  LockKeyhole,
  BadgeCheck,
  Users,
  Check,
} from "lucide-react";
const principles = [
  {
    icon: Accessibility,
    title: "Acessibilidade",
    text: "Segurança digital deve ser compreensível para todas as pessoas.",
  },
  {
    icon: Eye,
    title: "Transparência",
    text: "Apresentar as evidências e os limites de cada verificação.",
  },
  {
    icon: HeartHandshake,
    title: "Responsabilidade",
    text: "Orientar decisões sem prometer proteção absoluta.",
  },
  {
    icon: LockKeyhole,
    title: "Privacidade",
    text: "Priorizar o tratamento responsável e a minimização de dados pessoais.",
  },
  {
    icon: BadgeCheck,
    title: "Confiança",
    text: "Construir credibilidade por meio de informações verificáveis.",
  },
  {
    icon: Users,
    title: "Inclusão",
    text: "Desenvolver uma experiência acessível para diferentes públicos.",
  },
];
export function About() {
  return (
    <div className="about">
      <section className="about-hero">
        <div className="container about-hero-inner">
          <div>
            <p className="eyebrow">TECNOLOGIA A SERVIÇO DAS PESSOAS</p>
            <h1>
              Confiança começa
              <br />
              com informação.
            </h1>
            <p>
              O Confere nasce para ajudar pessoas a tomar decisões mais
              conscientes diante de mensagens, pagamentos e comunicações
              suspeitas.
            </p>
            <Link to="/" className="button light">
              Conheça nossas ferramentas
            </Link>
          </div>
          <div className="protection-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="art-shield">
              <ShieldCheck size={100} strokeWidth={1} />
            </div>
            <div className="art-badge badge-one">
              <LockKeyhole size={22} />
            </div>
            <div className="art-badge badge-two">
              <Check size={24} />
            </div>
          </div>
        </div>
      </section>
      <div className="container">
        <section className="about-section mission">
          <div>
            <p className="eyebrow">NOSSA MISSÃO</p>
            <h2>
              Mais informação.
              <br />
              Decisões mais conscientes.
            </h2>
          </div>
          <div>
            <p>
              Democratizar o acesso à segurança digital, reduzindo a distância
              entre a dúvida e uma decisão informada.
            </p>
            <p>
              Acreditamos que todas as pessoas devem ter acesso a ferramentas
              que auxiliem na identificação de riscos, independentemente de
              idade ou conhecimento tecnológico.
            </p>
          </div>
        </section>
        <section className="problem-panel">
          <p className="eyebrow">O PROBLEMA QUE QUEREMOS RESOLVER</p>
          <h2>Golpes não escolhem idade ou renda.</h2>
          <p>
            Em pesquisa nacional do DataSenado de 2024, 24% das pessoas com 16
            anos ou mais disseram ter perdido dinheiro nos 12 meses anteriores
            por algum crime digital. Esse dado contextualiza o problema; não
            mede o resultado nem a eficácia do Confere.{" "}
            <a
              href="https://www12.senado.leg.br/noticias/materias/2024/10/01/golpes-digitais-atingem-24-da-populacao-brasileira-revela-datasenado"
              target="_blank"
              rel="noreferrer"
            >
              Fonte: DataSenado, Pesquisa Panorama Político 2024
            </a>
            .
          </p>
          <p>
            Comunicações falsas, links suspeitos, documentos fraudulentos e
            pedidos de pagamento podem atingir qualquer pessoa.
          </p>
          <p>
            O Confere busca facilitar a verificação dessas informações antes que
            um erro se transforme em prejuízo financeiro ou pessoal.
          </p>
        </section>
        <section className="about-section">
          <div className="section-heading">
            <p className="eyebrow">O QUE GUIA O CONFERE</p>
            <h2>Nossos princípios</h2>
          </div>
          <div className="principles-grid">
            {principles.map(({ icon: Icon, title, text }) => (
              <article className="principle" key={title}>
                <span className="icon-tile">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="about-section mission difference">
          <div>
            <p className="eyebrow">NOSSO DIFERENCIAL</p>
            <h2>
              Evidências antes
              <br />
              de conclusões.
            </h2>
          </div>
          <div>
            <p>
              O Confere propõe combinar consultas a fontes, confirmação de
              origem quando possível e análise de sinais de risco.
            </p>
            <p>
              Mais do que apresentar um alerta, queremos explicar o que foi
              encontrado, por que isso importa e qual é o próximo passo
              recomendado.
            </p>
            <p className="field-help">
              Sem a API, as modalidades integradas exibem exemplos sem analisar
              o conteúdo informado; Documento e busca somente por nome ficam
              indisponíveis. Com a API local, CNPJ e sites terminados em .br
              consultam fontes públicas, e Pix, telefone e mensagem são
              conferidos no servidor. Não há garantia de origem: a autenticidade
              depende de chave real configurada.
            </p>
          </div>
        </section>
        <section className="commitment">
          <ShieldCheck size={34} />
          <h2>Nosso compromisso</h2>
          <p>
            Construir um ambiente digital mais consciente, acessível e
            responsável, no qual as pessoas possam tomar decisões com mais
            informação.
          </p>
        </section>
        <section className="about-cta">
          <h2>Antes de confiar, confere.</h2>
          <Link to="/" className="button primary">
            Realizar minha primeira verificação
          </Link>
        </section>
      </div>
    </div>
  );
}
