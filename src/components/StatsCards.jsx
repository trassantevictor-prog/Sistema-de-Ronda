import { isExpired } from "../utils/clientRules";

// O que: mostra os quatro indicadores (total, pendentes, concluídos, com alerta).
// Conceito: estado derivado — os números são CALCULADOS a partir da lista de clientes, nunca guardados em estado próprio.
// Por quê: assim os indicadores jamais ficam diferentes do que está nos cards.
export default function StatsCards({ clients, now }) {
  // O que: descreve os quatro indicadores como dados. Por quê: o JSX abaixo fica curto e sem repetição.
  const stats = [
    { label: "Total de clientes", value: clients.length, tone: "" },
    { label: "Pendentes", value: clients.filter((client) => client.status === "pending").length, tone: "warning" },
    { label: "Concluídos", value: clients.filter((client) => client.status === "done").length, tone: "success" },
    { label: "Com alerta", value: clients.filter((client) => isExpired(client, now)).length, tone: "danger" },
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
