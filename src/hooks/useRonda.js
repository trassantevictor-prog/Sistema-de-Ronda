import { useCallback, useEffect, useRef, useState } from "react";
import { GRUPOS, HISTORY_LIMIT, TIMER_DURATION_MS } from "../constants";
import { CLIENTES_EXEMPLO } from "../data/clientesExemplo";
import { createClient } from "../utils/clientFactory";
import { faltaTexto, isExpired, mesmoPeriodo, passagensNoCiclo, regraDoCliente, voltasQueFaltam } from "../utils/clientRules";
import { createId } from "../utils/createId";
import { supabase } from "../utils/supabaseClient";
import { useLocalStorage } from "./useLocalStorage";

// O que: lista das colunas que o app realmente usa da tabela "locais". Conceito: constante nomeada.
// Por quê: antes a consulta usava select("*") e trazia colunas a mais (como o dono, user_id). Pedir só o necessário expõe menos dado no navegador e na rede.
const COLUNAS_LOCAIS = "id, nome, endereco, dados";

// O que: campos que "param" o cronômetro de um cliente. Conceito: objeto reaproveitado. Por quê: chegar sem voltas faltando, reabrir e abater usam o mesmo reset.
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

// O que: troca o status antigo "active" (em atendimento) por "done". Conceito: migração feita na leitura do banco.
// Por quê: o Cheguei agora encerra a passagem sozinho; quem ficou "em atendimento" antes da atualização já tinha a visita gravada, então só falta o que ainda é devido.
const statusAtual = (status) => (status === "active" ? "done" : (status ?? "pending"));

