import { useState } from "react";
import { BASES } from "../data/bases";
import { useNearby } from "../hooks/useNearby";
import { listaOuRetornos, precisaVisitaHoje } from "../utils/clientRules";
import { openDirections, openFullRoute, toFullAddress, toOrigin } from "../utils/maps";
import NearbyResult from "./NearbyResult";

// O que: valor especial do <select> de origem que significa "minha localização atual".
const GPS_ORIGIN = "__gps__";

// O que: painel de rotas: mapa dos clientes, mais próximo, sequência, trajeto A→B e bases — em estilo sanfona (accordion).
// Conceito: componente com estado LOCAL (as escolhas dos <select> só interessam a ele) — o resto vem por props.
// Por quê: o App não precisa saber qual base está selecionada; guardar o estado perto de quem usa é uma boa prática.
// Props: visitCountFor = função que conta as visitas do período de um cliente (a mesma dos cards).
export default function RoutePlanner({ clients, position, visitCountFor }) {
  // O que: origem, destino e base escolhidos nos selects. Conceito: useState + inputs controlados.
  const [originValue, setOriginValue] = useState(GPS_ORIGIN);
  const [destinationAddress, setDestinationAddress] = useState("");
  const [baseAddress, setBaseAddress] = useState(BASES[0].address);
  // O que: controla se a sanfona está aberta ou fechada. Conceito: booleano no estado + renderização condicional.
  const [aberto, setAberto] = useState(true);
  // O que: Hook que faz as buscas de proximidade. Por quê: este componente só dispara e mostra.
  const { message, result, search } = useNearby(position);

  // O que: valores derivados (calculados a cada renderização a partir das props).
  const origin = toOrigin(position);
  // O que: locais para o mapa = os que ainda precisam de visita nesta ronda (pendentes + planos semanais que ainda devem visita); se não sobrou nenhum mas faltam voltas, usa os que esperam a próxima volta.
  // Por quê: a visita feita (também pelo painel "Visitas da semana") sai do mapa na hora, e com todos "concluídos" os botões do mapa não travam: o vigilante abre a rota das voltas que faltam.
  const contar = visitCountFor ?? (() => 0);
  const aVisitar = listaOuRetornos(
    clients.filter((client) => precisaVisitaHoje(client, contar(client), contar(client, "ronda"))),
    clients,
    contar
  );
  const pendingPlaces = aVisitar.map((client) => ({ label: client.name, address: toFullAddress(client.address) }));
  const hasPending = pendingPlaces.length > 0;

  // O que: abre o mapa com todos os clientes pendentes; o Google escolhe a melhor ordem (optimize: true).
  const openClientsMap = () => openFullRoute(pendingPlaces.map((place) => place.address), { optimize: true, origin });

  // O que: abre um mapa com as três bases na melhor ordem.
  const openBasesMap = () => openFullRoute(BASES.map((base) => base.address), { optimize: true, origin });

  // O que: abre o trajeto do ponto A (origem) ao ponto B (destino).
  const openAToB = () =>
    openDirections({
      origin: originValue === GPS_ORIGIN ? origin : toFullAddress(originValue),
      destination: toFullAddress(destinationAddress),
    });

  // O que: lista de opções de clientes reutilizada nos dois selects. Conceito: JSX guardado em variável. Por quê: evita escrever o mesmo .map duas vezes.
  const clientOptions = clients.map((client) => (
    <option key={client.id} value={client.address}>
      {client.name}
    </option>
  ));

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
          <p className="eyebrow">Planejamento da rota</p>
          <h3>Mapas, proximidade e trajetos</h3>
        </div>
        <span aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </div>

      {/* O que: conteúdo que sobe e desce. Conceito: maxHeight animado (0 = fechado, valor alto = aberto). */}
      <div
        className="accordion__body"
        style={{
          overflow: "hidden",
          maxHeight: aberto ? "1500px" : "0px",
          opacity: aberto ? 1 : 0,
          transition: "max-height 0.25s ease, opacity 0.25s ease",
        }}
      >
        <p className="muted">Medidas de proximidade são em linha reta; o Google Maps mostra distância pelas ruas, tempo e trânsito.</p>

        <div className="row route__buttons">
          {/* O que: botões desativados quando não há clientes pendentes. Conceito: renderização guiada por dados derivados. */}
          <button type="button" className="btn btn--primary" onClick={openClientsMap} disabled={!hasPending}>
            🗺️ Mapa dos clientes (melhor rota)
          </button>
          {/* O que: cada botão chama a mesma função "search" com um tipo diferente. Conceito: reutilização de lógica. */}
          <button type="button" className="btn" onClick={() => search("client", pendingPlaces, "Localizando os clientes para comparar a proximidade…")} disabled={!hasPending}>
            📍 Cliente mais próximo
          </button>
          <button type="button" className="btn" onClick={() => search("sequence", pendingPlaces, "Montando a sequência de visitas…")} disabled={!hasPending}>
            🔢 Sugerir sequência
          </button>
        </div>

        <NearbyResult message={message} result={result} origin={origin} />

        <div className="route__block">
          <h4>Trajeto entre ponto A e ponto B</h4>
          <div className="route__fields">
            <label className="field">
              <span className="muted">Ponto A — origem</span>
              {/* O que: select controlado (value + onChange). Conceito: eventos do React — event.target.value traz a opção escolhida. */}
              <select value={originValue} onChange={(event) => setOriginValue(event.target.value)}>
                <option value={GPS_ORIGIN}>Minha localização atual</option>
                {clientOptions}
              </select>
            </label>
            <label className="field">
              <span className="muted">Ponto B — destino</span>
              <select value={destinationAddress} onChange={(event) => setDestinationAddress(event.target.value)}>
                <option value="">Selecione um cliente</option>
                {clientOptions}
              </select>
            </label>
          </div>
          {/* O que: só habilita quando o destino foi escolhido. Por quê: não abre o Google Maps sem destino. */}
          <button type="button" className="btn" onClick={openAToB} disabled={destinationAddress === ""}>
            ⏱ Calcular tempo e distância no Google Maps
          </button>
        </div>

        <div className="route__block">
          <h4>Bases — Porto Alegre</h4>
          <div className="route__fields">
            <select value={baseAddress} onChange={(event) => setBaseAddress(event.target.value)} aria-label="Base">
              {BASES.map((base) => (
                <option key={base.address} value={base.address}>
                  {base.label}
                </option>
              ))}
            </select>
          </div>
          <div className="row">
            <button type="button" className="btn" onClick={() => openDirections({ origin, destination: baseAddress })}>
              Traçar rota até a base
            </button>
            <button type="button" className="btn" onClick={() => search("base", BASES, "Comparando sua posição com as bases…")}>
              Encontrar base mais próxima
            </button>
            <button type="button" className="btn" onClick={openBasesMap}>
              🗺️ Mapa das bases
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
