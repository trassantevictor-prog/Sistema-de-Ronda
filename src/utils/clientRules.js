// O que: importa a regra dos planos e o deslocamento que define o "dia da ronda". Conceito: módulos ES.
import { PLANOS, RONDA_VIRADA_MS, SEM_GRUPO, TIMER_DURATION_MS } from "../constants";

// O que: devolve o cronômetro da PRÓXIMA volta do cliente, ou null se não há nenhum valendo.
// Conceito: função pura que recebe o "agora" como parâmetro. Por quê: o cronômetro nasce na CHEGADA (o botão Cheguei já encerra a passagem) e só existe enquanto ainda falta volta NA RONDA.
// Planos semanais (MASTER, PLUS, meta semanal) não têm cronômetro: o prazo deles é o painel "Visitas da semana".
// Só vale dentro da mesma ronda: um cronômetro de ontem não acusa "hora da próxima volta" hoje.
export function cronometroDaVolta(client, now) {
  if (client.timerEnd == null) return null;
  if (regraDoCliente(client).periodo === "semana") return null;
  if (!mesmoPeriodo(client.timerEnd - TIMER_DURATION_MS, now, "ronda")) return null;
  return { restante: client.timerEnd - now, vencido: client.timerEnd <= now };
}

// O que: diz se o cronômetro da próxima volta já chegou a zero (está na hora de retornar).
// Conceito: função pura. Por quê: o mesmo cálculo serve para estatísticas, filtro, cor do card e aviso.
export function isExpired(client, now) {
  return cronometroDaVolta(client, now)?.vencido === true;
}

