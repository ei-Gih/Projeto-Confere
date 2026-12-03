import {
  ArrowDown,
  MessageCircle,
  ShieldCheck,
  Search,
  HeartHandshake,
  ShieldAlert,
  CircleHelp,
  CircleAlert,
  CircleCheck,
} from "lucide-react";
import { methodology } from "../data/verifications";
export function HowItWorks() {
  return (
    <div className="container info-page">
      <header className="page-heading">
        <p className="eyebrow">SIMPLES DE USAR. CLARO PARA DECIDIR.</p>
        <h1>Da dúvida à decisão</h1>
        <p>O resultado deve ser compreensível e indicar uma ação segura.</p>
      </header>
      <section className="flow" aria-label="Fluxo proposto de verificação">
        <p className="demo-note">
          Com a API local configurada, CNPJ, links, Pix, telefone, mensagens e
          autenticidade têm checagens reais com limites explícitos. Documento e
          busca de empresa somente por nome estão indisponíveis. Sem a API, os
          exemplos do navegador não analisam o conteúdo enviado.
        </p>
        {[
          {
            icon: MessageCircle,
            title: "Receber uma comunicação",
            text: "WhatsApp, SMS, e-mail ou rede social.",
          },
          {
            icon: ShieldCheck,
            title: "Enviar ao Confere",
            text: "Colar um link, uma mensagem, um código ou enviar um arquivo.",
          },
          {
            icon: Search,
            title: "Consultar evidências",
            text: "Comparar canais oficiais, validar autenticidade quando possível e avaliar sinais de risco.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <div className="flow-step" key={title}>
            <div className="flow-card">
              <span className="icon-tile">
                <Icon />
              </span>
              <div>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            </div>
            <ArrowDown className="flow-arrow" aria-hidden="true" />
          </div>
        ))}
        <p className="alternatives-label">Cinco possibilidades de resultado</p>
        <div className="flow-outcomes">
          {[
            {
              icon: ShieldCheck,
              status: "verified",
              title: "Origem verificada",
              text: "Há evidência de origem oficial. Não garante que toda ação seja segura.",
            },
            {
              icon: CircleCheck,
              status: "format_valid",
              title: "Formato válido",
              text: "O formato está correto, mas isso não comprova que o conteúdo é legítimo. Confirme pelo canal oficial.",
            },
            {
              icon: CircleHelp,
              status: "inconclusive",
              title: "Inconclusivo",
              text: "Não há evidência suficiente. Confirme por outro canal.",
            },
            {
              icon: ShieldAlert,
              status: "high_risk",
              title: "Alto risco",
              text: "Há sinais relevantes de fraude. Evite prosseguir.",
            },
            {
              icon: CircleAlert,
              status: "irregular_source",
              title: "Situação irregular na fonte",
              text: "A fonte informa situação cadastral irregular. Isso não comprova intenção de fraude.",
            },
          ].map(({ icon: Icon, status, title, text }) => (
            <div className={`outcome ${status}`} key={status}>
              <Icon size={29} />
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
        <ArrowDown className="flow-arrow" aria-hidden="true" />
        <div className="flow-card final-step">
          <span className="icon-tile">
            <HeartHandshake />
          </span>
          <div>
            <h2>Orientar em português simples</h2>
            <p>
              Explicar as evidências, indicar limites da análise e oferecer o
              próximo passo seguro.
            </p>
          </div>
        </div>
      </section>
      <section className="methodology">
        <h2>Como cada verificação é pesquisada</h2>
        <p>Entenda o que está disponível e os limites desta primeira versão.</p>
        {methodology.map((v) => (
          <details key={v.type}>
            <summary>
              <v.icon size={21} />
              <span>{v.name}</span>
            </summary>
            <div className="details-body">
              {[
                ["Metodologia", v.methodology],
                ["Fontes consultadas", v.sources],
                ["Critérios de análise", v.criteria],
                ["Limitações", v.limitations],
                ["Informações complementares", v.additional],
              ].map(([title, text]) => (
                <div key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
