import { useEffect, useRef, useState } from "react";
import { distanceInMeters } from "../utils/geo";
import { formatKm, formatTime } from "../utils/format";
import { useLocalStorage } from "./useLocalStorage";

// O que: opções do GPS (alta precisão, aceita posição de até 5 s atrás, espera até 15 s).
const GPS_OPTIONS = { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 };

// O que: ignora movimentos menores que 2 m (tremor do GPS parado) ou maiores que 500 m (salto improvável de sinal).
// Por quê: sem esse filtro, a distância percorrida seria inflada com "ruído".
const MIN_STEP_METERS = 2;
const MAX_STEP_METERS = 500;

// O que: textos amigáveis para os códigos de erro do GPS.
const GPS_ERRORS = { 1: "Permissão negada", 2: "Sinal indisponível", 3: "GPS demorou" };

// O que: Hook do plantão: horário de início, distância percorrida e posição atual por GPS.
// Conceito: Custom Hook. Por quê: toda a lógica do GPS fica isolada; o componente só mostra os números.
export function useShift(addHistory, notify) {
  // O que: horário em que o plantão começou (0 = sem plantão). Por quê: salvo no navegador, o plantão sobrevive a recarregar a página.
  const [startedAt, setStartedAt] = useLocalStorage("ronda_shift_started", 0);
  // O que: metros percorridos no plantão, também salvos no navegador.
  const [distanceMeters, setDistanceMeters] = useLocalStorage("ronda_distance_meters", 0);
  // O que: posição atual {lat, lon}. Conceito: useState. Por quê: rotas e "mais próximo" partem desta posição.
  const [position, setPosition] = useState(null);
  // O que: texto sobre o estado do GPS (coordenadas ou erro).
  const [gpsStatus, setGpsStatus] = useState("Aguardando GPS");
  // O que: guarda o ponto anterior SEM redesenhar a tela. Conceito: useRef (valor que persiste entre renders e não dispara render).
  // Por quê: só precisamos dele para calcular o próximo trecho; mostrá-lo na tela seria desperdício.
  const lastPointRef = useRef(null);

  // O que: liga o GPS enquanto houver plantão e desliga quando ele acabar.
  // Conceito: useEffect com cleanup e dependência em "startedAt". Por quê: o GPS (e a bateria) só são usados com o plantão ativo.
  useEffect(() => {
    if (!startedAt) return;
    if (!navigator.geolocation) {
      setGpsStatus("GPS indisponível");
      return;
    }

    // O que: chamada a cada nova posição: soma o trecho percorrido e atualiza a posição.
    const handlePosition = ({ coords }) => {
      const point = { lat: coords.latitude, lon: coords.longitude };
      if (lastPointRef.current) {
        const step = distanceInMeters(lastPointRef.current, point);
        // O que: soma usando a versão "atual" do estado. Conceito: atualização funcional. Por quê: nunca perde um trecho.
        if (step > MIN_STEP_METERS && step < MAX_STEP_METERS) setDistanceMeters((current) => current + step);
      }
      lastPointRef.current = point;
      setPosition(point);
      setGpsStatus(`${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`);
    };

    // O que: chamada quando o GPS falha (permissão negada, sem sinal, demora).
    const handleError = (error) => setGpsStatus(GPS_ERRORS[error.code] || "Erro no GPS");

    const watchId = navigator.geolocation.watchPosition(handlePosition, handleError, GPS_OPTIONS);
    // O que: cleanup — para de acompanhar o GPS quando o plantão termina ou o componente sai.
    return () => navigator.geolocation.clearWatch(watchId);
  }, [startedAt, setDistanceMeters]);

  // O que: inicia o plantão: zera a distância e marca o horário (o efeito acima liga o GPS sozinho).
  // "detail" é um texto opcional (a estratégia escolhida) que entra no histórico. Por quê: o registro mostra com quais grupos a noite começou.
  const startShift = (detail = "") => {
    lastPointRef.current = null;
    setDistanceMeters(0);
    setStartedAt(Date.now());
    addHistory(`Plantão iniciado.${detail ? ` ${detail}` : ""}`);
    notify("Plantão iniciado. Localização ativada quando autorizada.", "success", "Plantão iniciado. Vamos começar a ronda.");
  };

  // O que: encerra o plantão, registra duração e distância no histórico. A distância continua visível até o próximo plantão.
  const endShift = () => {
    addHistory(`Plantão encerrado. Duração: ${formatTime(Date.now() - startedAt)}. Distância GPS: ${formatKm(distanceMeters)}.`);
    lastPointRef.current = null;
    setStartedAt(0);
    setPosition(null);
    setGpsStatus("Aguardando GPS");
    notify("Plantão encerrado.", "success");
  };

  return { startedAt, distanceMeters, position, gpsStatus, startShift, endShift };
}
