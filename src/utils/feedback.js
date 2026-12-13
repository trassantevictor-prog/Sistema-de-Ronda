// O que: fala uma mensagem em voz alta usando a voz do navegador.
// Conceito: função fora do React (API do navegador). Por quê: o vigilante ouve os avisos sem precisar olhar a tela.
// Opção { enfileirar: true }: espera a fala atual terminar, em vez de interromper. Por quê: o aviso "clientes perto do disparo" vem logo depois do aviso do disparo e não pode cortá-lo.
export function speak(message, { enfileirar = false } = {}) {
  // O que: sai se o navegador não tiver síntese de voz. Por quê: evita erro em navegadores antigos.
  if (!("speechSynthesis" in window)) return;
  // O que: interrompe qualquer fala em andamento, a menos que seja para enfileirar. Por quê: o aviso mais novo normalmente não espera o anterior terminar.
  if (!enfileirar) window.speechSynthesis.cancel();
  // O que: cria a fala e define o idioma português do Brasil. Por quê: a pronúncia fica correta.
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = "pt-BR";
  // O que: manda o navegador falar.
  window.speechSynthesis.speak(utterance);
}

// O que: toca um "bip" curto de alarme (880 Hz) gerado pelo navegador, sem arquivo de áudio.
// Conceito: função fora do React (Web Audio API). Por quê: o alerta de tempo esgotado chama atenção mesmo com a voz desligada.
export function playAlarm() {
  try {
    // O que: pega o construtor de áudio (com nome alternativo para Safari). Por quê: compatibilidade com mais aparelhos.
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    // O que: cria o contexto de áudio, o oscilador (gera o som) e o ganho (controla o volume).
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    // O que: volume sobe rápido e desce suave. Por quê: evita estalos no começo e no fim do bip.
    gain.gain.setValueAtTime(0.001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.16, context.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.45);
    // O que: liga oscilador → ganho → alto-falante e toca por meio segundo.
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.48);
    // O que: libera o áudio ao terminar. Por quê: o navegador limita quantos contextos podem ficar abertos.
    oscillator.onended = () => context.close();
  } catch (error) {
    console.warn("Áudio indisponível:", error);
  }
}
