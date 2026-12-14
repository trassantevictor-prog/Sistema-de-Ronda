// O que: importa a regra dos planos e o deslocamento que define o "dia da ronda". Conceito: módulos ES.
import { PLANOS, RONDA_VIRADA_MS, SEM_GRUPO } from "../constants";

// O que: diz se o cronômetro de um cliente já estourou.
// Conceito: função pura que recebe o "agora" como parâmetro. Por quê: o mesmo cálculo serve para estatísticas, filtro, cor do card e aviso.
export function isExpired(client, now) {
  return client.status === "active" && client.timerEnd !== null && client.timerEnd <= now;
}

// O que: diz se o texto buscado aparece no nome, endereço ou observações do cliente.
// Conceito: função pura usada para "estado derivado" (a lista filtrada não é guardada, é calculada). Por quê: a busca nunca fica fora de sincronia com os dados.
export function matchesSearch(client, query) {
  const text = `${client.name} ${client.address} ${client.bairro ?? ""} ${client.notes}`.toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

// O que: diz se o cliente passa pelo filtro escolhido (todos, pendentes, em atendimento, concluídos, faltam voltas, com alerta).
// Conceito: função pura. Por quê: "alert", "done" e "volta" não são só o status guardado — dependem de quantas voltas faltam; os demais comparam direto com o status.
// O 4º parâmetro é a contagem de visitas do período (padrão 0, para quem chama sem ele).
export function matchesFilter(client, filter, now, visitasNoPeriodo = 0) {
  if (filter === "alert") return isExpired(client, now);
  if (filter === "done") return concluidoDeVerdade(client, visitasNoPeriodo);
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
  const { visitas: frequencia } = regraDoCliente(client);
  // O que: local de 1 visita: falta 1 só enquanto estiver pendente.
  if (frequencia <= 1) return client.status === "pending" ? 1 : 0;
  // O que: ciclo fechado = local encerrado ("done") com todas as passagens feitas (há visitas e o resto da divisão é 0).
  if (client.status === "done" && visitasNoPeriodo > 0 && passagensNoCiclo(visitasNoPeriodo, frequencia) === 0) return 0;
  return frequencia - passagensNoCiclo(visitasNoPeriodo, frequencia);
}

// O que: "concluído de verdade" = encerrado E sem nenhuma volta faltando.
// Por quê: antes, encerrar a 1ª passagem de um VIP 4 já aparecia como "Concluído", e o vigilante achava que tinha acabado.
export function concluidoDeVerdade(client, visitasNoPeriodo) {
  return client.status === "done" && voltasQueFaltam(client, visitasNoPeriodo) === 0;
}

// O que: "esperando a próxima volta" = encerrou esta passagem, mas ainda faltam voltas (precisa retornar).
export function esperandoProximaVolta(client, visitasNoPeriodo) {
  return client.status === "done" && voltasQueFaltam(client, visitasNoPeriodo) > 0;
}

// O que: devolve a "lista" se tiver alguém; se estiver vazia, devolve os locais que esperam a próxima volta (o "plano B").
// Conceito: função pura com plano B. Por quê: com todos "concluídos" mas faltando voltas, os botões de rota e de mapa não podem travar — o vigilante precisa abrir o mapa para dar a próxima volta.
// "clients" é a lista inteira onde procurar o plano B; "contarVisitas" é a função que conta as visitas do período de um cliente.
export function listaOuRetornos(lista, clients, contarVisitas) {
  if (lista.length > 0) return lista;
  return clients.filter((client) => esperandoProximaVolta(client, contarVisitas(client)));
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
