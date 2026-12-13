// O que: importa o estado da sanfona, dados fixos e funções de rota/estratégia. Conceito: Hook + módulos ES.
import { useState } from "react";
import { ESTRATEGIA_OPTIONS } from "../constants";
import { grupoDoCliente } from "../utils/clientRules";
import { labelDoGrupo, nomeDaEstrategia } from "../utils/estrategia";
import { openFullRoute, toFullAddress, toOrigin } from "../utils/maps";
import RoteiroPorBairro from "./RoteiroPorBairro";

// O que: painel da estratégia do plantão: próxima parada, andamento de cada grupo e botões de rota — em estilo sanfona, igual aos outros painéis.
// Conceito: componente de apresentação — recebe tudo por props; só a sanfona tem estado próprio.
// Por quê: o vigilante vê o que falta e abre a rota certa em um toque, sem procurar na lista.
// Props: clients = só os locais do plantão, JÁ na ordem da estratégia (o App calcula uma vez e passa para todos).
export default function EstrategiaPanel({ estrategia, clients, position, coordenadas, onNavigate, onArrive, onEdit }) {
  // O que: controla se a sanfona está aberta ou fechada. Conceito: booleano no estado + renderização condicional.
  const [aberto, setAberto] = useState(true);

  // O que: valores derivados (calculados a cada renderização a partir das props).
  const origin = toOrigin(position);
  const temEstrategia = estrategia.grupos.length > 0;
  const modoAtual = ESTRATEGIA_OPTIONS.find((item) => item.value === estrategia.modo);
  const pendentes = clients.filter((client) => client.status === "pending");
  // O que: próxima parada = primeiro pendente na ordem da estratégia. Por quê: no modo "grupo por grupo" a ordem já está definida; no modo GPS quem decide é o botão "Cliente mais próximo".
  const proxima = estrategia.modo === "grupo" ? pendentes[0] ?? null : null;
  const enderecos = (lista) => lista.map((client) => toFullAddress(client.address));

  return (
    <section className="card">
      {/* O que: cabeçalho clicável da sanfona. Conceito: alternar o booleano do estado a cada clique. */}
      <div
        className="accordion__header"
        onClick={() => setAberto((atual) => !atual)}
        aria-expanded={aberto}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", cursor: "pointer", userSelect: "none" }}
      >
        <div>
          <p className="eyebrow">Estratégia do plantão</p>
          <h3>{temEstrategia ? nomeDaEstrategia(estrategia) : "Sem estratégia definida"}</h3>
          {temEstrategia && (
            <p className="muted">
              {modoAtual?.label} • {clients.length} {clients.length === 1 ? "local" : "locais"} • {pendentes.length} {pendentes.length === 1 ? "pendente" : "pendentes"}
            </p>
          )}
        </div>
        <span aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </div>

      {/* O que: conteúdo que abre e fecha. Conceito: maxHeight 0 = fechado; "none" = aberto, SEM limite de altura.
          Por quê: com um limite fixo (era 1500px) a lista de bairros, que cresce com o número de clientes, ficava cortada e escondia os últimos locais e os botões. */}
      <div
        className="accordion__body estrategia__body"
        style={{ overflow: "hidden", maxHeight: aberto ? "none" : "0px", opacity: aberto ? 1 : 0, transition: "max-height 0.25s ease, opacity 0.25s ease" }}
      >
        {!temEstrategia && <p className="muted">Este plantão está mostrando todos os locais. Monte uma estratégia para escolher os grupos e a ordem.</p>}

        {/* O que: próxima parada (só no modo "grupo por grupo"). Conceito: renderização condicional. */}
        {temEstrategia && estrategia.modo === "grupo" &&
          (proxima ? (
            <div className="nearby">
              <strong>Próxima parada:</strong>
              <span>
                {proxima.name} <span className="badge badge--grupo">{labelDoGrupo(grupoDoCliente(proxima))}</span>
              </span>
              <p className="muted">{proxima.address}</p>
              <div className="row">
                <button type="button" className="btn btn--small" onClick={() => onNavigate(proxima)}>
                  🧭 Traçar trajeto
                </button>
                <button type="button" className="btn btn--primary btn--small" onClick={() => onArrive(proxima)}>
                  📍 Cheguei
                </button>
              </div>
            </div>
          ) : (
            <p className="nearby">Nenhum local pendente. Os locais com mais de uma passagem voltam a ficar pendentes em “Próxima passagem”.</p>
          ))}

        {/* O que: no modo "mais perto primeiro", mostra os pendentes por bairro, começando pelo bairro onde o vigilante está. Conceito: componente próprio, só desenha. */}
        {temEstrategia && estrategia.modo === "proximidade" && (
          <RoteiroPorBairro clients={clients} position={position} coordenadas={coordenadas} onNavigate={onNavigate} onArrive={onArrive} />
        )}

        {/* O que: uma linha por grupo, na ordem da estratégia, com o andamento e o botão da rota daquele grupo. Conceito: lista com .map + key. */}
        {temEstrategia && estrategia.modo === "grupo" &&
          estrategia.grupos.map((valor, indice) => {
            const doGrupo = clients.filter((client) => grupoDoCliente(client) === valor);
            const faltam = doGrupo.filter((client) => client.status === "pending");
            const feitos = doGrupo.filter((client) => client.status === "done").length;
            return (
              <div key={valor} className="rota-grupo">
                <div>
                  <strong>
                    {indice + 1}º • {labelDoGrupo(valor)}
                  </strong>
                  <p className="muted">
                    {feitos} de {doGrupo.length} {doGrupo.length === 1 ? "concluído" : "concluídos"} • {faltam.length} {faltam.length === 1 ? "pendente" : "pendentes"}
                  </p>
                </div>
                {/* O que: abre a rota SÓ deste grupo (os pendentes). "otimizar" vem da estratégia: Google escolhe a ordem ou segue o roteiro. */}
                <button type="button" className="btn btn--small" disabled={faltam.length === 0} onClick={() => openFullRoute(enderecos(faltam), { optimize: estrategia.otimizar, origin })}>
                  🗺️ Abrir rota
                </button>
              </div>
            );
          })}

        <div className="row">
          {/* O que: rota com TODOS os pendentes, na ordem da estratégia (sem o Google reordenar). */}
          {temEstrategia && estrategia.modo === "grupo" && (
            <button type="button" className="btn btn--primary" disabled={pendentes.length === 0} onClick={() => openFullRoute(enderecos(pendentes), { origin })}>
              🗺️ Todos os grupos, na ordem
            </button>
          )}
          <button type="button" className="btn" onClick={onEdit}>
            ✏️ {temEstrategia ? "Editar estratégia" : "Montar estratégia"}
          </button>
        </div>
      </div>
    </section>
  );
}
