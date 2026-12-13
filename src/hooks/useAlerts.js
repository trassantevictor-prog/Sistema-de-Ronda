// O que: importa Hooks e utilitários. Conceito: useCallback mantém uma função "estável" entre renderizações.
import { useCallback, useState } from "react";
import { TOAST_DURATION_MS } from "../constants";
import { createId } from "../utils/createId";
import { playAlarm, speak } from "../utils/feedback";

// O que: Hook que centraliza os avisos do app (aviso na tela, som e voz), respeitando as configurações.
// Conceito: Custom Hook que recebe dados por parâmetro. Por quê: qualquer parte do app dispara um aviso com uma única chamada: notify(...).
export function useAlerts(settings) {
  // O que: lista de avisos visíveis na tela. Conceito: useState com array. Por quê: adicionar/remover da lista faz o aviso aparecer/sumir.
  const [toasts, setToasts] = useState([]);

  // O que: função que dispara um aviso. "spokenMessage" é o texto falado (por padrão, o mesmo da tela). "opcoes.enfileirar" faz a voz esperar a fala atual terminar.
  // Conceito: useCallback. Por quê: a função só muda quando as configurações mudam, então pode ser usada como dependência de useEffect sem rodar à toa.
  const notify = useCallback(
    (message, type = "info", spokenMessage = message, opcoes = {}) => {
      if (settings.screenAlerts) {
        const id = createId();
        // O que: adiciona o aviso à lista usando a versão "atual" do estado. Conceito: atualização funcional do estado. Por quê: nunca perde avisos disparados quase ao mesmo tempo.
        setToasts((current) => [...current, { id, message, type }]);
        // O que: remove o aviso depois de alguns segundos. Por quê: some sozinho.
        setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), TOAST_DURATION_MS);
      }
      // O que: toca o alarme só em avisos do tipo "alert" (tempo esgotado).
      if (settings.sound && type === "alert") playAlarm();
      // O que: fala o aviso se a voz estiver ligada.
      if (settings.voice) speak(spokenMessage, opcoes);
    },
    [settings], // O que: dependências. Por quê: a função é recriada apenas quando as configurações mudam.
  );

  // O que: entrega a lista (para a tela desenhar) e a função (para quem dispara avisos).
  return { toasts, notify };
}
