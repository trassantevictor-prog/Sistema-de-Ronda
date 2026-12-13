import { useEffect, useState } from "react";

// O que: Hook que devolve a hora atual (em ms) e se atualiza sozinho a cada segundo.
// Conceito: Custom Hook. Por quê: no HTML original, uma função manipulava o DOM a cada segundo; aqui a hora vira estado e a tela se refaz sozinha.
export function useNow(intervalMs = 1000) {
  // O que: guarda a hora atual no estado. Conceito: useState. Por quê: mudar um estado é o que faz o React redesenhar a tela.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // O que: agenda uma atualização da hora a cada segundo. Conceito: efeito com setInterval.
    const intervalId = setInterval(() => setNow(Date.now()), intervalMs);
    // O que: função de limpeza, executada quando o componente sai da tela. Conceito: cleanup do useEffect.
    // Por quê: sem ela, o relógio continuaria rodando "no escuro" e acumularia vários temporizadores.
    return () => clearInterval(intervalId);
  }, [intervalMs]); // O que: lista de dependências. Por quê: o efeito só é refeito se o intervalo mudar.

  // O que: entrega a hora atual. Por quê: cronômetros e duração do plantão apenas "leem" este valor.
  return now;
}