// O que: converte uma linha da tabela "locais" no objeto de cliente que a tela espera.
// Conceito: ordem do spread (...) — o que vem DEPOIS vence o que vem antes. Por quê: "dados" é um campo livre do banco; se alguém gravasse lá dentro
// um "id" ou "name" falsos, eles não podem trocar o id/nome/endereço reais da linha. Por isso id, name e address ficam por último (e o status passa pela migração acima).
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
  timerEnd: null,
  alertSent: false,
  arrival: null,
  abatidoPor: null,
  ...(row.dados ?? {}),
  status: statusAtual(row.dados?.status),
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
  // O que: a última chegada registrada (null = nenhuma). Conceito: estado que guarda o "antes" para o Desfazer. Por quê: só a última chegada pode ser desfeita.
  const [ultimaChegada, setUltimaChegada] = useState(null);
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

  // O que: edita o CADASTRO de um cliente (nome, endereço, grupo, plano, observações) na tela e no banco.
  // Conceito: imutabilidade (spread) + "otimismo": mostra a mudança na hora e DESFAZ se o banco não confirmar. Por quê: o resto do cliente (status, cronômetro, frequência, meta semanal...) é preservado.
  // Atenção: nome e endereço são COLUNAS da tabela; o resto vai junto na coluna "dados". Por isso o update grava os três.
  const editClient = async (id, campos) => {
    const anterior = clientsRef.current.find((client) => client.id === id);
    if (!anterior) return;
    const novo = { ...anterior, name: campos.name, address: campos.address || campos.name, notes: campos.notes, grupo: campos.grupo || null, plano: campos.plano || null };
    // O que: coloca um cliente no lugar do outro e reordena por grupo (se o grupo mudou, o card muda de lugar). Por quê: a lista sempre segue N1, N2, N3...
    const colocar = (cliente) =>
      setClients((current) => current.map((item) => (item.id === id ? cliente : item)).sort((a, b) => posicaoDoGrupo(a) - posicaoDoGrupo(b)));
    colocar(novo);
    // O que: .select("id") devolve as linhas alteradas; lista vazia = o banco não alterou nada. Por quê: assim a tela nunca mostra uma edição que não foi gravada.
    const { data, error } = await supabase.from("locais").update({ nome: novo.name, endereco: novo.address, dados: toDados(novo) }).eq("id", id).select("id");
    if (error || !data?.length) {
      colocar(anterior);
      notify("Cliente não salvo no banco. Tente novamente.", "alert");
      return;
    }
    addHistory(`Cliente ${novo.name} editado.`);
    notify(`Cliente ${novo.name} atualizado.`, "success", `Cliente ${novo.name} atualizado.`);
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

  // O que: registra a chegada, ENCERRA a passagem e grava a visita na tabela "visitas" — tudo num toque só (o botão Cheguei).
  // Se ainda falta volta NA RONDA, liga na hora o cronômetro de 1h30 da próxima; não existe mais "Encerrar esta passagem" nem "Próxima passagem".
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
    const fechaCiclo = frequencia > 1 && passagem === frequencia;
    // O que: voltas da ronda que faltam DEPOIS desta chegada (conta a visita nova: +1). Conceito: o status "done" é simulado, porque é nele que o cliente vai ficar.
    // Por quê: é o mesmo cálculo do painel, então o cronômetro só liga quando o painel também mostra "Faltam N voltas".
    const faltam = voltasQueFaltam({ ...client, status: "done" }, visitasNoPeriodo + 1);
    const restam = faltam > 0;
    // O que: guarda como o cliente estava, para o botão "Desfazer" poder devolver tudo ao que era. Conceito: cópia dos campos que a chegada altera.
    const anterior = { status: client.status, timerEnd: client.timerEnd, alertSent: client.alertSent, arrival: client.arrival, abatidoPor: client.abatidoPor };
    updateClient(client.id, {
      // O que: a chegada sempre deixa o cliente "done"; com volta faltando, o cronômetro de 1h30 já começa. A chegada limpa o "abatido por" (o vigilante foi de fato).
      status: "done",
      ...(restam ? { timerEnd: at + TIMER_DURATION_MS, alertSent: false } : TIMER_OFF),
      arrival: { method, at, fileName: fileName || null, videos },
      abatidoPor: null,
    });
    const visitadoEm = new Date(at).toISOString();
    // O que: soma a visita na tela ANTES de o banco responder. Por quê: o contador e o card ficam certos na hora, sem piscar "3 de 4".
    setVisitas((current) => [...current, { local_id: client.id, visitado_em: visitadoEm }]);
    // O que: guarda a gravação (uma Promise) para o "Desfazer" esperar ela terminar antes de apagar a visita. Por quê: um toque rápido demais apagaria antes de gravar e deixaria a visita no banco.
    const gravacao = supabase
      .from("visitas")
      .insert({ local_id: client.id, visitado_em: visitadoEm, observacao: method })
      .then(({ error }) => {
        if (error) notify("Visita registrada só neste aparelho (falha no banco).", "alert");
      });
    setUltimaChegada({ clientId: client.id, nome: client.name, at, visitadoEm, anterior, gravacao });
    const detalhe = frequencia > 1 ? ` (passagem ${passagem} de ${frequencia})` : "";
    // O que: aviso das voltas que faltam DEPOIS desta passagem (só nas passagens que não fecham o ciclo). Por quê: o vigilante fica sabendo, na tela e por voz, que precisa retornar.
    // Nos planos semanais o aviso fala em "visitas nesta semana" (não precisa voltar na mesma noite); nos de ronda, em "voltas".
    const faltaDepois = frequencia - passagem;
    const unidade = semanal ? ["visita", "visitas"] : ["volta", "voltas"];
    const depois = frequencia > 1 && !fechaCiclo ? ` Depois desta, ${faltaTexto(faltaDepois, ...unidade).toLowerCase()}${semanal ? " nesta semana" : ""}.` : "";
    // O que: frase do cronômetro, só quando ele realmente foi ligado.
    const cronometro = restam ? " Próxima volta em 1h30." : "";
    addHistory(`Chegada registrada em ${client.name} por ${method}${detalhe}.${fechaCiclo ? (semanal ? " Semana em dia: visitas semanais completas." : " Ciclo completo: local encerrado.") : depois}${cronometro}`);
    // O que: mensagem (tela) e fala (voz) mudam quando a passagem fecha o ciclo (ou completa a cota da semana).
    const mensagem = fechaCiclo
      ? semanal
        ? `Visita ${passagem} de ${frequencia} da semana confirmada: ${client.name} encerrado. Semana em dia.`
        : `Passagem ${passagem} de ${frequencia} confirmada: ${client.name} encerrado. Nova contagem de ${frequencia}x.`
      : `Chegada registrada: ${client.name}${detalhe}.${depois}${cronometro}`;
    const fala = fechaCiclo
      ? semanal
        ? `Visita ${passagem} de ${frequencia} da semana confirmada em ${client.name}. Semana em dia.`
        : `Passagem ${passagem} de ${frequencia} confirmada em ${client.name}. Local encerrado. A contagem recomeça.`
      : `Chegada registrada em ${client.name}.${depois}${restam ? " Cronômetro de uma hora e trinta minutos iniciado para a próxima volta." : ""}`;
    notify(mensagem, "success", fala);
  };

  // O que: desfaz a ÚLTIMA chegada: apaga a visita (na tela e no banco) e devolve o cliente ao estado de antes.
  // Conceito: desfazer = guardar o "antes" e restaurar. Por quê: um Cheguei por engano não tinha como ser corrigido, e a visita errada contava como volta feita.
  const desfazerChegada = () => {
    if (!ultimaChegada) return;
    const { clientId, nome, visitadoEm, anterior, gravacao } = ultimaChegada;
    updateClient(clientId, anterior);
    // O que: tira da lista da tela UMA visita (a primeira que combina). Por quê: se houver duas no mesmo instante, só a última some.
    setVisitas((current) => {
      const posicao = current.findIndex((visita) => visita.local_id === clientId && visita.visitado_em === visitadoEm);
      return posicao === -1 ? current : current.filter((_, indice) => indice !== posicao);
    });
    // O que: espera a gravação terminar e só então apaga no banco. Por quê: evita apagar antes de a visita existir.
    gravacao.then(() =>
      supabase
        .from("visitas")
        .delete()
        .eq("local_id", clientId)
        .eq("visitado_em", visitadoEm)
        .then(({ error }) => {
          if (error) notify("Não consegui apagar a visita no banco. Confira o histórico do cliente.", "alert");
        }),
    );
    setUltimaChegada(null);
    addHistory(`Chegada em ${nome} desfeita.`);
    notify(`Chegada em ${nome} desfeita.`, "info");
  };

  // O que: reabre um cliente concluído, limpando chegada e abatimento. Por quê: começa uma NOVA contagem (próxima noite) ou corrige um erro.
  // Não existe mais "Próxima passagem": quem ainda deve volta chega direto pelo Cheguei.
  const reopenClient = (client) => {
    updateClient(client.id, { status: "pending", ...TIMER_OFF, arrival: null, abatidoPor: null });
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
  return { clients, history, loading, ultimaChegada, visitCountFor, addHistory, addClient, addExampleClients, editClient, deleteClient, registerArrival, desfazerChegada, reopenClient, finishByColleague, clearHistory };
}