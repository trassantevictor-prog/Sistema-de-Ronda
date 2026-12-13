// O que: importa dois Hooks do React. Conceito: Hooks (funções "use..." que dão poderes ao componente).
// Por quê: useState guarda o valor; useEffect reage quando ele muda.
import { useEffect, useState } from "react";

// O que: cria um Hook próprio que funciona como useState, mas guardando o valor no navegador.
// Conceito: Custom Hook (função "use..." que reúne outros Hooks). Por quê: clientes, histórico, configurações e plantão continuam salvos depois de fechar ou recarregar a página.
export function useLocalStorage(key, initialValue) {
  // O que: cria o estado "value". A função passada ao useState roda só na 1ª renderização.
  // Conceito: useState com inicialização preguiçosa (lazy). Por quê: ler o navegador a cada render seria desperdício.
  const [value, setValue] = useState(() => {
    try {
      // O que: tenta ler o que foi salvo antes; se não houver nada, usa o valor inicial.
      const saved = localStorage.getItem(key);
      return saved === null ? initialValue : JSON.parse(saved);
    } catch {
      // O que: se o dado estiver corrompido, volta ao valor inicial. Por quê: o painel nunca quebra por causa de um dado ruim.
      return initialValue;
    }
  });

  // O que: toda vez que "key" ou "value" mudar, salva no navegador.
  // Conceito: useEffect (efeito colateral sincronizado com o estado). Por quê: o salvamento é automático; nenhum botão chama "salvar" na mão.
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      console.warn("Não foi possível salvar: o armazenamento do navegador pode estar cheio.");
    }
  }, [key, value]);

  // O que: devolve o par [valor, função de troca], igual ao useState. Por quê: quem usa não percebe a diferença.
  return [value, setValue];
}
