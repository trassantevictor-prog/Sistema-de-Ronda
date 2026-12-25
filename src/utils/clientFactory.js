// O que: importa o gerador de ids. Conceito: módulos ES (import/export). Por quê: reaproveita código em vez de copiá-lo.
import { createId } from "./createId";

// O que: cria um cliente novo com todos os campos que o app espera.
// Conceito: função fábrica + desestruturação de parâmetros. Por quê: um só lugar define a "forma" do cliente, então nenhum campo é esquecido.
export function createClient({ name, address, notes = "", requiredEvidence = [], frequencia = 1, videos = [], grupo = null, plano = null, metaSemanal = null, st = null, bairro = "", turno = null }) {
  return {
    id: createId(), // O que: identidade única. Conceito: prop key. Por quê: o React distingue um card do outro ao atualizar a lista.
    name, // O que: nome exibido no card.
    address: address || name, // O que: se o endereço vier vazio, usa o nome. Por quê: todo cliente consegue entrar na rota do mapa.
    notes, // O que: observações da ronda.
    requiredEvidence, // O que: comprovantes previstos (ex.: ["Foto", "Papel"]).
    frequencia, // O que: quantas passagens o local tem na ronda (1 = passa uma vez só).
    grupo, // O que: grupo do cliente (Norte: N1–N4; Central: C1–C3; Sul: S3).
    plano, // O que: plano contratado (VIP 1..5, MASTER, PLUS). Define quantas visitas o cliente exige (ver PLANOS em constants.js).
    metaSemanal, // O que: meta de visitas POR SEMANA, quando diferente do plano (null = vale a regra do plano).
    st, // O que: código ST do cliente (null = ainda sem código).
    bairro, // O que: bairro, só para exibir e buscar.
    turno, // O que: turno do cliente (NOITE, DIA E NOITE ou null).
    videos, // O que: vídeos obrigatórios em CADA passagem (checklist de câmeras, por exemplo). [] = não tem checklist.
    status: "pending", // O que: situação inicial. Por quê: "pending" → "done" é o ciclo de cada passagem (o Cheguei já encerra a passagem).
    timerEnd: null, // O que: horário em que o cronômetro termina (null = não iniciado). Por quê: guardar o horário final sobrevive a recarregar a página.
    alertSent: false, // O que: marca se o aviso de tempo esgotado já foi dado. Por quê: evita avisar de novo a cada segundo.
    arrival: null, // O que: dados da chegada (método, horário, arquivo, vídeos confirmados).
    abatidoPor: null, // O que: nome do colega que fez o atendimento no seu lugar.
  };
}