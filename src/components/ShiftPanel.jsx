import { useState } from "react";
import { formatKm, formatTime } from "../utils/format";

// O que: pequeno componente que mostra um indicador (rótulo + valor).
// Conceito: componente reutilizável com props. Por quê: os quatro indicadores do plantão têm a mesma aparência, então escrevemos o desenho uma vez.
// Obs.: não é exportado — só este arquivo o usa.
function Metric({ label, value, tone = "" }) {
  return (
    <div className="metric">
      <p className="muted">{label}</p>
      <p className={`metric__value metric__value--${tone}`}>{value}</p>
    </div>
  );
}

// O que: painel do plantão: botões iniciar/encerrar, tempo decorrido, distância e posição do GPS — em estilo sanfona (accordion).
// Conceito: componente de apresentação — recebe tudo por props (vindas do Hook useShift no App). Por quê: o painel só desenha; a lógica do GPS fica no Hook.
export default function ShiftPanel({ startedAt, now, distanceMeters, gpsStatus, onStart, onEnd }) {
  // O que: descobre se há plantão em andamento. Conceito: valor derivado (calculado, sem estado próprio). Por quê: evita duas "verdades" diferentes.
  const isActive = startedAt > 0;

  // O que: controla se a sanfona está aberta ou fechada. Conceito: booleano no estado + renderização condicional.
  const [aberto, setAberto] = useState(true);

  // O que: pede confirmação antes de encerrar. Conceito: função de evento (handler). Por quê: impede encerrar o plantão com um toque sem querer.
  const handleEnd = () => {
    if (window.confirm("Deseja encerrar o plantão? A distância percorrida ficará registrada neste navegador.")) onEnd();
  };

  return (
    <section className="card">
      {/* O que: cabeçalho clicável da sanfona (título + seta). Conceito: alternar o booleano do estado a cada clique. */}
      <div
        className="accordion__header"
        onClick={() => setAberto((atual) => !atual)}
        aria-expanded={aberto}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        <div>
          <p className="eyebrow eyebrow--success">Central de deslocamento</p>
          <h3>Plantão e GPS</h3>
        </div>
        <span aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </div>

      {/* O que: conteúdo que sobe e desce. Conceito: maxHeight animado (0 = fechado, valor alto = aberto). */}
      <div
        className="accordion__body"
        style={{
          overflow: "hidden",
          maxHeight: aberto ? "600px" : "0px",
          opacity: aberto ? 1 : 0,
          transition: "max-height 0.25s ease, opacity 0.25s ease",
        }}
      >
        <p className="muted">Ao iniciar, você escolhe os grupos e a estratégia de visitação; o GPS registra sua posição e a distância percorrida.</p>

        <div className="row shift__buttons">
          {/* O que: "disabled" depende de isActive. Conceito: renderização guiada pelo estado. Por quê: não dá para iniciar duas vezes nem encerrar sem ter iniciado. */}
          <button type="button" className="btn btn--success" onClick={onStart} disabled={isActive}>
            ▶ Iniciar plantão
          </button>
          <button type="button" className="btn btn--danger" onClick={handleEnd} disabled={!isActive}>
            ■ Encerrar plantão
          </button>
        </div>

        <div className="metrics">
          {/* O que: o texto e a cor mudam conforme isActive. Conceito: expressão condicional (ternário) dentro do JSX. */}
          <Metric label="Status do plantão" value={isActive ? "Plantão em andamento" : "Não iniciado"} tone={isActive ? "success" : "warning"} />
          {/* O que: tempo decorrido = agora − início. "now" muda a cada segundo, então o relógio anda sozinho. */}
          <Metric label="Tempo de plantão" value={isActive ? formatTime(now - startedAt) : "00:00:00"} />
          <Metric label="Distância percorrida (GPS)" value={formatKm(distanceMeters)} />
          <Metric label="Sua localização" value={gpsStatus} />
        </div>
      </div>
    </section>
  );
}
