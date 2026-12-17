import { useEffect } from "react";
import { REPEAT_CRITICAL_ALERT_MS, prioridadeDe } from "../data/prioridades";
import { playAlarm, speak } from "../utils/feedback";
import ClientesPertoDoDisparo from "./ClientesPertoDoDisparo";

// O que: alerta de TELA CHEIA para o disparo que exige parar a ronda (gravíssimo). Fica na frente de tudo até o disparo ser verificado.
// Conceito: componente com efeito (useEffect + limpeza). Por quê: o vigilante pode estar em deslocamento e não olhando o celular; o som e a voz repetem até ele agir.
export default function DisparoAlert({ disparo, clients, coordenadas, settings, onNavigate, onRotaPerto, onVerify, onDiscard }) {
  const nivel = prioridadeDe(disparo.priority);

  // O que: repete o alarme e a fala a cada 15 s, respeitando as preferências de som e voz.
  // Conceito: useEffect com setInterval e função de limpeza (cleanup). Por quê: ao verificar o disparo o componente sai da tela e o cleanup para a repetição; sem ele o alarme continuaria tocando "no escuro".
  useEffect(() => {
    const repeat = () => {
      if (settings.sound) playAlarm();
      if (settings.voice) speak(`Atenção. Disparo ${nivel.label} em ${disparo.local}. ${nivel.instruction}`);
    };
    const intervalId = setInterval(repeat, REPEAT_CRITICAL_ALERT_MS);
    return () => clearInterval(intervalId);
  }, [disparo.id, disparo.local, nivel.label, nivel.instruction, settings.sound, settings.voice]); // O que: dependências. Por quê: o efeito só é refeito se mudar o disparo ou as preferências.

  return (
    // O que: role="alertdialog" avisa leitores de tela que é um alerta que exige atenção. Conceito: acessibilidade.
    <div className="disparo-alert" role="alertdialog" aria-live="assertive" aria-label="Disparo gravíssimo">
      <div className="disparo-alert__box">
        <p className="disparo-alert__tag">🚨 DISPARO {nivel.label}</p>
        <h2>{disparo.local}</h2>
        {disparo.address !== disparo.local && <p>{disparo.address}</p>}
        {disparo.note && <p>“{disparo.note}”</p>}
        <p className="disparo-alert__instruction">{nivel.instruction}</p>

        {/* O que: clientes pendentes perto do disparo, também no alerta de tela cheia. Por quê: é nele que o vigilante decide o caminho. */}
        <ClientesPertoDoDisparo disparo={disparo} clients={clients} coordenadas={coordenadas} onNavigate={onNavigate} onRotaPerto={onRotaPerto} variante="alerta" />

        {/* O que: abre o Google Maps até o local. A função vem do App (que conhece a posição do GPS). */}
        <button type="button" className="btn btn--light btn--big" onClick={() => onNavigate(disparo)}>
          🧭 Ir agora (Google Maps)
        </button>
        {/* O que: só este botão libera a ronda. Por quê: o alerta não pode sumir sem o disparo ser verificado. */}
        <button type="button" className="btn btn--success btn--big" onClick={() => onVerify(disparo)}>
          ✓ Disparo verificado — liberar ronda
        </button>
        <button type="button" className="link-button disparo-alert__discard" onClick={() => onDiscard(disparo)}>
          Registrei por engano
        </button>
      </div>
    </div>
  );
}
