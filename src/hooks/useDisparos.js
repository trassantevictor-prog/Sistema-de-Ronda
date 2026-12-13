// O que: importa os níveis de urgência, o gerador de ids e o Hook que salva no navegador.
// Conceito: módulos ES. Por quê: o Hook só junta peças que já existem; não repete código.
import { PRIORIDADES, prioridadeDe } from "../data/prioridades";
import { createId } from "../utils/createId";
import { useLocalStorage } from "./useLocalStorage";

// O que: Hook com TODA a lógica dos disparos de alarme: registrar, ordenar por urgência e dar como verificado.
// Conceito: Custom Hook / separação de responsabilidades. Por quê: os componentes só desenham; as regras ficam num lugar só.
// Recebe "notify" (avisos na tela, som e voz) e "addHistory" (histórico) para não duplicar essas funções.
export function useDisparos(notify, addHistory) {
  // O que: lista de disparos em aberto, salva no navegador. Conceito: useState (via useLocalStorage).
  // Por quê: se a página recarregar no meio de uma ocorrência, o disparo continua na tela.
  const [disparos, setDisparos] = useLocalStorage("ronda_disparos", []);

  // O que: posição do nível na lista PRIORIDADES (0 = mais calmo). Conceito: função pura.
  const posicao = (disparo) => PRIORIDADES.findIndex((nivel) => nivel.key === disparo.priority);

  // O que: disparos em aberto, do mais grave para o mais leve; no mesmo nível, o mais antigo primeiro.
  // Conceito: estado derivado (calculado a cada render, não guardado). Por quê: a ordem nunca fica desatualizada. O [...] copia a lista para não alterar o estado.
  const abertos = [...disparos].sort((a, b) => posicao(b) - posicao(a) || a.createdAt - b.createdAt);

  // O que: o primeiro disparo que exige parar a ronda (ou null). Por quê: é ele que ativa o alerta de tela cheia.
  const disparoGravissimo = abertos.find((disparo) => prioridadeDe(disparo.priority).stopsRonda) ?? null;

  // O que: tira um disparo da lista. Conceito: imutabilidade (.filter cria uma lista nova). Por quê: o React só redesenha quando recebe uma lista nova.
  const removeDisparo = (id) => setDisparos((current) => current.filter((disparo) => disparo.id !== id));

  // O que: registra um disparo novo e avisa conforme o nível (voz, tela e, nos mais graves, o alarme sonoro).
  const addDisparo = ({ priority, local, address, note }) => {
    const nivel = prioridadeDe(priority);
    const disparo = { id: createId(), priority, local, address, note, createdAt: Date.now() };
    setDisparos((current) => [...current, disparo]);
    addHistory(`Disparo de alarme (${nivel.label}) em ${local}.`, "alert");
    notify(
      `Disparo ${nivel.label} em ${local}. ${nivel.instruction}`,
      nivel.notifyType,
      `Disparo de alarme em ${local}. ${nivel.label}. ${nivel.instruction}`,
    );
  };

  // O que: dá o disparo como verificado e tira da lista. Se era o que parava a ronda, avisa que a ronda está liberada.
  const verifyDisparo = (disparo) => {
    removeDisparo(disparo.id);
    addHistory(`Disparo em ${disparo.local} verificado.`, "success");
    const liberada = prioridadeDe(disparo.priority).stopsRonda ? " Ronda liberada." : "";
    notify(`Disparo verificado: ${disparo.local}.${liberada}`, "success");
  };

  // O que: descarta um disparo registrado por engano. Por quê: um toque errado não pode prender o vigilante no alerta.
  const discardDisparo = (disparo) => {
    removeDisparo(disparo.id);
    addHistory(`Disparo em ${disparo.local} descartado (registrado por engano).`);
  };

  // O que: anota no disparo que a voz já falou dos clientes pendentes por perto. Conceito: imutabilidade (.map cria uma lista nova, trocando só o disparo certo).
  // Por quê: o aviso é dado uma única vez por disparo; como a lista fica salva no aparelho, recarregar a página não repete a fala.
  const marcarPertoAvisado = (id) => setDisparos((current) => current.map((disparo) => (disparo.id === id ? { ...disparo, pertoAvisado: true } : disparo)));

  // O que: entrega dados e ações para o App.
  return { abertos, disparoGravissimo, addDisparo, verifyDisparo, discardDisparo, marcarPertoAvisado };
}
