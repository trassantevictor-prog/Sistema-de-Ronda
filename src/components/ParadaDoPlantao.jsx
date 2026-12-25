import { cronometroDaVolta, faixaDeVoltas, isExpired, prazoDaSemana, situacaoDoCliente } from "../utils/clientRules";
import { formatKm, formatTime } from "../utils/format";
import FaixaDeVoltas from "./FaixaDeVoltas";

// O que: UMA parada da Estratégia do plantão: nome, endereço, voltas que faltam, cronômetro da próxima volta e os botões de ação.
// Conceito: componente de apresentação — recebe tudo por props e CALCULA as voltas a cada renderização (nada é guardado em estado).
// Por quê: o vigilante faz tudo numa tela só: traça o trajeto, toca em Cheguei e já vê quantas voltas ainda faltam naquele cliente.
// Props: client = o cliente; visitCountFor = conta as visitas do período (a mesma dos cards); now = hora atual (cronômetro);
// destaque = versão grande ("Próxima parada"); etiqueta = selo ao lado do nome (grupo ou bairro); distancia = metros desde a parada anterior (opcional);
// onNavigate / onArrive / onColleague = ações dos botões (onColleague já pergunta o nome do colega).
export default function ParadaDoPlantao({ client, now, visitCountFor, destaque = false, etiqueta, distancia, onNavigate, onArrive, onColleague }) {
  // O que: situação do cliente e faixa de voltas, pela MESMA regra do card. Conceito: funções puras de clientRules.js.
  const situacao = situacaoDoCliente(client, visitCountFor(client));
  const faixa = faixaDeVoltas(situacao, prazoDaSemana(now));
  // O que: cronômetro da próxima volta (null = nenhum valendo) e se já venceu. Por quê: o vigilante vê quanto falta para retornar sem abrir outra tela.
  const cronometro = cronometroDaVolta(client, now);
  const vencido = isExpired(client, now);

  return (
    // O que: classes extras para a versão grande e para a parada com a volta vencida (borda vermelha). Conceito: className dinâmico.
    <div className={`parada ${destaque ? "parada--destaque" : ""} ${vencido ? "parada--vencida" : ""}`}>
      <div className="parada__info">
        <strong>{client.name}</strong> {etiqueta && <span className="badge badge--grupo">{etiqueta}</span>}
        {/* O que: distância desde a parada anterior (só no roteiro por bairro). Conceito: renderização condicional. */}
        {distancia !== undefined && <span className="muted"> +{formatKm(distancia)}</span>}
        <span className="muted parada__endereco">{client.address}</span>
      </div>

      <FaixaDeVoltas faixa={faixa} compacta={!destaque} />

      {/* O que: linha do cronômetro da próxima volta. Vencido: aviso vermelho; contando: o tempo que falta. Conceito: expressão condicional. */}
      {cronometro && (
        <p className={`parada__tempo ${vencido ? "parada__tempo--vencido" : ""}`}>
          {vencido ? "⚠ Hora da próxima volta" : `Próxima volta em ${formatTime(cronometro.restante)}`}
        </p>
      )}

      <div className="parada__acoes">
        <button type="button" className="btn btn--small" onClick={() => onNavigate(client)}>
          {destaque ? "🧭 Traçar trajeto" : "🧭 Trajeto"}
        </button>
        <button type="button" className="btn btn--primary btn--small" onClick={() => onArrive(client)}>
          📍 Cheguei
        </button>
        {/* O que: "⋯" abre as ações raras (abater por colega), só para quem ainda está pendente. Conceito: <details> nativo do HTML (abre e fecha sem estado do React).
            Por quê: o botão raro não disputa espaço com o Cheguei, que é o que mais se toca. */}
        {client.status === "pending" && (
          <details className="parada__mais">
            <summary aria-label="Mais ações">⋯</summary>
            <button type="button" className="btn btn--violet btn--small" onClick={() => onColleague(client)}>
              👻 Abater por colega
            </button>
          </details>
        )}
      </div>
    </div>
  );
}
