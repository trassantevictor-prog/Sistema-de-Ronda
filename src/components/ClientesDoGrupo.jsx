// O que: importa as regras das voltas (as mesmas do card e da parada) e a faixa de bolinhas. Conceito: módulos ES + funções puras. Por quê: a lista mostra o MESMO número de voltas que o resto do app, sem copiar conta.
import { concluidoHoje, esperandoProximaVolta, faixaDeVoltas, prazoDaSemana, situacaoDoCliente } from "../utils/clientRules";
import FaixaDeVoltas from "./FaixaDeVoltas";

// O que: lista TODOS os clientes de um grupo do plantão, na ordem da estratégia, cada um com a situação e as voltas (●●○○ e "0 de 4").
// Conceito: componente de apresentação — recebe tudo por props, calcula na hora e não guarda nada em estado.
// Por quê: a "Próxima parada" mostra só um cliente; o vigilante também precisa VER os outros do grupo e quantas voltas cada um ainda deve, sem abrir "Ver todos os locais".
// Props: clients = clientes do grupo, já na ordem da estratégia; proximaId = id da próxima parada (fica destacada);
// now = hora atual (prazo dos planos semanais); visitCountFor = conta as visitas do período (a mesma dos cards);
// onNavigate / onArrive / onColleague = ações dos botões de cada linha (as MESMAS da "Próxima parada"; onColleague já pergunta o nome do colega).
export default function ClientesDoGrupo({ clients, proximaId, now, visitCountFor, onNavigate, onArrive, onColleague }) {
  // O que: conta as visitas de um cliente (0 se a função não vier). Conceito: função pequena que protege contra valor ausente. Por quê: sem ela, nada quebra.
  const contar = (client, periodo) => (visitCountFor ? visitCountFor(client, periodo) : 0);

  return (
    // O que: lista sem marcadores (CSS). Conceito: <ul>/<li> é a marcação certa para uma lista — leitores de tela anunciam "lista, 6 itens".
    <ul className="grupo-clientes__lista">
      {clients.map((client) => {
        // O que: visitas do período do plano e situação das voltas, pela MESMA regra do card. Conceito: funções puras de clientRules.js.
        const visitas = contar(client);
        const situacao = situacaoDoCliente(client, visitas);
        const faixa = faixaDeVoltas(situacao, prazoDaSemana(now));
        // O que: pode tocar em Cheguei quem está pendente OU já chegou mas ainda deve volta/visita da semana. Conceito: a MESMA regra do card (ClientCard).
        // Por quê: o vigilante pode ir a QUALQUER cliente do grupo, sem esperar a vez dele — o Cheguei dele abate a volta dele, e a "Próxima parada" continua a mesma.
        const podeChegar = client.status === "pending" || situacao.esperandoVolta || situacao.esperandoSemana;
        // O que: em que ponto o cliente está. Conceito: if/else em sequência, do mais importante para o menos. Por quê: o selo diz de relance o que fazer com ele.
        const ehProxima = client.id === proximaId;
        let selo = { texto: "Pendente", classe: "badge--pending" };
        if (concluidoHoje(client, visitas, contar(client, "ronda"))) selo = { texto: "Concluído ✓", classe: "badge--done" };
        else if (ehProxima) selo = { texto: "▶ Próxima", classe: "badge--proxima" };
        else if (esperandoProximaVolta(client, visitas)) selo = { texto: "Retornar", classe: "badge--volta" };

        return (
          // O que: key={client.id} + classe extra para a próxima parada. Conceito: "key" estável. Por quê: o React reaproveita a linha certa a cada segundo (o relógio atualiza a tela toda hora).
          <li key={client.id} className={`grupo-clientes__linha ${ehProxima ? "grupo-clientes__linha--proxima" : ""}`}>
            <div className="grupo-clientes__nome">
              <strong>{client.name}</strong> <span className={`badge ${selo.classe}`}>{selo.texto}</span>
              <span className="muted grupo-clientes__endereco">{client.address}</span>
            </div>
            {/* O que: bolinhas e voltas que faltam; local de 1 passagem por ronda não tem faixa, então mostra um texto simples. Conceito: renderização condicional (? :). */}
            {faixa ? <FaixaDeVoltas faixa={faixa} compacta /> : <span className="muted">1 passagem por ronda</span>}
            {/* O que: botões do próprio cliente: trajeto, Cheguei (abate a volta) e, no "⋯", Abater por colega. Conceito: renderização condicional + as mesmas classes da Próxima parada.
                Por quê: para ir a outro local ANTES da próxima parada, basta tocar no Cheguei dele aqui mesmo, sem procurar o card lá embaixo. */}
            <div className="parada__acoes">
              <button type="button" className="btn btn--small" onClick={() => onNavigate(client)}>
                🧭 Trajeto
              </button>
              {podeChegar && (
                <button type="button" className="btn btn--primary btn--small" onClick={() => onArrive(client)}>
                  📍 Cheguei
                </button>
              )}
              {client.status === "pending" && (
                <details className="parada__mais">
                  <summary aria-label="Mais ações">⋯</summary>
                  <button type="button" className="btn btn--violet btn--small" onClick={() => onColleague(client)}>
                    👻 Abater por colega
                  </button>
                </details>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
