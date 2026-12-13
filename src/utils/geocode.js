// O que: nome da chave onde as coordenadas já descobertas ficam guardadas no navegador.
// Conceito: JS puro. Por quê: cada endereço é consultado uma única vez; nas próximas, a resposta é instantânea.
const CACHE_KEY = "ronda_geocode_cache_v1";

// O que: pausa entre consultas novas (o serviço gratuito pede no máximo 1 por segundo).
const REQUEST_DELAY_MS = 1100;

// O que: chave de um endereço no cache (minúsculas). Conceito: função pura exportada. Por quê: quem guarda as coordenadas na tela usa a MESMA chave do cache para achar o ponto de cada endereço.
export const chaveDoEndereco = (address) => address.toLowerCase();

// O que: lê o cache do navegador (ou {} se não existir/estiver corrompido).
export const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) ?? {};
  } catch {
    return {};
  }
};

// O que: grava o cache no navegador. Por quê: sem isso, cada recarga repetiria as consultas.
const writeCache = (cache) => localStorage.setItem(CACHE_KEY, JSON.stringify(cache));

// O que: descobre latitude/longitude de UM endereço (usa o cache antes de consultar a internet).
// Conceito: função assíncrona (async/await). Por quê: a consulta à internet demora e não pode travar a tela.
async function geocodeAddress(address, cache) {
  const key = chaveDoEndereco(address);
  // O que: "key in cache" vale também para endereço que o mapa NÃO achou (guardado como null). Por quê: não repete a consulta (e a espera de 1,1 s) a cada recarga por um endereço que já se sabe que não existe no mapa.
  if (key in cache) return cache[key];
  // O que: espera 1,1 s antes de consultar. Por quê: respeita o limite do serviço OpenStreetMap (Nominatim).
  await new Promise((resolve) => setTimeout(resolve, REQUEST_DELAY_MS));
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(address)}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Serviço de mapa indisponível");
  const [first] = await response.json();
  if (!first) {
    cache[key] = null;
    return null;
  }
  cache[key] = { lat: Number(first.lat), lon: Number(first.lon) };
  return cache[key];
}

// O que: acrescenta "point" ({lat, lon}) a cada local {label, address}; locais não encontrados são descartados.
// Conceito: função assíncrona. Por quê: é o passo que permite comparar "quem está mais perto" e sugerir a sequência.
export async function geocodePlaces(places) {
  const cache = readCache();
  const located = [];
  try {
    // O que: consulta um endereço por vez. Por quê: o serviço não aceita consultas em paralelo.
    for (const place of places) {
      const point = await geocodeAddress(place.address, cache);
      if (point) located.push({ ...place, point });
    }
  } finally {
    // O que: salva o cache mesmo se algo falhar no meio. Por quê: o que já foi descoberto não se perde.
    writeCache(cache);
  }
  return located;
}

// O que: descobre as coordenadas de UM endereço e já grava no cache. Devolve {lat, lon} ou null se o mapa não achar.
// Conceito: função assíncrona pequena que reaproveita geocodeAddress. Por quê: o Hook de coordenadas consulta um endereço por vez e quer o resultado de cada um assim que chega.
export async function geocodeEndereco(address) {
  const cache = readCache();
  const point = await geocodeAddress(address, cache);
  writeCache(cache);
  return point;
}
