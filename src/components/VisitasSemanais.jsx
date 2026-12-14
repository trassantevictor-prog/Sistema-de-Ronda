// O que: importa a conta do resumo semanal, o texto com o verbo certo e as utilidades de mapa. Conceito: módulos ES.
import { faltaTexto, resumoSemanal } from "../utils/clientRules";
import { openFullRoute, toFullAddress, toOrigin } from "../utils/maps";

// O que: painel "Visitas da semana": lista os clientes de plano SEMANAL (MASTER, PLUS...) que ainda devem visita nesta semana, com o prazo.
// Conceito: componente de apresentação — recebe tudo por props e CALCULA o resumo a cada renderização (nada é guardado em estado).
// Por quê: o status do cliente fica "Concluído" de uma semana para a outra e não lembra da visita nova; aqui a conta usa as VISITAS gravadas na semana (segunda 12h → segunda 12h).
// Props: clients = locais do plantão; visitCountFor = conta as visitas do período de um cliente; position = GPS; onNavigate / onArrive = ações dos botões.
export default function VisitasSemanais({ clients, now, visitCountFor, position, onNavigate, onArrive }) {
  const { semanais, devendo, total, prazo } = resumoSemanal(clients, visitCountFor, now);

  // O que: sem nenhum plano semanal na lista, não mostra nada. Conceito: retorno antecipado (early return) devolvendo null.
  if (semanais.length === 0) return null;

  // O que: todos em dia: só uma linha verde, discreta. Por quê: o vigilante sabe que o aviso está funcionando e que nada é cobrado.
  if (devendo.length === 0) {
    return (
      <p className="semana-ok" role="status">
        ✓ Visitas da semana em dia ({semanais.length} {semanais.length === 1 ? "local" : "locais"}). {prazo.texto}.
      </p>
    );
  }

  return (
    // O que: classe extra "semana--urgente" nas últimas 48 h da semana (vermelho). Conceito: className dinâmico.
    <section className={`card semana ${prazo.urgente ? "semana--urgente" : ""}`} role="status">
      <p className="eyebrow">{prazo.urgente ? "Última chance da semana" : "Visitas da semana"}</p>
      <h3>
        {faltaTexto(total, "visita semanal", "visitas semanais")} em {devendo.length} {devendo.length === 1 ? "local" : "locais"}
      </h3>
      <p className="semana__prazo">{prazo.texto}</p>

      {/* O que: uma linha por cliente que deve visita. Conceito: lista com .map + key. */}
      <ul className="semana__lista">
        {devendo.map(({ client, exigidas, feitas, faltam }) => (
          <li key={client.id} className="semana__item">
            <div className="semana__info">
              <strong>{client.name}</strong>
              <span className="semana__faltam">{faltaTexto(faltam, "visita")}</span>
              <span className="muted">
                {client.plano ?? "Plano semanal"} • feitas nesta semana: {feitas} de {exigidas}
              </span>
            </div>
            <div className="semana__acoes">
              <button type="button" className="btn btn--small" onClick={() => onNavigate(client)}>
                🧭 Trajeto
              </button>
              <button type="button" className="btn btn--primary btn--small" onClick={() => onArrive(client)}>
                📍 Cheguei
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* O que: abre o Google Maps com todos os endereços devidos, na ordem da lista. Por quê: o vigilante traça a rota das visitas da semana em um toque. */}
      <button
        type="button"
        className="btn"
        onClick={() => openFullRoute(devendo.map((item) => toFullAddress(item.client.address)), { origin: toOrigin(position) })}
      >
        🗺️ Rota das visitas da semana
      </button>
    </section>
  );
}
