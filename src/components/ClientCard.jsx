import { useEffect, useRef, useState } from "react";
import { STATUS_LABELS, WARNING_MS } from "../constants";
import { cronometroDaVolta, descricaoDaRegra, faixaDeVoltas, isExpired, prazoDaSemana, situacaoDoCliente } from "../utils/clientRules";
import { formatDate, formatTime } from "../utils/format";
import FaixaDeVoltas from "./FaixaDeVoltas";

// O que: card de UM cliente: situação, voltas que faltam, observações, cronômetro e botões de ação — em estilo sanfona (accordion).
// Conceito: componente de apresentação — recebe os dados e as funções por props; a sanfona é o único estado próprio dele.
// Por quê: durante o plantão a Estratégia mostra tudo; o card é a lista completa ("Ver todos os locais"), com busca, filtro e exclusão.
export default function ClientCard({ client, now, visitCountFor, comandoSanfona, onArrive, onReopen, onColleague, onNavigate, onEdit, onDelete }) {
  // O que: tudo o que o card precisa saber das voltas (passagens do ciclo, o que falta, se o ciclo fechou...), pela MESMA regra da Estratégia.
  // Conceito: cálculo durante a renderização (sem useState) — feito ANTES da sanfona, porque o estado inicial dela depende disto.
  const visitasHoje = visitCountFor ? visitCountFor(client) : 0;
  const situacao = situacaoDoCliente(client, visitasHoje);
  const { frequencia, semanal, faltam, feitasSemana, cicloCompleto, esperandoVolta, esperandoSemana } = situacao;
  const faixa = faixaDeVoltas(situacao, prazoDaSemana(now));

  // O que: controla se a sanfona deste card está aberta ou fechada. Conceito: cada card guarda o SEU booleano (estado local).
  // Por quê: ao carregar a página, locais realmente concluídos começam fechados (lista mais compacta); pendentes e os que esperam a próxima volta ou visita da semana, abertos.
  // Depois de um "Recolher/Expandir todos", um card que aparece só agora (ex.: ao trocar o filtro de grupo) já nasce no estado do último comando.
  const [aberto, setAberto] = useState(comandoSanfona?.n > 0 ? comandoSanfona.aberto : client.status !== "done" || esperandoVolta || esperandoSemana);

  // O que: reage ao botão geral ("Recolher todos" / "Expandir todos"). Conceito: useEffect que observa uma prop + useRef para lembrar o último comando já aplicado.
  // Por quê: o ref impede que o card refaça um comando antigo ao ser desenhado de novo; só um clique NOVO (n maior) muda o estado.
  const ultimoComando = useRef(comandoSanfona?.n ?? 0);
  useEffect(() => {
    if (!comandoSanfona || comandoSanfona.n === ultimoComando.current) return;
    ultimoComando.current = comandoSanfona.n;
    setAberto(comandoSanfona.aberto);
  }, [comandoSanfona]);

  // O que: cronômetro da PRÓXIMA volta (ou visita): null enquanto não há nenhum valendo. Por quê: ele nasce no Cheguei e só existe se ainda falta volta.
  const cronometro = cronometroDaVolta(client, now);
  const expired = isExpired(client, now);

  // O que: selo (a "etiqueta" do canto do card). Quem já chegou, mas ainda deve voltas, ganha o selo "Faltam N" em vez de "Concluído".
  // Conceito: dois valores derivados (classe de cor + texto) escolhidos com ternário.
  // Plano semanal que visitou mas deve visitas: "Semana 1/2" (laranja). Plano por ronda com voltas faltando: "Faltam 3".
  const seloClasse = esperandoVolta || esperandoSemana ? "volta" : client.status;
  const seloTexto = esperandoSemana ? `Semana ${feitasSemana}/${frequencia}` : esperandoVolta ? `${faltam === 1 ? "Falta" : "Faltam"} ${faltam}` : STATUS_LABELS[client.status];

  // O que: só local de MAIS de 1 passagem POR RONDA tem cronômetro. Por quê: VIP de 1 volta não tem próxima volta para esperar, e os planos semanais (MASTER, PLUS...) usam o painel "Visitas da semana".
  const temCronometro = frequencia > 1 && !semanal;
  // O que: rótulo e texto do cronômetro conforme a situação. Contando: "PRÓXIMA VOLTA EM 01:29:59".
  let timerRotulo = "CRONÔMETRO";
  let timerText = "Não iniciado";
  if (cronometro) {
    timerRotulo = "PRÓXIMA VOLTA EM";
    timerText = formatTime(cronometro.restante);
  } else if (client.status === "done" && !esperandoVolta) {
    timerText = "Finalizado";
  }

  // O que: classe de cor do cronômetro: vermelho vencido, amarelo quando faltam menos de 15 min.
  const timerTone = expired ? "expired" : cronometro && cronometro.restante < WARNING_MS ? "warning" : "";

  // O que: pode tocar em Cheguei quem está pendente OU já chegou mas ainda deve volta/visita da semana. Por quê: não existe mais "Próxima passagem": o Cheguei conta a passagem seguinte.
  const podeChegar = client.status === "pending" || esperandoVolta || esperandoSemana;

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
        <span className={`badge badge--${seloClasse}`}>{seloTexto}</span>
        <span className="client-card__arrow" aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </header>

      {/* O que: faixa das voltas / visitas da semana, FORA da sanfona (fica à vista mesmo com o card fechado). Conceito: componente compartilhado com a Estratégia; só aparece em locais de mais de 1 passagem ou de plano semanal. */}
      <FaixaDeVoltas faixa={faixa} />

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

        {/* O que: cronômetro da próxima volta. Contando, o tempo aparece GRANDE; parado ("Não iniciado" / "Finalizado"), vira uma linha pequena. Conceito: renderização condicional + classe extra. */}
        {/* Por quê: local de 1 volta não tem cronômetro (nada a esperar), então a caixa nem aparece. */}
        {temCronometro && (
          <div className={`timer-box ${cronometro ? "" : "timer-box--parado"}`}>
            <p className="muted">{timerRotulo}</p>
            <p className={`timer timer--${timerTone}`}>{timerText}</p>
            {expired && <p className="timer__alert">⚠ Hora da próxima volta</p>}
          </div>
        )}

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
          {podeChegar && (
            <button type="button" className="btn btn--primary btn--small" onClick={() => onArrive(client)}>
              📍 Cheguei
            </button>
          )}
          {/* O que: "Nova contagem" (ciclo completo) ou "Reabrir" volta o local para pendente. Só aparece quando o local está de fato encerrado. Por quê: é o que prepara a noite seguinte. */}
          {client.status === "done" && !podeChegar && (
            <button type="button" className="btn btn--small" onClick={() => onReopen(client)}>
              {cicloCompleto ? "↻ Nova contagem" : "↻ Reabrir"}
            </button>
          )}
          {client.status !== "done" && (
            <button type="button" className="btn btn--violet btn--small" onClick={() => onColleague(client)}>
              👻 Abater por colega
            </button>
          )}
          {/* O que: Editar e Excluir só aparecem se o App passar onEdit/onDelete (sem a função, o botão some). Conceito: renderização condicional. */}
          {onEdit && (
            <button type="button" className="btn btn--small" onClick={() => onEdit(client)}>
              ✏️ Editar cliente
            </button>
          )}
          {onDelete && (
            <button type="button" className="btn btn--danger btn--small" onClick={handleDelete}>
              Excluir cliente
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
