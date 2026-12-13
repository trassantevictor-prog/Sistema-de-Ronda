// O que: transforma milissegundos em texto "HH:MM:SS".
// Conceito: função pura (mesma entrada, mesma saída, sem efeitos). Por quê: cronômetros e duração do plantão usam o mesmo formato.
export function formatTime(ms) {
  // O que: converte para segundos inteiros e impede valores negativos. Por quê: cronômetro vencido mostra 00:00:00, não "-00:00:05".
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  // O que: separa horas, minutos e segundos. Conceito: JS puro. Por quê: monta os três pedaços do relógio.
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  // O que: completa com zero à esquerda e junta com ":". Por quê: 5 vira "05", como em um relógio.
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, "0")).join(":");
}

// O que: transforma um timestamp em data e hora no padrão brasileiro (ex.: 06/12/26 16:30).
// Conceito: função pura. Por quê: o histórico e o comprovante de chegada mostram quando cada coisa aconteceu.
export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

// O que: transforma metros em texto "1,25 km" (vírgula decimal).
// Conceito: função pura. Por quê: distância do GPS e distância até clientes/bases aparecem no mesmo formato.
export function formatKm(meters) {
  return `${(meters / 1000).toFixed(2).replace(".", ",")} km`;
}
