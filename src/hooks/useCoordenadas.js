// O que: importa Hooks do React e as funções de consulta de endereço. Conceito: módulos ES + Hooks.
import { useEffect, useState } from "react";
import { chaveDoEndereco, geocodeEndereco, readCache } from "../utils/geocode";

// O que: Hook que descobre, EM SEGUNDO PLANO, as coordenadas de uma lista de endereços e as entrega num mapa { chave: {lat, lon} }.
// Conceito: Custom Hook com useEffect assíncrono e função de limpeza. Por quê: a consulta ao mapa demora ~1 s por endereço na primeira vez (depois fica no cache do aparelho);
// feita antes, "mais perto por bairro" e "clientes perto do disparo" aparecem na hora, sem o vigilante esperar no meio de uma ocorrência.
// A ordem da lista é a ordem das consultas: coloque o que é urgente (o disparo) no começo.
// No mapa devolvido, cada endereço tem 3 situações: {lat, lon} = achado; null = o mapa não achou; sem a chave = ainda não consultado.
export function useCoordenadas(enderecos) {
  // O que: coordenadas já conhecidas. Começa com o que o cache do navegador tem. Conceito: useState com função inicial (roda uma vez). Por quê: depois de recarregar a página, tudo que já foi descoberto aparece de imediato.
  const [pontos, setPontos] = useState(() => readCache());
  // O que: houve falha de conexão com o serviço de mapa? Conceito: useState booleano.
  const [erro, setErro] = useState(false);

  // O que: a lista vira um texto único e estável (sem repetidos). Por quê: o efeito só deve rodar quando os ENDEREÇOS mudarem, não a cada renderização (a lista nova de cada render é um objeto diferente).
  const chaveDaLista = [...new Set(enderecos)].join("\n");

  useEffect(() => {
    // O que: só consulta o que ainda não se sabe (nem achado, nem "não achado"). Conceito: "in" testa se a chave existe, mesmo com valor null.
    const conhecidos = readCache();
    const faltam = chaveDaLista.split("\n").filter((endereco) => endereco && !(chaveDoEndereco(endereco) in conhecidos));
    if (faltam.length === 0) return undefined;

    // O que: sinaliza que esta rodada foi substituída (a lista mudou ou a tela saiu). Conceito: função de limpeza do useEffect + variável "cancelado".
    let cancelado = false;
    setErro(false);

    (async () => {
      try {
        // O que: um endereço por vez (o serviço gratuito não aceita consultas em paralelo). A cada resposta, a tela já pode usar o ponto novo.
        for (const endereco of faltam) {
          // O que: se a lista mudou (ex.: chegou um disparo), para esta rodada; a rodada nova recomeça pelo que é mais urgente.
          if (cancelado) return;
          const ponto = await geocodeEndereco(endereco);
          // O que: atualização funcional + cópia (imutabilidade). Por quê: o React só redesenha quando recebe um objeto novo. "ponto" pode ser null (não achado) e também é guardado.
          setPontos((atual) => ({ ...atual, [chaveDoEndereco(endereco)]: ponto }));
        }
      } catch {
        // O que: sem internet ou serviço fora do ar. Por quê: avisa na tela; a próxima mudança de lista tenta de novo.
        if (!cancelado) setErro(true);
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [chaveDaLista]);

  // O que: "ainda procurando" = existe endereço da lista que ainda não foi consultado, e não houve falha. Conceito: estado DERIVADO (calculado, não guardado).
  // Por quê: fica certo já na primeira renderização depois de a lista mudar, sem piscar "não achei" por um instante.
  const buscando = !erro && chaveDaLista.split("\n").some((endereco) => endereco && !(chaveDoEndereco(endereco) in pontos));

  return { pontos, buscando, erro };
}
