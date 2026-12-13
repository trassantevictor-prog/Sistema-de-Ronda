// O que: importa dados fixos e funções que já existem (distância, chave do cache, endereço completo). Conceito: módulos ES.
// Por quê: este arquivo só COMBINA peças prontas; não repete nenhuma conta.
import { DISPARO_MAX_PERTO, DISPARO_RAIO_METROS, SEM_BAIRRO } from "../constants";
import { sortByDistance } from "./geo";
import { chaveDoEndereco } from "./geocode";
import { toFullAddress } from "./maps";

// O que: acha no mapa de coordenadas o ponto {lat, lon} de um endereço do roteiro (ou null se ainda não se sabe).
// Conceito: função pura. Por quê: o cache guarda o endereço COM a cidade; aqui a conversão fica num lugar só.
export const pontoDoEndereco = (pontos, address) => pontos[chaveDoEndereco(toFullAddress(address))] ?? null;

// O que: bairro do cliente em MAIÚSCULAS, ou "SEM BAIRRO" quando o cadastro não tem. Conceito: função pura.
// Por quê: "Navegantes" digitado à mão e "NAVEGANTES" dos dados fixos viram o mesmo bairro, e nunca sobra um grupo com nome vazio.
export const bairroDoCliente = (client) => (client.bairro ?? "").trim().toUpperCase() || SEM_BAIRRO;

// O que: monta o roteiro "mais perto primeiro POR BAIRRO". Faz todos os pendentes do bairro onde você está, do mais perto ao mais longe,
// e só então passa para o bairro do local pendente mais próximo — e assim por diante.
// Conceito: função pura com algoritmo "vizinho mais próximo" que prefere ficar no mesmo bairro. Por quê: é o que o vigilante faz na rua — esvazia um bairro antes de cruzar a cidade.
// Parâmetros: origem {lat, lon} = onde você está; pendentes = clientes que faltam; pontos = coordenadas já descobertas; bairroInicial = bairro escolhido à mão (ou null para usar o GPS).
// Devolve: { blocos: [{ bairro, itens: [{ client, distance }] }], semLocalizacao: [clientes] }. "distance" = metros desde a parada anterior (na 1ª, desde você).
export function ordenarPorBairro(origem, pendentes, pontos, bairroInicial = null) {
  // O que: separa quem tem coordenada de quem o mapa ainda não achou. Por quê: sem ponto não dá para medir distância; esses vão para o fim da tela, na ordem do roteiro.
  const localizados = [];
  const semLocalizacao = [];
  pendentes.forEach((client) => {
    const point = pontoDoEndereco(pontos, client.address);
    if (point) localizados.push({ client, point, bairro: bairroDoCliente(client) });
    else semLocalizacao.push(client);
  });

  const blocos = [];
  let restantes = localizados;
  let atual = origem;
  // O que: bairro em que o vigilante "está". Começa no escolhido à mão (ou null = deixa o GPS decidir pelo local mais perto).
  let bairroAtual = bairroInicial;

  while (restantes.length > 0) {
    // O que: ainda tem pendente no bairro atual? Então só esses concorrem; se não, concorrem todos (e o bairro muda).
    const doBairro = restantes.filter((item) => item.bairro === bairroAtual);
    const candidatos = doBairro.length > 0 ? doBairro : restantes;
    // O que: o mais perto do ponto atual entre os candidatos. Conceito: sortByDistance já existe e devolve cópias com "distance".
    const [proximo] = sortByDistance(atual, candidatos);

    // O que: abre um bloco novo quando o bairro muda; senão acrescenta no último bloco.
    const ultimo = blocos[blocos.length - 1];
    if (!ultimo || ultimo.bairro !== proximo.bairro) blocos.push({ bairro: proximo.bairro, itens: [] });
    blocos[blocos.length - 1].itens.push({ client: proximo.client, distance: proximo.distance });

    // O que: tira o escolhido dos que faltam e passa a medir a partir dele. Por quê: o próximo "mais perto" é contado daqui.
    restantes = restantes.filter((item) => item.client.id !== proximo.client.id);
    atual = proximo.point;
    bairroAtual = proximo.bairro;
  }

  return { blocos, semLocalizacao };
}

// O que: lista os clientes que ainda precisam de ronda e estão PERTO de um local (o disparo), do mais perto ao mais longe.
// Conceito: função pura com filter + sort + slice. Por quê: com um disparo no Centro e você em Navegantes, você vê na hora se há cliente pendente no caminho do disparo.
// Só entram os que estão dentro do raio (DISPARO_RAIO_METROS) e no máximo DISPARO_MAX_PERTO nomes, para a lista caber na tela do celular.
// Devolve: [{ client, distance }] com "distance" em metros em linha reta, a partir do disparo.
export function clientesPerto(local, pendentes, pontos, { raio = DISPARO_RAIO_METROS, max = DISPARO_MAX_PERTO } = {}) {
  const comPonto = pendentes
    .map((client) => ({ client, point: pontoDoEndereco(pontos, client.address) }))
    .filter((item) => item.point);
  return sortByDistance(local, comPonto)
    .filter((item) => item.distance <= raio)
    .slice(0, max)
    .map(({ client, distance }) => ({ client, distance }));
}

// O que: monta a frase falada com os clientes pendentes perto do disparo (a lista que vem de clientesPerto).
// Conceito: função pura que só monta texto. Por quê: o vigilante ouve sem olhar o celular — diz quantos são e os 3 mais perto, sem ler a lista inteira.
// Se a lista bateu no máximo mostrado, pode haver mais dentro do raio; por isso a frase diz "ou mais" em vez de afirmar o número exato.
export function frasePerto(perto) {
  const total = perto.length;
  if (total === 0) return "Nenhum cliente pendente perto do disparo.";
  const nomes = perto.slice(0, 3).map(({ client }) => client.name);
  // O que: até 3 nomes: "A", "A e B", "A, B e C"; com mais de 3: "A, B, C e mais N".
  let lista = nomes[0];
  if (total > 3) lista = `${nomes.join(", ")} e mais ${total - 3}`;
  else if (total > 1) lista = `${nomes.slice(0, -1).join(", ")} e ${nomes[total - 1]}`;
  const quantidade = total === DISPARO_MAX_PERTO ? `${total} ou mais` : `${total}`;
  return `${quantidade} ${total === 1 ? "cliente pendente" : "clientes pendentes"} perto do disparo: ${lista}.`;
}
