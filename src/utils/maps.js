// O que: importa o complemento de cidade. Conceito: módulos ES. Por quê: todo endereço do roteiro é de Porto Alegre.
import { CITY_SUFFIX } from "../constants";

// O que: limite de paradas que o Google Maps aceita por link, para a rota ser dividida em trechos.
const MAX_STOPS_PER_LINK = 10;

// O que: completa o endereço com a cidade. Conceito: função pura. Por quê: "Sertório, 1241" sozinho pode cair em outra cidade.
export const toFullAddress = (address) => `${address}${CITY_SUFFIX}`;

// O que: converte a posição do GPS no texto "lat,lon" que o Google Maps entende (ou undefined sem GPS).
// Por quê: com o plantão ativo, as rotas partem do ponto exato onde o vigilante está.
export const toOrigin = (position) => (position ? `${position.lat},${position.lon}` : undefined);

// O que: abre o Google Maps já com o trajeto (origem opcional, paradas intermediárias opcionais).
// Conceito: função que apenas usa uma API do navegador (efeito fora do React). Por quê: o Google calcula distância pelas ruas, tempo e trânsito.
export function openDirections({ destination, origin, waypoints = [], optimize = false }) {
  const params = new URLSearchParams({ api: "1", destination, travelmode: "driving" });
  // O que: sem origem, o Google usa a localização atual do aparelho.
  if (origin) params.set("origin", origin);
  // O que: "optimize:true" pede ao Google para reordenar as paradas na melhor sequência; sem ele, a ordem enviada é respeitada.
  if (waypoints.length > 0) params.set("waypoints", `${optimize ? "optimize:true|" : ""}${waypoints.join("|")}`);
  window.open(`https://www.google.com/maps/dir/?${params}`, "_blank", "noopener");
}

// O que: abre uma rota com muitas paradas, dividida em trechos de até 10 endereços ligados entre si.
// Conceito: função pura de fatiamento + efeito. Por quê: o Google Maps recusa rotas com paradas demais (16 clientes não cabem em um link só).
export function openFullRoute(addresses, { optimize = false, origin } = {}) {
  for (let start = 0; start < addresses.length; start += MAX_STOPS_PER_LINK) {
    const chunk = addresses.slice(start, start + MAX_STOPS_PER_LINK);
    openDirections({
      // O que: o 1º trecho parte da origem informada; os seguintes partem do último endereço do trecho anterior.
      origin: start === 0 ? origin : addresses[start - 1],
      destination: chunk[chunk.length - 1],
      waypoints: chunk.slice(0, -1),
      optimize,
    });
  }
}
