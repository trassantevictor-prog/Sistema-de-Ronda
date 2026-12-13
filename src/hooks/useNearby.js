import { useState } from "react";
import { geocodePlaces } from "../utils/geocode";
import { orderBySequence, sortByDistance } from "../utils/geo";

// O que: Hook que descobre quem está mais perto (cliente ou base) e sugere a sequência de visitas, a partir do GPS.
// Conceito: Custom Hook com estado e função assíncrona. Por quê: isola a parte lenta (consulta de endereços na internet) do componente de rotas.
export function useNearby(position) {
  // O que: mensagem de andamento ou erro ("Localizando…", "Inicie o plantão…"). Conceito: useState.
  const [message, setMessage] = useState("");
  // O que: resultado da última busca {type, items}. Conceito: useState. Por quê: o componente desenha conforme o tipo.
  const [result, setResult] = useState(null);

  // O que: executa uma busca. "type" é "client", "base" ou "sequence"; "places" são os locais {label, address} a comparar.
  // Conceito: função assíncrona que atualiza estado. Por quê: um único fluxo atende os três botões (sem repetir código).
  const search = async (type, places, loadingText) => {
    setResult(null);
    // O que: sem GPS não há de onde medir. Por quê: orienta o vigilante em vez de falhar em silêncio.
    if (!position) {
      setMessage("Primeiro inicie o plantão e permita o acesso à localização do aparelho.");
      return;
    }
    if (places.length === 0) {
      setMessage("Não há locais para comparar.");
      return;
    }
    setMessage(loadingText);
    try {
      // O que: descobre as coordenadas de cada endereço (demora na primeira vez; depois vem do cache).
      const located = await geocodePlaces(places);
      if (located.length === 0) {
        setMessage("Não foi possível localizar os endereços no mapa.");
        return;
      }
      // O que: para "sequence" ordena do mais perto ao mais longe encadeando as paradas; nos demais, só ordena pela distância atual.
      const items = type === "sequence" ? orderBySequence(position, located) : sortByDistance(position, located);
      setResult({ type, items });
      setMessage("");
    } catch {
      setMessage("Não consegui consultar o mapa agora. Tente de novo ou use os atalhos do Google Maps.");
    }
  };

  return { message, result, search };
}
