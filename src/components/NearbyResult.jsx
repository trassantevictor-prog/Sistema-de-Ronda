import { formatKm } from "../utils/format";
import { openDirections, openFullRoute } from "../utils/maps";

// O que: mostra o resultado de "cliente mais próximo", "base mais próxima" ou "sugestão de sequência".
// Conceito: renderização condicional com "retorno antecipado" (early return). Por quê: cada situação (mensagem, nada, sequência, mais próximo) tem seu próprio desenho, sem if aninhado.
export default function NearbyResult({ message, result, origin }) {
  // O que: se há mensagem (andamento ou erro), mostra só ela.
  if (message) return <p className="nearby" role="status">{message}</p>;
  // O que: se ainda não há resultado, não desenha nada. Conceito: componente que devolve null. Por quê: o espaço fica vazio até a primeira busca.
  if (!result) return null;

  // O que: resultado da sugestão de sequência — lista numerada em ordem de visita.
  if (result.type === "sequence") {
    return (
      <div className="nearby">
        <strong>Sequência sugerida (a partir da sua posição):</strong>
        <ol className="nearby__list">
          {/* O que: um item por parada. Conceito: .map com key. A distância é desde a parada anterior. */}
          {result.items.map((item) => (
            <li key={item.address}>
              {item.label} <span className="muted">+{formatKm(item.distance)}</span>
            </li>
          ))}
        </ol>
        <p className="muted">Distâncias em linha reta; o Google Maps calcula o tempo pelas ruas.</p>
        {/* O que: abre a sequência no Google Maps SEM reordenar (optimize: false). Por quê: respeita a ordem sugerida. */}
        <button
          type="button"
          className="btn btn--primary btn--small"
          onClick={() => openFullRoute(result.items.map((item) => item.address), { origin })}
        >
          Abrir sequência no Google Maps
        </button>
      </div>
    );
  }

  // O que: nos demais casos, o primeiro item da lista (já ordenada por distância) é o mais próximo.
  const [nearest] = result.items;
  const title = result.type === "base" ? "Base mais próxima" : "Cliente mais próximo";

  return (
    <div className="nearby">
      <strong>{title} em linha reta:</strong> {nearest.label} • aproximadamente {formatKm(nearest.distance)}
      <p className="muted">O tempo e a distância pelas ruas serão calculados pelo Google Maps.</p>
      <button
        type="button"
        className="btn btn--primary btn--small"
        onClick={() => openDirections({ origin, destination: nearest.address })}
      >
        Abrir trajeto no Google Maps
      </button>
    </div>
  );
}