// O que: diz se o texto buscado aparece no nome, endereço ou observações do cliente.
// Conceito: função pura usada para "estado derivado" (a lista filtrada não é guardada, é calculada). Por quê: a busca nunca fica fora de sincronia com os dados.
export function matchesSearch(client, query) {
  const text = `${client.name} ${client.address} ${client.bairro ?? ""} ${client.notes}`.toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

// O que: diz se o cliente passa pelo filtro escolhido (todos, pendentes, em atendimento, concluídos, faltam voltas, com alerta).
// Conceito: função pura. Por quê: "pending", "alert", "done" e "volta" não são só o status guardado — dependem de quantas voltas faltam e das visitas da semana; os demais comparam direto com o status.
// O 4º parâmetro é a contagem de visitas do período e o 5º a das visitas desta RONDA (padrão 0, para quem chama sem eles).
export function matchesFilter(client, filter, now, visitasNoPeriodo = 0, visitasNaRonda = 0) {
  if (filter === "alert") return isExpired(client, now);
  if (filter === "pending") return precisaVisitaHoje(client, visitasNoPeriodo, visitasNaRonda);
  if (filter === "done") return concluidoHoje(client, visitasNoPeriodo, visitasNaRonda);
  if (filter === "volta") return esperandoProximaVolta(client, visitasNoPeriodo);
  return filter === "all" || client.status === filter;
}

// O que: calcula quantas passagens do CICLO ATUAL já foram feitas, a partir do total de visitas do período (ronda ou semana).
// Conceito: função pura que usa o resto da divisão (%). Por quê: num local de 4x, 4 visitas fecham o ciclo (resto 0) e a 5ª já é a 1ª do ciclo seguinte; o contador nunca passa de "4 de 4".
export function passagensNoCiclo(visitasHoje, frequencia) {
  return visitasHoje % frequencia;
}

// O que: diz quantas voltas (passagens) AINDA FALTAM neste local, no período atual. 0 = nada mais a fazer.
// Conceito: função pura — recebe o cliente e a contagem de visitas do período e devolve um número.
// Por quê: o card, os indicadores, a estratégia, os mapas e os avisos usam ESTA conta, então todos mostram o mesmo número.
// Se a passagem está em andamento, ela já foi contada (a visita é gravada na chegada): o número é o que falta DEPOIS dela.
export function voltasQueFaltam(client, visitasNoPeriodo) {
  const { visitas: frequencia, periodo } = regraDoCliente(client);
  // O que: local de 1 visita OU de plano semanal: dentro da ronda vale 1 visita — falta 1 só enquanto estiver pendente.
  // Por quê: a cota da SEMANA (ex.: MASTER = 2x) não é "volta" desta ronda; ela tem o aviso próprio (visitasDaSemanaQueFaltam), porque a 2ª visita pode ser em outra noite.
  if (frequencia <= 1 || periodo === "semana") return client.status === "pending" ? 1 : 0;
  // O que: ciclo fechado = local encerrado ("done") com todas as passagens feitas (há visitas e o resto da divisão é 0).
  if (client.status === "done" && visitasNoPeriodo > 0 && passagensNoCiclo(visitasNoPeriodo, frequencia) === 0) return 0;
  return frequencia - passagensNoCiclo(visitasNoPeriodo, frequencia);
}

// O que: "concluído de verdade" = encerrado E sem nenhuma volta faltando.
// Por quê: antes, encerrar a 1ª passagem de um VIP 4 já aparecia como "Concluído", e o vigilante achava que tinha acabado.
export function concluidoDeVerdade(client, visitasNoPeriodo) {
  return client.status === "done" && voltasQueFaltam(client, visitasNoPeriodo) === 0;
}

// O que: diz se o cliente ainda precisa de visita NESTA RONDA, isto é, se entra na rota de hoje (estratégia, mapas, próxima parada).
// Conceito: função pura. Por quê: plano por ronda = está "pendente". Plano SEMANAL (MASTER, PLUS...) = ainda deve visita na semana E não foi visitado nesta ronda E não está em atendimento.
// Assim a visita feita sai da rota na mesma hora, e o semanal que ficou "Concluído" na semana passada volta a entrar.
// "visitasNoPeriodo" = visitas do período do plano (ronda ou semana); "visitasNaRonda" = visitas só desta ronda.
export function precisaVisitaHoje(client, visitasNoPeriodo, visitasNaRonda = 0) {
  if (!ehSemanal(client)) return client.status === "pending";
  return visitasDaSemanaQueFaltam(client, visitasNoPeriodo) > 0 && visitasNaRonda === 0;
}

// O que: "concluído hoje" = encerrou todas as passagens E não precisa mais de visita nesta ronda.
// Por quê: o semanal "Concluído" da semana passada que ainda deve visita NÃO conta como concluído; já o que acabou de ser visitado hoje conta.
export function concluidoHoje(client, visitasNoPeriodo, visitasNaRonda = 0) {
  return concluidoDeVerdade(client, visitasNoPeriodo) && !precisaVisitaHoje(client, visitasNoPeriodo, visitasNaRonda);
}

// O que: "esperando a próxima volta" = encerrou esta passagem, mas ainda faltam voltas (precisa retornar).
export function esperandoProximaVolta(client, visitasNoPeriodo) {
  return client.status === "done" && voltasQueFaltam(client, visitasNoPeriodo) > 0;
}

// O que: junta, em um só objeto, tudo o que o card e a parada do plantão precisam saber sobre as voltas do cliente.
// Conceito: função pura que reúne as regras acima (uma conta só, sem copiar). Por quê: o card e a parada da Estratégia mostram o MESMO número, porque nascem desta função.
// "visitasHoje" = visitas do período do plano (ronda ou semana), a mesma conta do visitCountFor.
export function situacaoDoCliente(client, visitasHoje) {
  const { visitas: frequencia, periodo } = regraDoCliente(client);
  const faltam = voltasQueFaltam(client, visitasHoje);
  const faltamSemana = visitasDaSemanaQueFaltam(client, visitasHoje);
  return {
    frequencia,
    semanal: periodo === "semana",
    // O que: passagens do CICLO atual já feitas (volta a 0 depois da última).
    noCiclo: passagensNoCiclo(visitasHoje, frequencia),
    faltam,
    faltamSemana,
    feitasSemana: Math.min(visitasHoje, frequencia),
    // O que: ciclo completo = encerrado com TODAS as passagens feitas. Só vale para locais de mais de 1 passagem.
    cicloCompleto: frequencia > 1 && client.status === "done" && faltam === 0 && faltamSemana === 0,
    // O que: "esperando a próxima volta" = já fez esta passagem, mas ainda faltam voltas da ronda (precisa retornar).
    esperandoVolta: frequencia > 1 && client.status === "done" && faltam > 0,
    // O que: "esperando a semana" = já visitou, mas ainda deve visitas nesta semana (plano semanal).
    esperandoSemana: client.status === "done" && faltamSemana > 0,
  };
}

// O que: monta o texto da faixa de voltas do cliente (título grande, detalhe e bolinhas). Devolve null se o local não tem faixa (1 passagem por ronda).
// Conceito: função pura que só devolve dados; quem desenha é o componente FaixaDeVoltas. Por quê: o card e a parada usam a mesma faixa, e as regras ficam num lugar só.
// "prazo" vem de prazoDaSemana(now); ele só importa para os planos semanais (laranja, ou vermelho nas últimas 48 h).
export function faixaDeVoltas(situacao, prazo) {
  const { frequencia, semanal, noCiclo, faltam, faltamSemana, feitasSemana, cicloCompleto, esperandoVolta } = situacao;
  if (frequencia <= 1 && !semanal) return null;
  const rotuloPeriodo = semanal ? "nesta semana" : "nesta ronda";
  let tom = "faltam";
  let titulo = faltaTexto(faltam, "volta");
  let detalhe = `${noCiclo} de ${frequencia} passagens ${rotuloPeriodo}${esperandoVolta ? " • precisa retornar" : ""}`;
  if (semanal && faltamSemana > 0) {
    tom = prazo.urgente ? "urgente" : "faltam";
    titulo = `${faltaTexto(faltamSemana, "visita")} nesta semana`;
    detalhe = prazo.texto;
  } else if (semanal) {
    tom = "completo";
    titulo = "Semana em dia ✓";
    detalhe = `${feitasSemana} de ${frequencia} ${frequencia === 1 ? "visita" : "visitas"} nesta semana`;
  } else if (cicloCompleto) {
    tom = "completo";
    titulo = "Completo ✓";
    detalhe = `${frequencia} de ${frequencia} passagens ${rotuloPeriodo}`;
  }
  // O que: bolinhas do progresso: ● feita, ○ que falta. Só até 8 passagens, para caber na linha.
  const feitas = semanal ? feitasSemana : cicloCompleto ? frequencia : noCiclo;
  const pontos = frequencia <= 8 ? "●".repeat(feitas) + "○".repeat(frequencia - feitas) : "";
  return { tom, titulo, detalhe, pontos };
}

// O que: texto com o verbo concordando com o número: "Falta 1 volta" / "Faltam 3 voltas". Conceito: função pura de texto.
// Por quê: antes aparecia "Faltam 1 volta" (errado). Passe o singular e o plural ("visita", "visitas"); o plural padrão é o singular + "s".
export function faltaTexto(quantidade, singular, plural = `${singular}s`) {
  return `${quantidade === 1 ? "Falta" : "Faltam"} ${quantidade} ${quantidade === 1 ? singular : plural}`;
}

// O que: diz se o cliente tem plano SEMANAL (MASTER, PLUS ou meta semanal própria). Conceito: função pura sobre a regra do plano.
export function ehSemanal(client) {
  return regraDoCliente(client).periodo === "semana";
}

// O que: quantas visitas o cliente SEMANAL ainda deve nesta semana (0 se não for semanal ou se a cota já foi feita).
// Conceito: função pura. Por quê: conta pelas VISITAS gravadas na semana, não pelo status — o status continua "Concluído" de uma semana para a outra e não avisaria a visita nova.
// "visitasNaSemana" é a contagem de visitas do período (para planos semanais, visitCountFor já conta a semana).
export function visitasDaSemanaQueFaltam(client, visitasNaSemana) {
  const { visitas, periodo } = regraDoCliente(client);
  if (periodo !== "semana") return 0;
  return Math.max(0, visitas - visitasNaSemana);
}

// O que: instante em que a semana atual termina = segunda-feira, 12h (a mesma virada do "dia da ronda").
// Conceito: função pura de datas. Por quê: o plantão da noite de domingo passa da meia-noite e ainda pertence à semana que termina na segunda ao meio-dia.
export function fimDaSemana(agora) {
  const d = new Date(inicioDoPeriodo(agora, "semana"));
  d.setDate(d.getDate() + 7);
  return d.getTime() + RONDA_VIRADA_MS;
}

// O que: texto do prazo da semana e se já é "urgente" (faltam 48 horas ou menos). "restante" vem sem o "termina" para a fala usar.
// Conceito: função pura. Por quê: o vigilante vê (e ouve) até quando precisa cumprir as visitas semanais.
export function prazoDaSemana(agora) {
  const horas = (fimDaSemana(agora) - agora) / 3600000;
  // O que: o espaço entre o número e a unidade é um espaço "sem quebra" (\u00a0). Por quê: no celular o "h" não pode ficar sozinho na linha de baixo ("14 / h").
  let restante;
  if (horas < 1) restante = "em menos de 1 hora";
  else if (horas < 24) restante = `em ${Math.floor(horas)}\u00a0h`;
  else restante = `em ${Math.floor(horas / 24)}\u00a0${Math.floor(horas / 24) === 1 ? "dia" : "dias"}`;
  return { restante, texto: `Até segunda-feira, 12h • termina ${restante}`, urgente: horas <= 48 };
}

// O que: resumo das visitas semanais da lista: quem deve visita, quanto falta no total e o prazo.
// Conceito: função pura que junta as anteriores. Por quê: o painel, o aviso falado e o "Ouvir status" leem o MESMO resultado.
// "contarVisitas" é a função que conta as visitas do período de um cliente (a mesma dos cards).
export function resumoSemanal(clients, contarVisitas, agora) {
  const semanais = clients.filter(ehSemanal);
  const devendo = semanais
    .map((client) => {
      const exigidas = regraDoCliente(client).visitas;
      const feitas = Math.min(contarVisitas(client), exigidas);
      return { client, exigidas, feitas, faltam: exigidas - feitas };
    })
    .filter((item) => item.faltam > 0);
  const total = devendo.reduce((soma, item) => soma + item.faltam, 0);
  return { semanais, devendo, total, prazo: prazoDaSemana(agora) };
}

// O que: devolve o grupo do cliente (N1, N2...) ou "sem" quando ele não tem grupo.
// Conceito: função pura. Por quê: a estratégia do plantão e o filtro tratam "sem grupo" como um grupo comum, sem if espalhado.
export function grupoDoCliente(client) {
  return client.grupo || SEM_GRUPO;
}

// O que: tipos de logradouro que podem abrir um endereço (Rua, Avenida...), sem acento e em maiúsculas. Conceito: texto usado dentro de uma expressão regular.
// Por quê: para ordenar pelo NOME da rua ("Santos Dumont"), e não pela palavra "Rua"/"Avenida" que vem antes.
const TIPOS_DE_VIA = "RUA|R|AVENIDA|AV|AVE|ALAMEDA|AL|TRAVESSA|TV|TRAV|ESTRADA|EST|PRACA|PCA|LARGO|BECO|VIA|RODOVIA|ROD|CAMINHO|PARQUE|VIADUTO";

// O que: separa um endereço em { tipo, rua, numero }. Ex.: "AVENIDA FARRAPOS, 2100" → { tipo: "AVENIDA", rua: "FARRAPOS", numero: 2100 }.
// Conceito: normalização (NFD tira acentos) + expressões regulares. Por quê: o texto digitado varia ("Rua X, 10", "R X 10", "Av. X,10"); aqui tudo vira uma forma comparável.
// O número é o que vem depois da última vírgula ou no fim do texto; "Rua 7 de Setembro" (sem número) não confunde o 7 com o número da casa.
// Sem número no endereço → numero = null. Sem tipo (ex.: só o nome do local) → tipo = "".
export function partesDoEndereco(address = "") {
  const texto = String(address).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
  const comVirgula = texto.match(/^(.*),\s*(\d+)\b/);
  const noFim = texto.match(/^(.*\D)\s+(\d+)\s*$/);
  const achado = comVirgula ?? noFim;
  const via = (achado ? achado[1] : texto).trim();
  const numero = achado ? Number(achado[2]) : null;
  const tipo = via.match(new RegExp(`^(${TIPOS_DE_VIA})\\.?\\s+(.*)$`));
  return { tipo: tipo ? tipo[1] : "", rua: tipo ? tipo[2] : via, numero };
}

// O que: devolve uma CÓPIA da lista de clientes ordenada pelo endereço: nome da rua (A–Z), depois o número (do menor para o maior).
// Conceito: sort com várias chaves (a seguinte só vale se a anterior empatar) + localeCompare "pt-BR" (ignora acento/maiúscula; "Rua 2" antes de "Rua 10").
// Empates: mesmo nome de rua com tipos diferentes (Avenida × Rua) → Avenida primeiro; sem número vai depois dos que têm; por fim, o nome do cliente.
// Por quê: [...clients] copia antes de ordenar, porque .sort muda a lista original, e a lista da tela não pode ser reordenada por engano.
export function ordenarPorEndereco(clients) {
  const comparar = (a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true });
  const numeroOuFim = (numero) => numero ?? Number.MAX_SAFE_INTEGER;
  const itens = clients.map((client) => ({ client, ...partesDoEndereco(client.address || client.name) }));
  itens.sort(
    (a, b) =>
      comparar(a.rua, b.rua) ||
      comparar(a.tipo, b.tipo) ||
      numeroOuFim(a.numero) - numeroOuFim(b.numero) ||
      comparar(a.client.name, b.client.name)
  );
  return itens.map((item) => item.client);
}

