// O que: importa o Hook de efeitos e as funções puras de proximidade. Conceito: módulos ES + Hooks.
import { useEffect, useRef } from "react";
import { clientesPerto, frasePerto, pontoDoEndereco } from "../utils/proximidade";

// O que: Hook que FALA (e mostra um aviso) quantos clientes pendentes estão perto de cada disparo novo, uma única vez por disparo.
// Conceito: Custom Hook com useEffect que reage a dados que chegam depois (as coordenadas). Por quê: ao registrar um disparo, o endereço pode levar alguns segundos para ser localizado
// no mapa; o efeito espera ficar pronto e então avisa — o vigilante ouve sem olhar o celular, mesmo dirigindo.
// Parâmetros: disparos = abertos; clients = locais do plantão; coordenadas = { pontos, buscando, erro }; notify = avisos do app; marcarAvisado = grava no disparo que já falou.
export function useAvisoDisparoPerto({ disparos, clients, coordenadas, notify, marcarAvisado }) {
  // O que: ids que já foram falados nesta sessão. Conceito: useRef (não redesenha a tela). Por quê: impede falar duas vezes se o efeito rodar de novo antes de a marca "pertoAvisado" chegar ao estado.
  const jaFalados = useRef(new Set());

  useEffect(() => {
    // O que: só avisa com o mapa em dia: sem endereço ainda sendo localizado e sem falha de conexão. Por quê: falar "nenhum cliente perto" com metade dos clientes ainda sem coordenada seria informação errada.
    if (coordenadas.buscando || coordenadas.erro) return;
    const pendentes = clients.filter((client) => client.status === "pending");

    disparos.forEach((disparo) => {
      if (disparo.pertoAvisado || jaFalados.current.has(disparo.id)) return;
      const local = pontoDoEndereco(coordenadas.pontos, disparo.address);
      // O que: endereço que o mapa não achou: não fala nada (a tela do disparo explica o motivo). Por quê: em ocorrência, voz só com informação confiável.
      if (!local) return;
      jaFalados.current.add(disparo.id);
      const frase = frasePerto(clientesPerto(local, pendentes, coordenadas.pontos));
      // O que: enfileirar = espera terminar a fala do próprio disparo, em vez de cortá-la.
      notify(frase, "info", frase, { enfileirar: true });
      marcarAvisado(disparo.id);
    });
  }, [disparos, clients, coordenadas, notify, marcarAvisado]);
}
