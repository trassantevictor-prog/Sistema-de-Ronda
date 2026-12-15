import { concluidoHoje, isExpired, precisaVisitaHoje, voltasQueFaltam } from "../utils/clientRules";

// O que: mostra os cinco indicadores (total, pendentes, concluídos, voltas que faltam, com alerta).
// Conceito: estado derivado — os números são CALCULADOS a partir da lista de clientes, nunca guardados em estado próprio.
// Por quê: assim os indicadores jamais ficam diferentes do que está nos cards.
// Props: visitCountFor = função que conta as visitas do período de um cliente (a mesma dos cards).
export default function StatsCards({ clients, now, visitCountFor }) {
  // O que: conta as visitas do período de um cliente (0 se a função não vier). Por quê: sem ela, nada quebra.
  const contar = (client) => (visitCountFor ? visitCountFor(client) : 0);
  // O que: o mesmo, mas só das visitas desta RONDA. Por quê: o plano semanal já visitado hoje não conta mais como pendente.
  const contarNaRonda = (client) => (visitCountFor ? visitCountFor(client, "ronda") : 0);
  // O que: soma das voltas que faltam em TODOS os locais. Conceito: .reduce (junta a lista em um só número).
  // Por quê: de relance o vigilante vê se ainda precisa retornar; só chega a 0 quando tudo está de fato concluído.
  const voltas = clients.reduce((total, client) => total + voltasQueFaltam(client, contar(client)), 0);

  // O que: descreve os indicadores como dados. Por quê: o JSX abaixo fica curto e sem repetição.
  // "Concluídos" só conta quem terminou TODAS as passagens (antes contava quem encerrou só a 1ª de um VIP 4).
  // "Pendentes" e "Concluídos" usam a mesma regra da rota de hoje (precisaVisitaHoje): o semanal que ainda deve visita conta como pendente.
  const stats = [
    { label: "Total de clientes", value: clients.length, tone: "" },
    { label: "Pendentes", value: clients.filter((client) => precisaVisitaHoje(client, contar(client), contarNaRonda(client))).length, tone: "warning" },
    { label: "Concluídos", value: clients.filter((client) => concluidoHoje(client, contar(client), contarNaRonda(client))).length, tone: "success" },
    { label: "Com alerta", value: clients.filter((client) => isExpired(client, now)).length, tone: "danger" },
    // O que: por último, porque no celular este é o card que ocupa a linha inteira (destaque).
    { label: "Voltas que faltam", value: voltas, tone: voltas > 0 ? "warning" : "success" },
  ];

  return (
    <section className="stats">
      {/* O que: cria um card por indicador. Conceito: lista com .map e key. Por quê: acrescentar um indicador é só incluir uma linha acima. */}
      {stats.map((stat) => (
        <div key={stat.label} className="card stat">
          <p className="muted">{stat.label}</p>
          {/* O que: cor do número conforme o "tone". Conceito: className dinâmico. */}
          <p className={`stat__value stat__value--${stat.tone}`}>{stat.value}</p>
        </div>
      ))}
    </section>
  );
}