// O que: diz se o cliente pertence ao grupo escolhido (Todos, N1, N2, N3, N4).
// Conceito: função pura, igual à matchesFilter. Por quê: busca, situação e grupo se combinam sem se atrapalhar.
export function matchesGrupo(client, grupo) {
  return grupo === "all" || grupoDoCliente(client) === grupo;
}

// O que: regra de visitas do cliente. Ordem de prioridade: meta semanal do cliente → regra do plano → frequência gravada (clientes avulsos).
// Conceito: função pura. Por quê: PLANOS é a fonte da regra, então mudar um plano vale para todos os clientes dele de uma vez.
export function regraDoCliente(client) {
  if (client.metaSemanal) return { visitas: client.metaSemanal, periodo: "semana" };
  const plano = PLANOS[client.plano];
  if (plano) return plano;
  return { visitas: client.frequencia ?? 1, periodo: "ronda" };
}

// O que: texto curto da regra (ex.: "3 visitas por ronda", "2 visitas por semana"). Por quê: o vigilante vê o que precisa cumprir no próprio card.
export function descricaoDaRegra(client) {
  const { visitas, periodo } = regraDoCliente(client);
  return `${visitas} ${visitas > 1 ? "visitas" : "visita"} por ${periodo === "semana" ? "semana" : "ronda"}`;
}

// O que: início do período em que "data" cai: o "dia da ronda" (12h às 12h) ou a semana (começa na segunda, também às 12h).
// Conceito: função pura de datas. Por quê: duas visitas contam juntas se tiverem o mesmo início de período.
export function inicioDoPeriodo(data, periodo) {
  const d = new Date(new Date(data).getTime() - RONDA_VIRADA_MS);
  d.setHours(0, 0, 0, 0);
  if (periodo === "semana") d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // volta até a segunda-feira
  return d.getTime();
}

// O que: compara se duas datas estão no mesmo período (ronda ou semana). Por quê: é a base do contador de visitas.
export const mesmoPeriodo = (dataA, dataB, periodo) => inicioDoPeriodo(dataA, periodo) === inicioDoPeriodo(dataB, periodo);
