import { useCallback, useEffect, useRef, useState } from "react";
import { GRUPOS, HISTORY_LIMIT, TIMER_DURATION_MS } from "../constants";
import { CLIENTES_EXEMPLO } from "../data/clientesExemplo";
import { createClient } from "../utils/clientFactory";
import { cronometroDaVolta, faltaTexto, isExpired, mesmoPeriodo, passagensNoCiclo, regraDoCliente, visitasDaSemanaQueFaltam, voltasQueFaltam } from "../utils/clientRules";
import { createId } from "../utils/createId";
import { supabase } from "../utils/supabaseClient";
import { useLocalStorage } from "./useLocalStorage";

// O que: lista das colunas que o app realmente usa da tabela "locais". Conceito: constante nomeada.
// Por quê: antes a consulta usava select("*") e trazia colunas a mais (como o dono, user_id). Pedir só o necessário expõe menos dado no navegador e na rede.
const COLUNAS_LOCAIS = "id, nome, endereco, dados";

// O que: campos que "param" o cronômetro de um cliente. Conceito: objeto reaproveitado. Por quê: concluir, reabrir e abater usam o mesmo reset.
const TIMER_OFF = { timerEnd: null, alertSent: false };

// O que: separa os campos de controle do cliente (status, cronômetro, chegada...).
// Por quê: no Supabase isso vive na coluna "dados" (jsonb) da tabela locais; nome e endereço viram colunas próprias.
// IMPORTANTE: toda alteração de cliente grava este objeto INTEIRO na coluna "dados". Campo que não estiver aqui é apagado do banco.
const toDados = (client) => ({
  grupo: client.grupo ?? null,
  plano: client.plano ?? null,
  metaSemanal: client.metaSemanal ?? null,
  st: client.st ?? null,
  bairro: client.bairro ?? "",
  turno: client.turno ?? null,
  notes: client.notes ?? "",
  requiredEvidence: client.requiredEvidence ?? [],
  frequencia: client.frequencia ?? 1,
  videos: client.videos ?? [],
  status: client.status,
  timerEnd: client.timerEnd,
  alertSent: client.alertSent,
  arrival: client.arrival,
  abatidoPor: client.abatidoPor,
});

// O que: posição do grupo na lista GRUPOS (N1 = 0 ... S3 = 7); sem grupo vai para o fim.
// Por quê: o banco devolve os locais em ordem de id; a tela mostra N1 primeiro, depois N2, N3, N4, C1, C2, C3 e S3.
const posicaoDoGrupo = (client) => {
  const i = GRUPOS.indexOf(client.grupo);
  return i === -1 ? GRUPOS.length : i;
};

// O que: converte uma linha da tabela "locais" no objeto de cliente que a tela espera.
// Conceito: ordem do spread (...) — o que vem DEPOIS vence o que vem antes. Por quê: "dados" é um campo livre do banco; se alguém gravasse lá dentro
// um "id" ou "name" falsos, eles não podem trocar o id/nome/endereço reais da linha. Por isso id, name e address ficam por último.
const toClient = (row) => ({
  notes: "",
  requiredEvidence: [],
  frequencia: 1,
  videos: [],
  grupo: null,
  plano: null,
  metaSemanal: null,
  st: null,
  bairro: "",
  turno: null,
  status: "pending",
  timerEnd: null,
  alertSent: false,
  arrival: null,
  abatidoPor: null,
  ...(row.dados ?? {}),
  id: row.id,
  name: row.nome,
  address: row.endereco || row.nome,
});

