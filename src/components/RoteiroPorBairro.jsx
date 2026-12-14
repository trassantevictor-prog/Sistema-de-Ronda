// O que: importa o estado, funções puras e utilidades que já existem. Conceito: módulos ES.
import { useState } from "react";
import { formatKm } from "../utils/format";
import { openFullRoute, toFullAddress, toOrigin } from "../utils/maps";
import { bairroDoCliente, ordenarPorBairro } from "../utils/proximidade";

// O que: roteiro do modo "Mais perto primeiro": os pendentes agrupados por bairro, começando pelo bairro onde o vigilante está.
// Conceito: componente com estado LOCAL (só o bairro escolhido à mão) — o resto é calculado a cada renderização com uma função pura (ordenarPorBairro).
// Por quê: a lista acompanha o GPS (muda quando você anda e quando conclui um local) e nunca fica desatualizada, porque não é guardada.
// Props: clients = locais A VISITAR agora, já escolhidos pelo painel da estratégia (pendentes ou, quando todos foram encerrados e faltam voltas, os que esperam a próxima volta);
// position = GPS {lat, lon}; coordenadas = { pontos, buscando, erro } do Hook useCoordenadas.
export default function RoteiroPorBairro({ clients, position, coordenadas, onNavigate, onArrive }) {
  // O que: bairro escolhido à mão ("" = automático, pelo GPS). Conceito: useState + select controlado.
  // Por quê: se o GPS errar o bairro (divisa, sinal ruim), o vigilante corrige com um toque.
  const [bairroManual, setBairroManual] = useState("");

  // O que: os locais a visitar. Por quê: o painel da estratégia já separou quem entra (antes este componente filtrava só "pending" e, com todos encerrados, mostrava lista vazia mesmo faltando voltas).
  const pendentes = clients;
  // O que: sem ninguém a visitar, não há o que ordenar. Conceito: early return.
  if (pendentes.length === 0) {
    return <p className="nearby">Nenhum local pendente e nenhuma volta faltando.</p>;
  }
  // O que: sem GPS não há "bairro onde estou". Por quê: orienta em vez de mostrar uma lista sem sentido.
  if (!position) {
    return (
      <p className="nearby" role="status">
        Aguardando o GPS para ordenar os locais pelo bairro onde você está…
      </p>
    );
  }

  // O que: o roteiro em si. Se o bairro escolhido à mão não tem mais pendente, a função ignora a escolha e usa o GPS.
  const { blocos, semLocalizacao } = ordenarPorBairro(position, pendentes, coordenadas.pontos, bairroManual || null);
  const origin = toOrigin(position);
  const proxima = blocos[0]?.itens[0]?.client ?? null;
  // O que: bairros que ainda têm pendente, em ordem alfabética, para o select. Conceito: Set tira os repetidos.
  const bairros = [...new Set(pendentes.map(bairroDoCliente))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const enderecos = (lista) => lista.map((client) => toFullAddress(client.address));
  // O que: todos os pendentes na ordem do roteiro (primeiro os localizados, depois os sem localização). Por quê: serve ao botão "todos os bairros".
  const todosNaOrdem = [...blocos.flatMap((bloco) => bloco.itens.map((item) => item.client)), ...semLocalizacao];

  // O que: um local da lista (nome, distância e os botões). Conceito: função que devolve JSX, reaproveitada nos dois blocos (localizados e sem localização).
  const renderItem = (client, distance) => (
    <li key={client.id} className="bairro__item">
      <span>
        {client.name} {distance !== undefined && <span className="muted">+{formatKm(distance)}</span>}
        <span className="muted bairro__endereco">{client.address}</span>
      </span>
      <span className="bairro__acoes">
        <button type="button" className="btn btn--small" onClick={() => onNavigate(client)}>
          🧭 Trajeto
        </button>
        <button type="button" className="btn btn--primary btn--small" onClick={() => onArrive(client)}>
          📍 Cheguei
        </button>
      </span>
    </li>
  );

  return (
    <div className="bairros">
      <label className="field">
        <span className="muted">Estou no bairro</span>
        <select value={bairroManual} onChange={(event) => setBairroManual(event.target.value)}>
          <option value="">Automático (pelo GPS)</option>
          {bairros.map((bairro) => (
            <option key={bairro} value={bairro}>
              {bairro}
            </option>
          ))}
        </select>
      </label>

      {/* O que: aviso enquanto o mapa ainda procura endereços (só na 1ª vez; depois ficam no aparelho). Conceito: renderização condicional. */}
      {coordenadas.buscando && (
        <p className="muted" role="status">
          Localizando os endereços no mapa… ({semLocalizacao.length} faltam). Só demora na primeira vez.
        </p>
      )}
      {coordenadas.erro && (
        <p className="muted" role="status">
          Sem conexão com o serviço de mapa agora. Os locais abaixo já localizados continuam valendo.
        </p>
      )}

      {proxima && (
        <div className="nearby">
          <strong>Próxima parada:</strong>
          <span>
            {proxima.name} <span className="badge badge--grupo">{bairroDoCliente(proxima)}</span>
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
      )}

      {/* O que: um bloco por bairro, na ordem de visita, com a rota SÓ daquele bairro. Conceito: lista com .map + key. */}
      {blocos.map((bloco, indice) => (
        <div key={bloco.bairro} className="bairro">
          <div className="bairro__titulo">
            <div>
              <strong>
                {indice + 1}º • {bloco.bairro}
              </strong>
              <p className="muted">
                {bloco.itens.length} {bloco.itens.length === 1 ? "pendente" : "pendentes"} • a distância é desde a parada anterior
              </p>
            </div>
            {/* O que: abre o Google Maps nesta ordem (sem o Google reordenar). */}
            <button type="button" className="btn btn--small" onClick={() => openFullRoute(enderecos(bloco.itens.map((item) => item.client)), { origin })}>
              🗺️ Abrir rota
            </button>
          </div>
          <ol className="bairro__lista">{bloco.itens.map((item) => renderItem(item.client, item.distance))}</ol>
        </div>
      ))}

      {/* O que: locais que o mapa não achou aparecem no fim, na ordem do roteiro, para ninguém ficar de fora. Só depois de terminar de procurar. */}
      {!coordenadas.buscando && semLocalizacao.length > 0 && (
        <div className="bairro">
          <strong>Sem localização no mapa ({semLocalizacao.length})</strong>
          <p className="muted">Não achei estes endereços; siga a ordem do roteiro.</p>
          <ol className="bairro__lista">{semLocalizacao.map((client) => renderItem(client))}</ol>
        </div>
      )}

      <button type="button" className="btn btn--primary" onClick={() => openFullRoute(enderecos(todosNaOrdem), { origin })}>
        🗺️ Todos os bairros, na ordem
      </button>
    </div>
  );
}
