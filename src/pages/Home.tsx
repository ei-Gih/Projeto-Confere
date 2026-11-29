import { Link } from "react-router-dom";
import { ShieldCheck, LockKeyhole, BadgeCheck } from "lucide-react";
import { verifications } from "../data/verifications";
export function Home() {
  return (
    <div className="container home">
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
          <span>confirme.</span>
        </h1>
        <p>
          Verifique informações suspeitas
          <br className="mobile-break" /> de forma simples e rápida.
        </p>
      </section>
      <section className="tools-section" aria-labelledby="tools-title">
        <h2 id="tools-title">O que você deseja verificar?</h2>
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
  );
}
