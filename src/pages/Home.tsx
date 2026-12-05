import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  LockKeyhole,
  BadgeCheck,
  Lightbulb,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { verifications } from "../data/verifications";
const safetyTips = [
  {
    tip: "Recebeu um link inesperado? Abra o aplicativo ou site digitando o endereço que você já conhece.",
    recommendation: "Confira um link antes de abrir.",
    to: "/verificar/link",
  },
  {
    tip: "Antes de fazer um Pix, confira o nome do destinatário e o valor na tela do seu banco.",
    recommendation: "Confira o formato do Pix.",
    to: "/verificar/pix",
  },
  {
    tip: "Ninguém do banco precisa que você diga sua senha ou código de confirmação por telefone ou mensagem.",
    recommendation: "Analise uma mensagem suspeita.",
    to: "/verificar/mensagem",
  },
  {
    tip: "Uma pessoa conhecida pediu dinheiro por um número novo? Confirme por outro contato que você já tinha.",
    recommendation: "Confira o número informado.",
    to: "/verificar/telefone",
  },
];

export function Home() {
  const [tipIndex, setTipIndex] = useState(0);
  const tip = safetyTips[tipIndex];
  return (
    <div className="container home">
      <div className="home-layout">
        <aside
          className="home-side home-side-tip"
          aria-label="Dica de segurança"
        >
          <section className="home-advice-card home-tip-card">
            <div className="home-advice-heading">
              <Lightbulb size={20} aria-hidden="true" />
              <h2>Super dica</h2>
            </div>
            <p className="home-advice-kicker">
              Dica {tipIndex + 1} de {safetyTips.length}
            </p>
            <p>{tip.tip}</p>
            <Link to={tip.to} className="home-advice-link">
              {tip.recommendation}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <button
              className="tip-next"
              type="button"
              onClick={() => setTipIndex((tipIndex + 1) % safetyTips.length)}
            >
              Ver outra dica <ChevronRight size={16} aria-hidden="true" />
            </button>
          </section>
        </aside>
        <div className="home-main">
          <section className="home-hero">
            <div className="eyebrow">
              <span className="mini-shield">
                <ShieldCheck size={16} />
              </span>{" "}
              MAIS CLAREZA. MAIS CONFIANÇA.
            </div>
            <div className="hero-shield">
              <ShieldCheck size={45} strokeWidth={1.5} />
            </div>
            <h1>
              Antes de confiar, <br />
              <span>confere.</span>
            </h1>
            <p>
              Uma ajuda clara para avaliar sinais antes de clicar, pagar ou
              compartilhar dados.
            </p>
          </section>
          <section className="tools-section" aria-labelledby="tools-title">
            <h2 id="tools-title">O que você quer conferir?</h2>
            <div className="verification-grid">
              {verifications
                .slice(0, 6)
                .map(({ type, name, description, icon: Icon }) => (
                  <Link
                    className="verification-card"
                    key={type}
                    to={`/verificar/${type}`}
                  >
                    <span className="icon-tile">
                      <Icon size={25} strokeWidth={1.7} />
                    </span>
                    <h3>{name}</h3>
                    <p>{description}</p>
                  </Link>
                ))}
            </div>
            <Link to="/verificar/autenticidade" className="auth-link">
              <BadgeCheck size={21} /> Verificar código de autenticidade
            </Link>
          </section>
          <div className="security-note">
            <LockKeyhole size={19} />
            <p>
              <strong>Segurança em primeiro lugar.</strong>
              <span> Não informe senhas ou dados bancários.</span>
            </p>
          </div>
          <p className="home-caption">
            Sem cadastro. No seu ritmo. Com informação.
          </p>
        </div>
        <aside
          className="home-side home-side-practices"
          aria-label="Boas práticas de segurança"
        >
          <section className="home-advice-card">
            <div className="home-advice-heading">
              <ShieldCheck size={20} aria-hidden="true" />
              <h2>Boas práticas</h2>
            </div>
            <ul className="practice-list">
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>Use canais oficiais que você mesmo acessou.</span>
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>Não compartilhe senhas ou códigos de confirmação.</span>
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>Desconfie de urgência e promessa de vantagem.</span>
              </li>
            </ul>
          </section>
          <section className="home-advice-card home-recommendation-card">
            <p className="home-advice-kicker">Recomendação</p>
            <h2>Na dúvida, pare e confirme.</h2>
            <p>
              O Confere organiza sinais e limites para você decidir com mais
              informação.
            </p>
            <Link to="/como-funciona" className="home-advice-link">
              Entenda como funciona <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
