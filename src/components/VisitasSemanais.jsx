// O que: importa o estado da sanfona, a conta do resumo semanal, o texto com o verbo certo e as utilidades de mapa. Conceito: Hook + módulos ES.
import { useState } from "react";
import { faltaTexto, resumoSemanal } from "../utils/clientRules";
import { openFullRoute, toFullAddress, toOrigin } from "../utils/maps";

// O que: painel "Visitas da semana": lista os clientes de plano SEMANAL (MASTER, PLUS...) que ainda devem visita nesta semana, com o prazo.
// Conceito: componente de apresentação — recebe tudo por props e CALCULA o resumo a cada renderização (nada é guardado em estado).
// Por quê: o status do cliente fica "Concluído" de uma semana para a outra e não lembra da visita nova; aqui a conta usa as VISITAS gravadas na semana (segunda 12h → segunda 12h).
// É uma SANFONA: o cabeçalho (título, total e prazo) fica sempre à vista e o toque nele recolhe ou abre a lista de clientes.
// Props: clients = locais do plantão; visitCountFor = conta as visitas do período de um cliente; position = GPS; onNavigate / onArrive = ações dos botões.
export default function VisitasSemanais({ clients, now, visitCountFor, position, onNavigate, onArrive }) {
  // O que: controla se a sanfona está aberta ou fechada. Conceito: booleano no estado + renderização condicional.
  // Por quê: começa FECHADA (false): o cabeçalho já mostra quantas visitas faltam e o prazo, e a lista só ocupa a tela quando o vigilante toca para abrir.
  // O Hook vem ANTES dos "return" antecipados abaixo (regra dos Hooks: sempre na mesma ordem).
  const [aberto, setAberto] = useState(false);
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
      {/* O que: cabeçalho clicável da sanfona (também por teclado: Enter ou espaço). Conceito: alternar o booleano do estado a cada clique. */}
      <div
        className="accordion__header semana__cabecalho"
        role="button"
        tabIndex={0}
        aria-expanded={aberto}
        aria-controls="semana-corpo"
        onClick={() => setAberto((atual) => !atual)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setAberto((atual) => !atual);
          }
        }}
      >
        <div>
          <p className="eyebrow">{prazo.urgente ? "Última chance da semana" : "Visitas da semana"}</p>
          <h3>
            {faltaTexto(total, "visita semanal", "visitas semanais")} em {devendo.length} {devendo.length === 1 ? "local" : "locais"}
          </h3>
          <p className="semana__prazo">{prazo.texto}</p>
        </div>
        <span aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </div>

      {/* O que: conteúdo que abre e fecha. Conceito: maxHeight 0 = fechado; "none" = aberto, sem limite de altura (a lista cresce com o número de clientes).
          "inert" tira os botões do foco quando fechado. Por quê: sem ele, dava para apertar "Cheguei" escondido.
          Conceito: ref de função (roda a cada renderização) + toggleAttribute do DOM. Por quê: o React 18 e o 19 tratam o atributo "inert" de jeitos diferentes; pelo DOM funciona nos dois. */}
      <div
        id="semana-corpo"
        className="accordion__body"
        ref={(elemento) => elemento && elemento.toggleAttribute("inert", !aberto)}
        style={{ overflow: "hidden", maxHeight: aberto ? "none" : "0px", opacity: aberto ? 1 : 0, transition: "max-height 0.25s ease, opacity 0.25s ease" }}
      >
        <div className="semana__corpo">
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
        </div>
      </div>
    </section>
  );
}
