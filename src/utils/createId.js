// O que: gera um identificador único (data/hora + texto aleatório).
// Conceito: JS puro. Por quê: o React precisa de um "id" estável em cada item de lista (a prop key); usamos o mesmo para clientes, avisos e histórico.
// Obs.: não usamos crypto.randomUUID porque ele não existe quando o painel é aberto no celular por http (sem https).
export function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
