import { useEffect, useRef, useState } from "react";
import { STATUS_LABELS, WARNING_MS } from "../constants";
import { cronometroDaVolta, descricaoDaRegra, faltaTexto, isExpired, passagensNoCiclo, prazoDaSemana, regraDoCliente, visitasDaSemanaQueFaltam, voltasQueFaltam } from "../utils/clientRules";
import { formatDate, formatTime } from "../utils/format";

// O que: card de UM cliente: situação, voltas que faltam, observações, cronômetro e botões de ação — em estilo sanfona (accordion).
// Conceito: componente de apresentação — recebe os dados e as funções por props; a sanfona é o único estado próprio dele.
// Por quê: o card pode ser repetido para os 16 clientes; a lógica fica no Hook useRonda.
export default function ClientCard({ client, now, visitCountFor, comandoSanfona, onArrive, onFinish, onReopen, onColleague, onNavigate, onDelete }) {
  // O que: frequência do local (padrão 1), período (ronda ou semana) e passagens feitas no CICLO ATUAL (volta a 0 depois da última).
  // Conceito: cálculo durante a renderização (sem useState) — feito ANTES da sanfona, porque o estado inicial dela depende disto.
  // Por quê: o contador nunca passa de "4 de 4" e recomeça sozinho.
  const { visitas: frequencia, periodo } = regraDoCliente(client);
  const visitasHoje = visitCountFor ? visitCountFor(client) : 0;
  const rotuloPeriodo = periodo === "semana" ? "nesta semana" : "nesta ronda";
  const noCiclo = passagensNoCiclo(visitasHoje, frequencia);
  // O que: quantas voltas DA RONDA ainda faltam (regra única, a mesma do painel, dos mapas e dos avisos). Se a passagem está em andamento, é o que falta DEPOIS dela. Nos planos semanais é 0.
  const faltam = voltasQueFaltam(client, visitasHoje);
  // O que: plano SEMANAL (MASTER, PLUS...): a cota vale pela semana. "faltamSemana" = visitas que ainda deve; "feitasSemana" = visitas já feitas (no máximo a cota).
  // Por quê: conta pelas visitas gravadas na semana, não pelo status — o status continua "Concluído" quando a semana vira e não avisaria a visita nova.
  const semanal = periodo === "semana";
  const faltamSemana = visitasDaSemanaQueFaltam(client, visitasHoje);
  const feitasSemana = Math.min(visitasHoje, frequencia);
  const prazo = prazoDaSemana(now);
  // O que: ciclo completo = local encerrado com TODAS as passagens feitas (nenhuma volta e nenhuma visita da semana faltando). Só vale para locais de mais de 1 passagem.
  const cicloCompleto = frequencia > 1 && client.status === "done" && faltam === 0 && faltamSemana === 0;
  const cicloIncompleto = frequencia > 1 && !cicloCompleto;
  // O que: "esperando a próxima volta" = encerrou esta passagem, mas ainda faltam voltas da ronda (precisa retornar).
  // Por quê: antes o selo mostrava "Concluído" depois da 1ª passagem de um VIP 4, e o vigilante achava que o local estava terminado.
  const esperandoVolta = frequencia > 1 && client.status === "done" && faltam > 0;
  // O que: "esperando a semana" = encerrou, mas ainda deve visitas nesta semana (plano semanal). Por quê: PLUS/MASTER não podem aparecer como "Concluído" se a semana ainda cobra visita.
  const esperandoSemana = client.status === "done" && faltamSemana > 0;

  // O que: controla se a sanfona deste card está aberta ou fechada. Conceito: cada card guarda o SEU booleano (estado local).
  // Por quê: ao carregar a página, locais realmente concluídos começam fechados (lista mais compacta); pendentes, ativos e os que esperam a próxima volta ou visita da semana, abertos.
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

  // O que: valores derivados do cliente e da hora atual. Conceito: cálculo durante a renderização (sem useState).
  const isActive = client.status === "active";
  // O que: cronômetro da PRÓXIMA volta (ou visita): null enquanto não há nenhum valendo. Por quê: ele não roda durante o atendimento, só depois de encerrar a passagem.
  const cronometro = cronometroDaVolta(client, now);
  const expired = isExpired(client, now);

  // O que: selo (a "etiqueta" do canto do card). Quem encerrou só esta passagem ganha o selo "Faltam N" em vez de "Concluído".
  // Conceito: dois valores derivados (classe de cor + texto) escolhidos com ternário.
  // Plano semanal que encerrou mas deve visitas: "Semana 1/2" (laranja). Plano por ronda com voltas faltando: "Faltam 3".
  const seloClasse = esperandoVolta || esperandoSemana ? "volta" : client.status;
  const seloTexto = esperandoSemana ? `Semana ${feitasSemana}/${frequencia}` : esperandoVolta ? `${faltam === 1 ? "Falta" : "Faltam"} ${faltam}` : STATUS_LABELS[client.status];

  // O que: textos da faixa de voltas (locais de mais de 1 passagem OU de plano semanal). Conceito: variáveis preenchidas por if/else conforme a situação.
  // Por quê: a faixa fica fora da sanfona e usa letra GRANDE — de noite, na chuva, dá para ler de relance.
  const mostraFaixa = frequencia > 1 || semanal;
  let voltasTom = "faltam";
  let voltasTitulo = faltaTexto(faltam, "volta");
  let voltasDetalhe = `${noCiclo} de ${frequencia} passagens ${rotuloPeriodo}${esperandoVolta ? " • precisa retornar" : ""}`;
  if (semanal) {
    // O que: plano semanal. Em andamento: azul. Devendo visita: laranja (vermelho nas últimas 48 h da semana). Cota feita: verde.
    if (isActive) {
      voltasTom = "andamento";
      voltasTitulo = `Visita ${feitasSemana} de ${frequencia} da semana`;
      voltasDetalhe = faltamSemana > 0 ? `Depois desta, ${faltaTexto(faltamSemana, "visita").toLowerCase()} nesta semana` : "Esta é a última visita da semana";
    } else if (faltamSemana > 0) {
      voltasTom = prazo.urgente ? "urgente" : "faltam";
      voltasTitulo = `${faltaTexto(faltamSemana, "visita")} nesta semana`;
      voltasDetalhe = prazo.texto;
    } else {
      voltasTom = "completo";
      voltasTitulo = "Semana em dia ✓";
      voltasDetalhe = `${feitasSemana} de ${frequencia} ${frequencia === 1 ? "visita" : "visitas"} nesta semana`;
    }
  } else if (cicloCompleto) {
    voltasTom = "completo";
    voltasTitulo = "Completo ✓";
    voltasDetalhe = `${frequencia} de ${frequencia} passagens ${rotuloPeriodo}`;
  } else if (isActive) {
    voltasTom = "andamento";
    voltasTitulo = `Passagem ${noCiclo} de ${frequencia}`;
    voltasDetalhe = `Depois desta, ${faltaTexto(faltam, "volta").toLowerCase()}`;
  }
  // O que: bolinhas do progresso: ● feita, ○ que falta. Conceito: String.repeat. Por quê: de relance, sem ler número. Só até 8 passagens, para caber na linha.
  const feitas = semanal ? feitasSemana : cicloCompleto ? frequencia : noCiclo;
  const pontos = frequencia <= 8 ? "●".repeat(feitas) + "○".repeat(frequencia - feitas) : "";

  // O que: só local de MAIS de 1 passagem POR RONDA tem cronômetro. Por quê: VIP de 1 volta não tem próxima volta para esperar, e os planos semanais (MASTER, PLUS...) usam o painel "Visitas da semana".
  const temCronometro = frequencia > 1 && !semanal;
  // O que: rótulo e texto do cronômetro conforme a situação. Contando: "PRÓXIMA VOLTA EM 01:29:59". Em atendimento: parado, avisando que ele começa ao encerrar a passagem.
  let timerRotulo = "CRONÔMETRO";
  let timerText = "Não iniciado";
  if (cronometro) {
    timerRotulo = "PRÓXIMA VOLTA EM";
    timerText = formatTime(cronometro.restante);
  } else if (isActive) {
    timerText = "Começa ao encerrar";
  } else if (client.status === "done" && !esperandoVolta) {
    timerText = "Finalizado";
  }

  // O que: classe de cor do cronômetro: vermelho vencido, amarelo quando faltam menos de 15 min.
  const timerTone = expired ? "expired" : cronometro && cronometro.restante < WARNING_MS ? "warning" : "";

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
        <span className={`badge badge--${seloClasse}`}>{seloTexto}</span>
        <span className="client-card__arrow" aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </header>

      {/* O que: faixa das voltas / visitas da semana, FORA da sanfona (fica à vista mesmo com o card fechado). Conceito: renderização condicional (só locais de mais de 1 passagem ou de plano semanal). */}
      {mostraFaixa && (
        <div className={`voltas voltas--${voltasTom}`} role="status">
          {pontos && <span className="voltas__pontos" aria-hidden="true">{pontos}</span>}
          <div className="voltas__texto">
            <strong className="voltas__titulo">{voltasTitulo}</strong>
            <span className="voltas__detalhe">{voltasDetalhe}</span>
          </div>
        </div>
      )}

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

        {/* O que: cronômetro da próxima volta. Contando, o tempo aparece GRANDE; parado ("Não iniciado" / "Começa ao encerrar" / "Finalizado"), vira uma linha pequena. Conceito: renderização condicional + classe extra. */}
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
            (cicloIncompleto || esperandoSemana ? (
              // O que: em locais de 4x (ou com visita da semana por fazer), o botão chama a PRÓXIMA passagem em vez de deixar o local "encerrado".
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
      </div>
    </article>
  );
}
