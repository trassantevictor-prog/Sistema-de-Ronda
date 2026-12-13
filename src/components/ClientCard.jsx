import { useEffect, useRef, useState } from "react";
import { STATUS_LABELS, WARNING_MS } from "../constants";
import { descricaoDaRegra, isExpired, passagensNoCiclo, regraDoCliente } from "../utils/clientRules";
import { formatDate, formatTime } from "../utils/format";

// O que: card de UM cliente: situação, observações, cronômetro, passagens do dia e botões de ação — em estilo sanfona (accordion).
// Conceito: componente de apresentação — recebe os dados e as funções por props; a sanfona é o único estado próprio dele.
// Por quê: o card pode ser repetido para os 16 clientes; a lógica fica no Hook useRonda.
export default function ClientCard({ client, now, visitCountFor, comandoSanfona, onArrive, onFinish, onReopen, onColleague, onNavigate, onDelete }) {
  // O que: controla se a sanfona deste card está aberta ou fechada. Conceito: cada card guarda o SEU booleano (estado local).
  // Por quê: ao carregar a página, locais já finalizados começam fechados (lista mais compacta) e os pendentes/ativos, abertos.
  // Depois de um "Recolher/Expandir todos", um card que aparece só agora (ex.: ao trocar o filtro de grupo) já nasce no estado do último comando.
  const [aberto, setAberto] = useState(comandoSanfona?.n > 0 ? comandoSanfona.aberto : client.status !== "done");

  // O que: reage ao botão geral ("Recolher todos" / "Expandir todos"). Conceito: useEffect que observa uma prop + useRef para lembrar o último comando já aplicado.
  // Por quê: o ref impede que o card refaça um comando antigo ao ser desenhado de novo; só um clique NOVO (n maior) muda o estado.
  const ultimoComando = useRef(comandoSanfona?.n ?? 0);
  useEffect(() => {
    if (!comandoSanfona || comandoSanfona.n === ultimoComando.current) return;
    ultimoComando.current = comandoSanfona.n;
    setAberto(comandoSanfona.aberto);
  }, [comandoSanfona]);

  // O que: valores derivados do cliente e da hora atual. Conceito: cálculo durante a renderização (sem useState).
  const expired = isExpired(client, now);
  const isActive = client.status === "active";
  const remaining = isActive ? client.timerEnd - now : 0;

  // O que: frequência do local (padrão 1) e passagens feitas no CICLO ATUAL (volta a 0 depois da última).
  // Por quê: o contador nunca passa de "4 de 4" e recomeça sozinho.
  const { visitas: frequencia, periodo } = regraDoCliente(client);
  const visitasHoje = visitCountFor ? visitCountFor(client) : 0;
  const rotuloPeriodo = periodo === "semana" ? "nesta semana" : "nesta ronda";
  const noCiclo = passagensNoCiclo(visitasHoje, frequencia);
  const faltam = frequencia - noCiclo;
  // O que: ciclo completo = local encerrado depois de fazer todas as passagens (há visitas e o resto da divisão é 0).
  // Por quê: logo após a 4ª passagem o card mostra "4 de 4 ✓" em vez de "0 de 4".
  const cicloCompleto = frequencia > 1 && client.status === "done" && visitasHoje > 0 && noCiclo === 0;
  const cicloIncompleto = frequencia > 1 && !cicloCompleto;

  // O que: texto do cronômetro conforme a situação.
  let timerText = "Não iniciado";
  if (isActive) timerText = formatTime(remaining);
  if (client.status === "done") timerText = "Finalizado";

  // O que: classe de cor do cronômetro: vermelho vencido, amarelo quando faltam menos de 15 min.
  const timerTone = expired ? "expired" : isActive && remaining < WARNING_MS ? "warning" : "";

  // O que: pede o nome do colega e, se informado, repassa ao App.
  const handleColleague = () => {
    const colleague = window.prompt("Qual colega realizou o atendimento?");
    if (colleague?.trim()) onColleague(client, colleague.trim());
  };

  // O que: confirma antes de excluir. Por quê: excluir um cliente do roteiro não tem volta.
  const handleDelete = () => {
    if (window.confirm(`Excluir ${client.name} do roteiro?`)) onDelete(client);
  };

  return (
    <article className={`card client-card ${expired ? "client-card--expired" : ""}`}>
      {/* O que: cabeçalho clicável da sanfona (nome + endereço + selo + seta). Conceito: alternar o booleano a cada clique. */}
      <header
        className="client-card__header accordion__header"
        onClick={() => setAberto((atual) => !atual)}
        aria-expanded={aberto}
        style={{ cursor: "pointer", userSelect: "none" }}
      >
        {/* O que: o bloco de texto ocupa todo o espaço livre (flex: 1 no CSS). Por quê: assim o selo e a seta ficam sempre colados na borda direita, na mesma coluna em todos os cards. */}
        <div className="client-card__info">
          <h4>{client.name}</h4>
          <p className="muted">{client.address}</p>
        </div>
        <span className={`badge badge--${client.status}`}>{STATUS_LABELS[client.status]}</span>
        <span className="client-card__arrow" aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </header>

      {/* O que: conteúdo que sobe e desce. Conceito: maxHeight animado (0 = fechado, valor alto = aberto). */}
      <div
        className="accordion__body"
        style={{
          overflow: "hidden",
          maxHeight: aberto ? "1200px" : "0px",
          opacity: aberto ? 1 : 0,
          transition: "max-height 0.25s ease, opacity 0.25s ease",
        }}
      >
        {/* O que: grupo, plano, regra de visitas, turno e código ST. Por quê: o vigilante vê de relance o que precisa cumprir neste cliente. */}
        {(client.grupo || client.plano) && (
          <p className="hint">
            {[client.grupo, client.plano, descricaoDaRegra(client), client.turno, client.st ? `ST ${client.st}` : null].filter(Boolean).join(" • ")}
          </p>
        )}
        {client.notes && <p className="muted">{client.notes}</p>}
        {client.requiredEvidence.length > 0 && <p className="hint">Comprovantes previstos: {client.requiredEvidence.join(" + ")}</p>}

        {/* O que: progresso das passagens do ciclo. Ao completar a última, mostra "4 de 4 ✓" e avisa que a próxima passagem recomeça a contagem. */}
        {frequencia > 1 && (
          <p className={`hint ${cicloIncompleto ? "hint--alert" : ""}`}>
            {cicloCompleto
              ? `Passagens ${rotuloPeriodo}: ${frequencia} de ${frequencia} ✓ — ciclo completo; a próxima passagem inicia nova contagem`
              : `Passagens ${rotuloPeriodo}: ${noCiclo} de ${frequencia}${client.status === "done" ? ` — faltam ${faltam}` : ""}`}
          </p>
        )}

        <div className="timer-box">
          <p className="muted">CRONÔMETRO • limite de 1h30</p>
          <p className={`timer timer--${timerTone}`}>{timerText}</p>
          {expired && <p className="timer__alert">⚠ Tempo esgotado</p>}
        </div>

        {client.arrival && (
          <p className="muted">
            Chegada: {client.arrival.method} • {formatDate(client.arrival.at)}
            {Array.isArray(client.arrival.videos) && client.arrival.videos.length > 0
              ? ` • ${client.arrival.videos.length} vídeos confirmados`
              : ""}
          </p>
        )}
        {client.abatidoPor && <p className="colleague">Abatido por: {client.abatidoPor}</p>}

        <div className="client-card__actions">
          <button type="button" className="btn btn--small" onClick={() => onNavigate(client)}>
            🧭 Traçar trajeto
          </button>
          {client.status === "pending" && (
            <button type="button" className="btn btn--primary btn--small" onClick={() => onArrive(client)}>
              📍 Cheguei
            </button>
          )}
          {isActive && (
            <button type="button" className="btn btn--success btn--small" onClick={() => onFinish(client)}>
              {cicloIncompleto ? "✓ Encerrar esta passagem" : "✓ Concluir"}
            </button>
          )}
          {client.status === "done" &&
            (cicloIncompleto ? (
              // O que: em locais de 4x, o verde chama a PRÓXIMA passagem em vez de deixar o local "encerrado".
              <button type="button" className="btn btn--primary btn--small" onClick={() => onReopen(client)}>
                → Próxima passagem
              </button>
            ) : (
              // O que: com o ciclo completo, o botão vira "Nova contagem" (volta o local para pendente, em 0 de 4).
              <button type="button" className="btn btn--small" onClick={() => onReopen(client)}>
                {cicloCompleto ? "↻ Nova contagem" : "↻ Reabrir"}
              </button>
            ))}
          {client.status !== "done" && (
            <button type="button" className="btn btn--violet btn--small" onClick={handleColleague}>
              👻 Abater por colega
            </button>
          )}
          <button type="button" className="btn btn--danger btn--small" onClick={handleDelete}>
            Excluir cliente
          </button>
        </div>

        {client.status === "done" && cicloIncompleto && (
          <p className="muted">Este local ainda tem {faltam} passagem{faltam > 1 ? "s" : ""} {rotuloPeriodo}.</p>
        )}
      </div>
    </article>
  );
}
