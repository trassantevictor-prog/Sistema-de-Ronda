// O que: importa o estado da sanfona, dados fixos e funções de rota/estratégia. Conceito: Hook + módulos ES.
import { useState } from "react";
import { ESTRATEGIA_OPTIONS } from "../constants";
import { concluidoHoje, esperandoProximaVolta, faltaTexto, grupoDoCliente, precisaVisitaHoje, voltasQueFaltam } from "../utils/clientRules";
import { labelDoGrupo, nomeDaEstrategia } from "../utils/estrategia";
import { openFullRoute, toFullAddress, toOrigin } from "../utils/maps";
import ClientesDoGrupo from "./ClientesDoGrupo";
import ParadaDoPlantao from "./ParadaDoPlantao";
import RoteiroPorBairro from "./RoteiroPorBairro";

// O que: painel da estratégia do plantão: próxima parada, andamento de cada grupo, clientes que precisam RETORNAR (com o cronômetro) e botões de rota — em estilo sanfona, igual aos outros painéis.
// Conceito: componente de apresentação — recebe tudo por props; só a sanfona tem estado próprio.
// Por quê: é a tela única do plantão: o vigilante vê o que falta, quantas voltas ainda faltam em cada cliente, toca em Cheguei e abre a rota certa, sem trocar de menu.
// Props: clients = só os locais do plantão, JÁ na ordem da estratégia (o App calcula uma vez e passa para todos);
// visitCountFor = função que conta as visitas do período de um cliente (a mesma dos cards); now = hora atual (cronômetros);
// onColleague = abate o cliente por um colega (o App já pergunta o nome).
export default function EstrategiaPanel({ estrategia, clients, now, position, coordenadas, visitCountFor, onNavigate, onArrive, onColleague, onEdit }) {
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
  // O que: os clientes da lista "Retornar": todos os que esperam a próxima volta, menos o que já aparece como "próxima parada". Conceito: .filter. Por quê: a mesma parada não pode aparecer duas vezes.
  const listaRetornar = retornos.filter((client) => client.id !== proxima?.id);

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

        {/* O que: próxima parada (só no modo "grupo por grupo"), com as voltas e o cronômetro do cliente. Conceito: renderização condicional + componente compartilhado.
            Por quê: o vigilante toca em Cheguei aqui mesmo e já vê quantas voltas ainda faltam, sem ir à lista de cards. */}
        {temEstrategia && estrategia.modo === "grupo" &&
          (proxima ? (
            <div className="nearby">
              <strong>{modoRetorno ? "Próxima parada (próxima volta):" : "Próxima parada:"}</strong>
              {/* O que: key={proxima.id}. Conceito: a "key" faz o React tratar cada parada como um componente NOVO. Por quê: sem ela, o menu "⋯" aberto numa parada continuava aberto na parada seguinte. */}
              <ParadaDoPlantao key={proxima.id} destaque client={proxima} now={now} visitCountFor={visitCountFor} etiqueta={labelDoGrupo(grupoDoCliente(proxima))} onNavigate={onNavigate} onArrive={onArrive} onColleague={onColleague} />
            </div>
          ) : (
            <p className="nearby">Nenhum local pendente e nenhuma volta faltando.</p>
          ))}

        {/* O que: no modo "mais perto primeiro", mostra os locais a visitar por bairro, começando pelo bairro onde o vigilante está. Conceito: componente próprio, só desenha.
            Passa "aVisitar" (pendentes ou, no modo retorno, quem espera a próxima volta). */}
        {temEstrategia && estrategia.modo === "proximidade" && (
          <RoteiroPorBairro clients={aVisitar} now={now} visitCountFor={visitCountFor} position={position} coordenadas={coordenadas} onNavigate={onNavigate} onArrive={onArrive} onColleague={onColleague} />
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
              // O que: um bloco por grupo = a linha de resumo + a lista dos clientes do grupo. Conceito: elemento que agrupa (a "key" fica no elemento de fora do .map). Por quê: a lista fica logo abaixo do grupo a que pertence.
              <div key={valor} className="rota-grupo-bloco">
                <div className="rota-grupo">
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
                {/* O que: todos os clientes do grupo com as voltas de cada um. Conceito: <details open> nativo do HTML — já nasce aberto e o vigilante fecha com um toque, sem estado do React.
                    Por quê: antes só a "próxima parada" aparecia; agora o vigilante vê o grupo inteiro e quantas voltas cada cliente ainda deve. */}
                <details className="grupo-clientes" open>
                  <summary>
                    Clientes do grupo ({doGrupo.length})
                  </summary>
                  <ClientesDoGrupo clients={doGrupo} proximaId={proxima?.id} now={now} visitCountFor={visitCountFor} onNavigate={onNavigate} onArrive={onArrive} onColleague={onColleague} />
                </details>
              </div>
            );
          })}

        {/* O que: lista "Retornar": quem já recebeu a chegada desta passagem e ainda deve volta, com as bolinhas e o cronômetro de 1h30.
            Conceito: renderização condicional + lista com .map e key. Por quê: era o que o vigilante ia conferir nos cards; agora fica à vista aqui.
            No modo retorno com "mais perto primeiro" os retornos já aparecem nos bairros acima, e a "próxima parada" do modo grupo não se repete aqui. */}
        {temEstrategia && listaRetornar.length > 0 && !(modoRetorno && estrategia.modo === "proximidade") && (
          <div className="retornar">
            <strong>Retornar ({listaRetornar.length})</strong>
            <p className="muted">O cronômetro de 1h30 começa na chegada.</p>
            {listaRetornar.map((client) => (
              <ParadaDoPlantao key={client.id} client={client} now={now} visitCountFor={visitCountFor} etiqueta={labelDoGrupo(grupoDoCliente(client))} onNavigate={onNavigate} onArrive={onArrive} onColleague={onColleague} />
            ))}
          </div>
        )}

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
