// O que: raio médio da Terra em metros. Conceito: JS puro (constante). Por quê: a fórmula de distância precisa dele.
const EARTH_RADIUS_METERS = 6371000;

// O que: converte graus em radianos. Por quê: as funções seno/cosseno do JavaScript trabalham em radianos.
const toRadians = (degrees) => (degrees * Math.PI) / 180;

// O que: calcula a distância em linha reta (em metros) entre dois pontos {lat, lon}.
// Conceito: função pura (fórmula de Haversine). Por quê: mede a distância percorrida pelo GPS e compara clientes/bases.
export function distanceInMeters(a, b) {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// O que: devolve os locais ({..., point}) com a distância até a origem, do mais perto ao mais longe.
// Conceito: função pura que cria cópias (não altera a lista original). Por quê: o primeiro item é o "mais próximo".
export function sortByDistance(origin, places) {
  return places
    .map((place) => ({ ...place, distance: distanceInMeters(origin, place.point) }))
    .sort((a, b) => a.distance - b.distance);
}

// O que: sugere a ordem de visita: parte da origem e vai sempre para o local mais próximo do ponto atual.
// Conceito: função pura (algoritmo "vizinho mais próximo"). Por quê: é uma sequência simples e boa o bastante, sem cálculo complicado.
// Obs.: cada item devolvido traz "distance" = distância desde a parada anterior.
export function orderBySequence(origin, places) {
  const ordered = [];
  let remaining = places;
  let current = origin;
  while (remaining.length > 0) {
    // O que: pega o mais próximo do ponto atual entre os que faltam.
    const [nearest] = sortByDistance(current, remaining);
    ordered.push(nearest);
    // O que: tira o escolhido da lista de pendentes e passa a partir dele. Por quê: o próximo "mais perto" é medido a partir daqui.
    remaining = remaining.filter((place) => place.address !== nearest.address);
    current = nearest.point;
  }
  return ordered;
}
