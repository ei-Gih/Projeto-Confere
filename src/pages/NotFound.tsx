import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
export function NotFound() {
  return (
    <div className="empty-state container">
      <SearchX size={48} />
      <p className="eyebrow">ERRO 404</p>
      <h1>Não encontramos esta página.</h1>
      <p>Volte ao início para escolher uma verificação.</p>
      <Link to="/" className="button primary">
        Ir para o início
      </Link>
    </div>
  );
}
