// O que: níveis de urgência de um disparo de alarme, do mais calmo (primeiro) ao mais grave (último).
// Conceito: dados separados da interface (array de objetos).
// Por quê: para criar, renomear ou reordenar um nível basta mexer aqui; nenhum componente precisa mudar.
export const PRIORIDADES = [
  {
    key: "p1", // O que: identificador salvo no disparo e usado nas classes de CSS (disparo--p1).
    label: "Prioridade 1", // O que: nome mostrado na tela e falado pela voz.
    instruction: "Pode continuar a ronda e verificar o disparo depois.", // O que: o que o vigilante deve fazer.
    notifyType: "info", // O que: tipo do aviso. Só "alert" toca o alarme sonoro.
    stopsRonda: false, // O que: true = mostra o alerta de tela cheia mandando parar a ronda.
  },
  {
    key: "p2",
    label: "Prioridade 2",
    instruction: "Verifique assim que terminar o atendimento atual.",
    notifyType: "alert",
    stopsRonda: false,
  },
  {
    key: "gravissima",
    label: "GRAVÍSSIMA",
    instruction: "PARE a ronda e vá agora ao local: possível invasão.",
    notifyType: "alert",
    stopsRonda: true,
  },
];

// O que: encontra o nível pela chave (se a chave não existir, usa o primeiro).
// Conceito: função pura.
// Por quê: o disparo guarda só "p1", "p2" ou "gravissima"; a tela busca o texto e as regras aqui.
export const prioridadeDe = (key) => PRIORIDADES.find((nivel) => nivel.key === key) ?? PRIORIDADES[0];

// O que: de quanto em quanto tempo o alerta de tela cheia repete o som e a voz (15 segundos).
// Conceito: JS puro (constante nomeada). Por quê: quem está em deslocamento pode não estar olhando o celular; o alerta continua chamando até o disparo ser verificado.
export const REPEAT_CRITICAL_ALERT_MS = 15 * 1000;