// O que: Hook com TODA a lógica do roteiro, agora sincronizada com o Supabase.
// Conceito: Custom Hook. Por quê: os componentes só desenham a tela; as regras ficam aqui.
export function useRonda(now, notify, user) {
  // O que: clientes e visitas vindos do banco. Por quê: com RLS, cada usuário só recebe os próprios dados.
  const [clients, setClients] = useState([]);
  const [visitas, setVisitas] = useState([]);
  const [loading, setLoading] = useState(true);
  // O que: histórico continua no navegador (é efêmero, não precisa de banco).
  const [history, setHistory] = useLocalStorage("ronda_history", []);
  // O que: espelho da lista para o sync ler o objeto completo. Por quê: o estado atualiza async; a referência é imediata.
  const clientsRef = useRef([]);
  useEffect(() => { clientsRef.current = clients; }, [clients]);

  // O que: registra um evento no início do histórico, mantendo só os mais recentes.
  const addHistory = useCallback(
    (message, type = "info") => {
      const event = { id: createId(), message, type, at: Date.now() };
      setHistory((current) => [event, ...current].slice(0, HISTORY_LIMIT));
    },
    [setHistory],
  );

  // O que: carrega locais e visitas do Supabase quando o usuário entra (e limpa quando sai).
  // Conceito: useEffect com cleanup. Por quê: evita atualizar estado de tela que foi desmontada.
  useEffect(() => {
    if (!user) {
      setClients([]);
      setVisitas([]);
      setLoading(false);
      return;
    }
    let ativo = true;
    setLoading(true);
    (async () => {
      const { data: locais, error } = await supabase.from("locais").select(COLUNAS_LOCAIS).order("id");
      if (!ativo) return;
      if (error) {
        notify("Erro ao carregar o roteiro do banco.", "alert");
        setLoading(false);
        return;
      }
      const lista = locais ?? [];
      // O que: .sort é estável: dentro de cada grupo continua a ordem do banco.
      setClients(lista.map(toClient).sort((a, b) => posicaoDoGrupo(a) - posicaoDoGrupo(b)));
      const { data: visitasRows } = await supabase.from("visitas").select("local_id, visitado_em").order("visitado_em");
      if (!ativo) return;
      setVisitas(visitasRows ?? []);
      setLoading(false);
    })();
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // O que: altera campos de UM cliente na tela E no banco.
  // Conceito: imutabilidade (.map + spread) + sync assíncrono. Por quê: a tela responde na hora; o banco confirma em seguida.
  const updateClient = (id, changes) => {
    setClients((current) => current.map((client) => (client.id === id ? { ...client, ...changes } : client)));
    const anterior = clientsRef.current.find((client) => client.id === id);
    const atualizado = anterior ? { ...anterior, ...changes } : null;
    if (atualizado) {
      supabase
        .from("locais")
        .update({ dados: toDados(atualizado) })
        .eq("id", id)
        .then(({ error }) => {
          if (error) notify("Falha ao salvar no banco. Os dados ficam neste aparelho até sincronizar.", "alert");
        });
    }
  };

  // O que: vigia os cronômetros da PRÓXIMA volta (ou visita) e avisa, na tela e por voz, quando o 1h30 acaba: está na hora de retornar.
  useEffect(() => {
    const expired = clients.filter((client) => isExpired(client, now) && !client.alertSent);
    if (expired.length === 0) return;
    setClients((current) =>
      current.map((client) => (expired.some((item) => item.id === client.id) ? { ...client, alertSent: true } : client)),
    );
    expired.forEach((client) => {
      addHistory(`Hora da próxima volta em ${client.name}.`, "alert");
      notify(`Hora da próxima volta: ${client.name}.`, "alert", `Atenção. Passou uma hora e trinta minutos. Está na hora da próxima volta em ${client.name}.`);
    });
  }, [clients, now, setClients, addHistory, notify]);

  // O que: cadastra um cliente novo no fim do roteiro, direto no banco.
  const addClient = async (data) => {
    const novo = createClient(data);
    const { data: inserido, error } = await supabase
      .from("locais")
      .insert({ nome: novo.name, endereco: novo.address, dados: toDados(novo) })
      .select(COLUNAS_LOCAIS)
      .single();
    if (error || !inserido) {
      notify("Cliente não salvo no banco. Tente novamente.", "alert");
      return;
    }
    setClients((current) => [...current, toClient(inserido)]);
    addHistory(`Cliente ${novo.name} cadastrado.`);
    notify(`Cliente ${novo.name} cadastrado.`, "success", `Cliente ${novo.name} cadastrado no roteiro.`);
  };

  // O que: carrega os clientes de exemplo (dados fictícios de src/data/clientesExemplo.js) em UMA só inserção no banco.
  // Conceito: função assíncrona + insert em lote (array). Por quê: quem acabou de criar a conta vê o painel funcionando sem digitar nada; uma ida ao banco é mais rápida que dezesseis.
  const addExampleClients = async () => {
    const novos = CLIENTES_EXEMPLO.map(createClient);
    const linhas = novos.map((novo) => ({ nome: novo.name, endereco: novo.address, dados: toDados(novo) }));
    const { data: inseridos, error } = await supabase.from("locais").insert(linhas).select();
    if (error || !inseridos) {
      notify("Não foi possível carregar os clientes de exemplo. Tente novamente.", "alert");
      return;
    }
    // O que: junta com os que já existem e mantém a ordem por grupo (N1 primeiro...). Conceito: imutabilidade (novo array) + .sort estável.
    setClients((current) => [...current, ...inseridos.map(toClient)].sort((a, b) => posicaoDoGrupo(a) - posicaoDoGrupo(b)));
    addHistory(`${inseridos.length} clientes de exemplo carregados.`);
    notify(`${inseridos.length} clientes de exemplo carregados.`, "success", "Clientes de exemplo carregados.");
  };

  // O que: remove um cliente e as visitas dele.
  const deleteClient = (client) => {
    setClients((current) => current.filter((item) => item.id !== client.id));
    setVisitas((current) => current.filter((visita) => visita.local_id !== client.id));
    // O que: o .then() é o que dispara a consulta (sem ele o Supabase não envia nada). Por quê: antes as visitas do cliente excluído ficavam no banco.
    supabase.from("visitas").delete().eq("local_id", client.id).then(() => {});
    supabase.from("locais").delete().eq("id", client.id).then(({ error }) => {
      if (error) notify("Falha ao excluir no banco.", "alert");
    });
    addHistory(`Cliente ${client.name} excluído.`);
  };

  // O que: registra a chegada E grava a visita na tabela "visitas". O cronômetro NÃO roda durante o atendimento: ele só começa quando a passagem é encerrada (finishClient).
  // Nos locais com checklist (ex.: um prédio com várias câmeras a conferir), guarda também quais vídeos foram confirmados nesta passagem.
  const registerArrival = (client, method, fileName, videos = []) => {
    const at = Date.now();
    // O que: regra do plano (ex.: VIP 3 = 3 por ronda; MASTER = 2 por semana). Por quê: define o tamanho do ciclo e o período da contagem.
    const { visitas: frequencia, periodo } = regraDoCliente(client);
    const semanal = periodo === "semana";
    // O que: conta as visitas do PERÍODO (ronda ou semana) e descobre o número desta passagem DENTRO DO CICLO.
    // Por quê: depois da última, a contagem recomeça em 1; nunca mais aparece "passagem 8 de 4".
    const visitasNoPeriodo = visitas.filter((visita) => visita.local_id === client.id && mesmoPeriodo(visita.visitado_em, at, periodo)).length;
    const passagem = passagensNoCiclo(visitasNoPeriodo, frequencia) + 1;
    // O que: a última passagem do ciclo (ex.: 4 de 4) fecha o ciclo. Locais de 1x não entram aqui (frequencia = 1).
    // Por quê: confirmar a 4ª passagem já encerra o local, sem esperar o cronômetro nem apertar "Concluir".
    const fechaCiclo = frequencia > 1 && passagem === frequencia;
    updateClient(client.id, {
      // O que: última passagem → "done"; as demais → "active" (em atendimento). Nos dois casos o cronômetro da volta anterior é desligado: o vigilante já chegou.
      status: fechaCiclo ? "done" : "active",
      ...TIMER_OFF,
      arrival: { method, at, fileName: fileName || null, videos },
    });
    const visitadoEm = new Date(at).toISOString();
    // O que: soma a visita na tela ANTES de o banco responder. Por quê: o contador e o card ficam certos na hora, sem piscar "3 de 4".
    setVisitas((current) => [...current, { local_id: client.id, visitado_em: visitadoEm }]);
    supabase
      .from("visitas")
      .insert({ local_id: client.id, visitado_em: visitadoEm, observacao: method })
      .then(({ error }) => {
        if (error) notify("Visita registrada só neste aparelho (falha no banco).", "alert");
      });
    const detalhe = frequencia > 1 ? ` (passagem ${passagem} de ${frequencia})` : "";
    // O que: aviso das voltas que faltam DEPOIS desta passagem (só nas passagens que não fecham o ciclo). Por quê: o vigilante fica sabendo, na tela e por voz, que precisa retornar.
    // Nos planos semanais o aviso fala em "visitas nesta semana" (não precisa voltar na mesma noite); nos de ronda, em "voltas".
    const faltaDepois = frequencia - passagem;
    const unidade = semanal ? ["visita", "visitas"] : ["volta", "voltas"];
    const depois = frequencia > 1 && !fechaCiclo ? ` Depois desta, ${faltaTexto(faltaDepois, ...unidade).toLowerCase()}${semanal ? " nesta semana" : ""}.` : "";
    addHistory(`Chegada registrada em ${client.name} por ${method}${detalhe}.${fechaCiclo ? (semanal ? " Semana em dia: visitas semanais completas." : " Ciclo completo: local encerrado.") : depois}`);
    // O que: mensagem (tela) e fala (voz) mudam quando a passagem fecha o ciclo (ou completa a cota da semana).
    const mensagem = fechaCiclo
      ? semanal
        ? `Visita ${passagem} de ${frequencia} da semana confirmada: ${client.name} encerrado. Semana em dia.`
        : `Passagem ${passagem} de ${frequencia} confirmada: ${client.name} encerrado. Nova contagem de ${frequencia}x.`
      : `Chegada registrada: ${client.name}${detalhe}.${depois}`;
    const fala = fechaCiclo
      ? semanal
        ? `Visita ${passagem} de ${frequencia} da semana confirmada em ${client.name}. Semana em dia.`
        : `Passagem ${passagem} de ${frequencia} confirmada em ${client.name}. Local encerrado. A contagem recomeça.`
      : `Chegada registrada em ${client.name}.${depois}`;
    notify(mensagem, "success", fala);
  };

  // O que: encerra ESTA passagem e, se ainda falta volta NA RONDA, INICIA o cronômetro de 1h30 da próxima. Por quê: o tempo conta a partir do fim do atendimento, não durante ele.
  // Não têm cronômetro: locais de 1 volta, a última passagem de qualquer local e os planos semanais (MASTER, PLUS...), que usam o painel "Visitas da semana".
  // Conceito: a visita já foi contada na chegada, então a conta das voltas que faltam usa o status "done" simulado ({ ...client, status: "done" }).
  // Por quê: ao encerrar a 1ª passagem de um VIP 4, o aviso diz "Faltam 3 voltas: precisa retornar" — antes só dizia "concluído".
  const finishClient = (client) => {
    const { visitas: frequencia } = regraDoCliente(client);
    const visitasNoPeriodo = visitCountFor(client);
    const faltam = voltasQueFaltam({ ...client, status: "done" }, visitasNoPeriodo);
    // O que: plano semanal: avisa quantas visitas ainda deve NESTA SEMANA (sem "precisa retornar": a próxima visita pode ser em outra noite).
    const faltamSemana = visitasDaSemanaQueFaltam(client, visitasNoPeriodo);
    const avisoSemana = faltamSemana > 0 ? ` Visita ${Math.min(visitasNoPeriodo, frequencia)} de ${frequencia} da semana. ${faltaTexto(faltamSemana, "visita")} nesta semana.` : "";
    const avisoRonda = faltam > 0 ? ` Passagem ${passagensNoCiclo(visitasNoPeriodo, frequencia)} de ${frequencia}. ${faltaTexto(faltam, "volta")}: precisa retornar.` : "";
    const aviso = avisoRonda || avisoSemana;
    // O que: ainda falta alguma volta da ronda? Então começa o cronômetro da próxima; senão (inclusive nos planos semanais, onde faltam só visitas da semana), fica sem cronômetro.
    const restam = faltam > 0;
    updateClient(client.id, restam ? { status: "done", timerEnd: Date.now() + TIMER_DURATION_MS, alertSent: false } : { status: "done", ...TIMER_OFF });
    addHistory(`Atendimento concluído em ${client.name}.${aviso}${restam ? " Cronômetro da próxima volta: 1h30." : ""}`, "success");
    notify(
      `Atendimento concluído: ${client.name}.${aviso}${restam ? " Próxima volta em 1h30." : ""}`,
      "success",
      `Atendimento concluído em ${client.name}.${aviso}${restam ? " Cronômetro de uma hora e trinta minutos iniciado para a próxima volta." : ""}`,
    );
  };

  // O que: reabre um cliente concluído, limpando chegada e abatimento. Por quê: prepara a PRÓXIMA passagem ou corrige erro.
  const reopenClient = (client) => {
    // O que: "Próxima passagem" mantém o cronômetro da próxima volta rodando (ele só desliga na chegada). "Nova contagem" e "Reabrir" não têm cronômetro valendo, então zeram.
    const mantemCronometro = cronometroDaVolta(client, Date.now()) !== null;
    updateClient(client.id, { status: "pending", ...(mantemCronometro ? {} : TIMER_OFF), arrival: null, abatidoPor: null });
    addHistory(`Roteiro reaberto para ${client.name}.`);
    notify(`Roteiro reaberto para ${client.name}.`, "info");
  };

  // O que: marca o cliente como atendido por um colega ("abatido").
  const finishByColleague = (client, colleague) => {
    updateClient(client.id, { status: "done", ...TIMER_OFF, abatidoPor: colleague });
    addHistory(`${client.name} foi abatido por ${colleague}.`, "success");
    notify(`${client.name} foi abatido pelo colega ${colleague}.`, "success", `Atenção. O cliente ${client.name} foi abatido pelo colega ${colleague}.`);
  };

  // O que: apaga todo o histórico (só do navegador).
  const clearHistory = () => setHistory([]);

  // O que: conta as visitas do PERÍODO do cliente (ronda atual ou semana atual, conforme o plano). Por quê: VIP zera a cada ronda; MASTER zera a cada semana.
  // O 2º parâmetro (opcional) força o período: visitCountFor(client, "ronda") conta só as visitas desta ronda, mesmo num plano semanal. Por quê: o semanal já visitado HOJE sai da rota de hoje.
  const visitCountFor = (client, periodoForcado) => {
    const periodo = periodoForcado === "ronda" || periodoForcado === "semana" ? periodoForcado : regraDoCliente(client).periodo;
    return visitas.filter((visita) => visita.local_id === client.id && mesmoPeriodo(visita.visitado_em, now, periodo)).length;
  };

  // O que: entrega dados e ações para o App.
  return { clients, history, loading, visitCountFor, addHistory, addClient, addExampleClients, deleteClient, registerArrival, finishClient, reopenClient, finishByColleague, clearHistory };
}