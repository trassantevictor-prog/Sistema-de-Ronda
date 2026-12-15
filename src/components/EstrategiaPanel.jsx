// O que: importa o estado da sanfona, dados fixos e funções de rota/estratégia. Conceito: Hook + módulos ES.
import { useState } from "react";
import { ESTRATEGIA_OPTIONS } from "../constants";
import { concluidoHoje, ehSemanal, esperandoProximaVolta, faltaTexto, grupoDoCliente, precisaVisitaHoje, visitasDaSemanaQueFaltam, voltasQueFaltam } from "../utils/clientRules";
import { labelDoGrupo, nomeDaEstrategia } from "../utils/estrategia";
import { openFullRoute, toFullAddress, toOrigin } from "../utils/maps";
import RoteiroPorBairro from "./RoteiroPorBairro";

// O que: painel da estratégia do plantão: próxima parada, andamento de cada grupo e botões de rota — em estilo sanfona, igual aos outros painéis.
// Conceito: componente de apresentação — recebe tudo por props; só a sanfona tem estado próprio.
// Por quê: o vigilante vê o que falta e abre a rota certa em um toque, sem procurar na lista.
// Props: clients = só os locais do plantão, JÁ na ordem da estratégia (o App calcula uma vez e passa para todos);
// visitCountFor = função que conta as visitas do período de um cliente (a mesma dos cards).
export default function EstrategiaPanel({ estrategia, clients, position, coordenadas, visitCountFor, onNavigate, onArrive, onEdit }) {
  // O que: controla se a sanfona está aberta ou fechada. Conceito: booleano no estado + renderização condicional.
  const [aberto, setAberto] = useState(true);

  // O que: valores derivados (calculados a cada renderização a partir das props).
  const origin = toOrigin(position);
  const temEstrategia = estrategia.grupos.length > 0;
  const modoAtual = ESTRATEGIA_OPTIONS.find((item) => item.value === estrategia.modo);
  // O que: conta as visitas do período de um cliente (0 se a função não vier). Por quê: sem ela, nada quebra.
  const contar = (client) => (visitCountFor ? visitCountFor(client) : 0);
  // O que: o mesmo, mas só das visitas desta RONDA. Por quê: o plano semanal já visitado hoje sai da rota de hoje.
  const contarNaRonda = (client) => (visitCountFor ? visitCountFor(client, "ronda") : 0);
  // O que: os locais a visitar nesta ronda = pendentes + planos semanais (MASTER, PLUS...) que ainda devem visita na semana e não foram visitados hoje.
  // Por quê: a rota se atualiza sozinha: quem acabou de ser visitado (também pelo painel "Visitas da semana") sai da lista, do mapa e dos botões de rota.
  const pendentes = clients.filter((client) => precisaVisitaHoje(client, contar(client), contarNaRonda(client)));
  // O que: locais que encerraram esta passagem mas ainda têm voltas a fazer (precisam retornar).
  const retornos = clients.filter((client) => esperandoProximaVolta(client, contar(client)));
  // O que: "modo retorno" = não sobrou nenhum pendente, mas ainda faltam voltas. Conceito: valor derivado (booleano).
  // Por quê: antes, com todos "concluídos", o painel dizia que não havia nada a fazer e o botão da rota ficava sem clique, mesmo faltando voltas.
  const modoRetorno = pendentes.length === 0 && retornos.length > 0;
  // O que: os locais a visitar AGORA, na ordem da estratégia: os pendentes ou, no modo retorno, os que esperam a próxima volta.
  const aVisitar = modoRetorno ? retornos : pendentes;
  // O que: total de voltas que faltam nos locais que esperam retorno. Conceito: .reduce.
  const voltasDoRetorno = retornos.reduce((total, client) => total + voltasQueFaltam(client, contar(client)), 0);
  // O que: próxima parada = primeiro local a visitar na ordem da estratégia. Por quê: no modo "grupo por grupo" a ordem já está definida; no modo GPS quem decide é o botão "Cliente mais próximo".
  const proxima = estrategia.modo === "grupo" ? aVisitar[0] ?? null : null;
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
              {modoAtual?.label} • {clients.length} {clients.length === 1 ? "local" : "locais"} • {aVisitar.length} {modoRetorno ? "para retornar" : aVisitar.length === 1 ? "pendente" : "pendentes"}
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

        {/* O que: aviso grande das voltas que faltam. Conceito: renderização condicional (só com locais esperando retorno).
            Por quê: com todos encerrados e voltas faltando, o vigilante precisa VER que tem de retornar — em letra grande, para ler na chuva. */}
        {temEstrategia && retornos.length > 0 && (
          <p className="voltas-aviso" role="status">
            {modoRetorno
              ? `Todos os locais já fizeram esta volta. ${faltaTexto(voltasDoRetorno, "volta")} em ${retornos.length} ${retornos.length === 1 ? "local" : "locais"}: hora de retornar.`
              : `Depois desta volta, ${retornos.length} ${retornos.length === 1 ? "local precisa" : "locais precisam"} retornar (${faltaTexto(voltasDoRetorno, "volta").toLowerCase()}).`}
          </p>
        )}

        {/* O que: próxima parada (só no modo "grupo por grupo"). Conceito: renderização condicional. */}
        {temEstrategia && estrategia.modo === "grupo" &&
          (proxima ? (
            <div className="nearby">
              <strong>{modoRetorno ? "Próxima parada (próxima volta):" : "Próxima parada:"}</strong>
              <span>
                {proxima.name} <span className="badge badge--grupo">{labelDoGrupo(grupoDoCliente(proxima))}</span>
              </span>
              <p className="muted">{proxima.address}</p>
              {/* O que: avisa que a parada é uma visita da semana (o status do cliente pode estar "Concluído" de outra noite). */}
              {ehSemanal(proxima) && <p className="hint">Visita da semana: {faltaTexto(visitasDaSemanaQueFaltam(proxima, contar(proxima)), "visita").toLowerCase()}</p>}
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
            <p className="nearby">Nenhum local pendente e nenhuma volta faltando.</p>
          ))}

        {/* O que: no modo "mais perto primeiro", mostra os locais a visitar por bairro, começando pelo bairro onde o vigilante está. Conceito: componente próprio, só desenha.
            Passa "aVisitar" (pendentes ou, no modo retorno, quem espera a próxima volta). */}
        {temEstrategia && estrategia.modo === "proximidade" && (
          <RoteiroPorBairro clients={aVisitar} position={position} coordenadas={coordenadas} onNavigate={onNavigate} onArrive={onArrive} />
        )}

        {/* O que: uma linha por grupo, na ordem da estratégia, com o andamento e o botão da rota daquele grupo. Conceito: lista com .map + key. */}
        {temEstrategia && estrategia.modo === "grupo" &&
          estrategia.grupos.map((valor, indice) => {
            const doGrupo = clients.filter((client) => grupoDoCliente(client) === valor);
            // O que: os locais deste grupo a visitar agora (mesma regra do painel: pendentes ou, no modo retorno, quem espera a próxima volta).
            const faltam = aVisitar.filter((client) => grupoDoCliente(client) === valor);
            // O que: "concluído" só conta quem terminou TODAS as passagens e não precisa mais de visita hoje. Por quê: o semanal que ainda deve visita é pendente, não concluído.
            const feitos = doGrupo.filter((client) => concluidoHoje(client, contar(client), contarNaRonda(client))).length;
            return (
              <div key={valor} className="rota-grupo">
                <div>
                  <strong>
                    {indice + 1}º • {labelDoGrupo(valor)}
                  </strong>
                  <p className="muted">
                    {feitos} de {doGrupo.length} {doGrupo.length === 1 ? "concluído" : "concluídos"} • {faltam.length} {modoRetorno ? "para retornar" : faltam.length === 1 ? "pendente" : "pendentes"}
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
          {/* O que: rota com TODOS os locais a visitar, na ordem da estratégia (sem o Google reordenar). No modo retorno, o botão continua ativo: é ele que abre a rota da próxima volta. */}
          {temEstrategia && estrategia.modo === "grupo" && (
            <button type="button" className="btn btn--primary" disabled={aVisitar.length === 0} onClick={() => openFullRoute(enderecos(aVisitar), { origin })}>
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
