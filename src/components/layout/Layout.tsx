import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ShieldCheck, Menu, X, Info } from "lucide-react";
const navigation = [
  ["/", "Início"],
  ["/como-funciona", "Como funciona"],
  ["/sobre", "Sobre"],
];
export function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <div className="app-shell">
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="header">
        <div className="container header-inner">
          <Link className="brand" to="/" aria-label="Confirme — Início">
            <ShieldCheck aria-hidden="true" />
            <span>
              Confirme<span className="brand-dot">.</span>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Navegação principal">
            {navigation.map(([to, name]) => (
              <NavLink key={to} to={to}>
                {name}
              </NavLink>
            ))}
          </nav>
          <button
            ref={toggle}
            className="icon-button mobile-toggle"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav
            id="menu-mobile"
            className="mobile-nav"
            aria-label="Navegação mobile"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setOpen(false);
                toggle.current?.focus();
              }
            }}
          >
            {navigation.map(([to, name]) => (
              <NavLink key={to} to={to} onClick={() => setOpen(false)}>
                {name}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main id="conteudo" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container">
          <p className="trust-rule">
            <Info size={17} aria-hidden="true" />
            <span>
              Regra de confiança: ausência de alerta não significa segurança.
              Uma assinatura válida comprova a origem da comunicação dentro do
              modelo adotado, não a legitimidade de qualquer investimento.
            </span>
          </p>
          <div className="footer-bottom">
            <span>Confirme © 2026 · Autora: Gisele</span>
            <span>Sua segurança começa antes do clique.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
