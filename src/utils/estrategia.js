// O que: importa dados fixos e a regra "grupo do cliente". Conceito: módulos ES. Por quê: a estratégia só combina peças que já existem.
import { ESTRATEGIA_OPTIONS, GRUPO_OPTIONS, SEM_GRUPO } from "../constants";
import { grupoDoCliente } from "./clientRules";

// O que: nome amigável do grupo ("N1" → "Grupo N1"; "sem" → "Sem grupo"). Conceito: função pura.
// Por quê: se aparecer um grupo novo no banco (ex.: N5), ele ganha nome sozinho, sem editar a lista fixa.
export const labelDoGrupo = (grupo) => {
  if (grupo === SEM_GRUPO) return "Sem grupo";
  return GRUPO_OPTIONS.find((option) => option.value === grupo)?.label ?? `Grupo ${grupo}`;
};

// O que: lista os grupos que existem nos clientes, com a quantidade de locais de cada um (N1: 14, N2: 6...).
// Conceito: função pura que "deriva" dados (nada é guardado). Por quê: a tela de montar o plantão mostra só grupos que têm cliente e sempre bate com o banco.
export function listarGrupos(clients) {
  const contagem = {};
  clients.forEach((client) => {
    const grupo = grupoDoCliente(client);
    contagem[grupo] = (contagem[grupo] ?? 0) + 1;
  });
  // O que: ordem de exibição: grupos conhecidos (N1..N4), depois os novos em ordem alfabética e "sem grupo" por último.
  const conhecidos = GRUPO_OPTIONS.map((option) => option.value).filter((value) => value !== "all");
  const novos = Object.keys(contagem).filter((grupo) => !conhecidos.includes(grupo) && grupo !== SEM_GRUPO).sort();
  return [...conhecidos, ...novos, SEM_GRUPO]
    .filter((grupo) => contagem[grupo])
    .map((grupo) => ({ value: grupo, label: labelDoGrupo(grupo), total: contagem[grupo] }));
}

// O que: devolve só os clientes dos grupos da estratégia, na ordem do modo escolhido. Sem estratégia, devolve todos.
// Conceito: função pura (filter + sort em uma cópia, sem alterar a lista original). Por quê: lista, estatísticas e rotas leem o MESMO resultado, então nunca se contradizem.
export function aplicarEstrategia(clients, estrategia) {
  if (estrategia.grupos.length === 0) return clients;
  const doPlantao = manterSoEscolhidos(
    clients.filter((client) => estrategia.grupos.includes(grupoDoCliente(client))),
    estrategia
  );
  // O que: "mais perto primeiro" não segue a ordem dos grupos, então mantém a ordem do roteiro.
  if (estrategia.modo !== "grupo") return doPlantao;
  // O que: ordena pela posição do grupo na estratégia (1º, 2º...). O sort do JavaScript é estável: dentro do grupo, a ordem do roteiro é mantida.
  const posicao = (client) => estrategia.grupos.indexOf(grupoDoCliente(client));
  return [...doPlantao].sort((a, b) => posicao(a) - posicao(b));
}

// O que: diz se a estratégia usa só os endereços escolhidos à mão. Conceito: função pura pequena.
// Por quê: aceita também o campo antigo "limitePorGrupo" (de uma versão anterior), para uma estratégia já salva no aparelho não se perder.
export const usaSoEscolhidos = (estrategia) => Boolean(estrategia.soEscolhidos || estrategia.limitePorGrupo);

// O que: quando a estratégia usa só os escolhidos, mantém apenas esses endereços — em qualquer quantidade, de cada grupo.
// Conceito: função pura com filter + includes. Por quê: ids que não existem mais (cliente apagado) são ignorados sozinhos.
// Sem a opção ligada, devolve a lista como veio (todos os locais dos grupos).
export function manterSoEscolhidos(clients, estrategia) {
  if (!usaSoEscolhidos(estrategia)) return clients;
  const escolhidos = estrategia.escolhidos ?? [];
  return clients.filter((client) => escolhidos.includes(client.id));
}

// O que: nome curto da estratégia para títulos ("Grupo N2 → Grupo N1"). Por quê: a seta mostra que a ordem importa; o "+" mostra que é tudo junto.
export function nomeDaEstrategia(estrategia) {
  const separador = estrategia.modo === "grupo" ? " → " : " + ";
  const nome = estrategia.grupos.map(labelDoGrupo).join(separador);
  // O que: avisa no título quando a ronda é só com os endereços escolhidos.
  return usaSoEscolhidos(estrategia) ? `${nome} (só os escolhidos)` : nome;
}

// O que: frase da estratégia para o histórico. Conceito: função pura que só monta texto.
export function resumoDaEstrategia(estrategia) {
  if (estrategia.grupos.length === 0) return "Sem estratégia: todos os locais.";
  const modo = ESTRATEGIA_OPTIONS.find((item) => item.value === estrategia.modo)?.label ?? "";
  return `Estratégia: ${nomeDaEstrategia(estrategia)} • ${modo}.`;
}
