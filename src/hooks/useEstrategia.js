// O que: importa useState e a estratégia vazia. Conceito: Hooks + módulos ES.
import { useState } from "react";
import { ESTRATEGIA_VAZIA } from "../constants";
import { useLocalStorage } from "./useLocalStorage";

// O que: Hook da estratégia do plantão: quais grupos, em que ordem, em qual modo — e se a lista está mostrando todos os locais.
// Conceito: Custom Hook que reaproveita outro Hook (useLocalStorage). Por quê: a estratégia continua salva se a página recarregar no meio da noite, e o próximo plantão já abre com a última estratégia marcada.
export function useEstrategia() {
  // O que: estratégia salva no aparelho. O spread com ESTRATEGIA_VAZIA completa campos que faltarem num dado antigo. Por quê: o app nunca quebra por um dado incompleto.
  const [salva, setSalva] = useLocalStorage("ronda_estrategia", ESTRATEGIA_VAZIA);
  const estrategia = { ...ESTRATEGIA_VAZIA, ...salva };

  // O que: "ver todos os locais" fora da estratégia. Conceito: useState comum (some ao recarregar). Por quê: é só uma espiadinha; o padrão do plantão é mostrar a estratégia.
  const [verTodos, setVerTodos] = useState(false);

  // O que: grava a estratégia nova e volta a mostrar só ela. Por quê: ao montar ou editar, a lista deve refletir a escolha na hora.
  const saveEstrategia = (nova) => {
    setSalva(nova);
    setVerTodos(false);
  };

  return { estrategia, saveEstrategia, verTodos, setVerTodos };
}
