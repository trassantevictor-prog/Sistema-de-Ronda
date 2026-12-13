// O que: fundo animado das telas de entrada — um radar de ronda: anéis, uma varredura que gira
// e pontos (clientes) que acendem quando a varredura passa por eles, ligados por uma rota tracejada.
// Conceito: componente só de apresentação (sem estado). Por quê: a tela de login fica com cara de
// sistema de vigilância e o desenho conta a ideia do app: achar os clientes e traçar a rota.

// O que: quantos segundos a varredura leva para dar uma volta completa.
// Conceito: constante fora do componente. Por quê: é usada no cálculo dos pontos e no CSS (variável --volta).
const SEGUNDOS_POR_VOLTA = 14;

// O que: raio de cada anel do radar. Conceito: unidades do SVG (1 unidade = 1vmin = 1% do menor lado da tela).
// Por quê: assim o desenho escala sozinho em celular e computador.
const ANEIS = [15, 30, 45, 60, 75, 90, 105, 120];

// O que: posição de cada cliente no radar, em coordenadas polares (distância do centro + ângulo).
// Conceito: o ângulo conta em graus a partir do topo, no sentido horário — o mesmo sentido da varredura.
const CLIENTES = [
  { distancia: 46, graus: 18 },
  { distancia: 84, graus: 40 },
  { distancia: 62, graus: 78 },
  { distancia: 100, graus: 112 },
  { distancia: 48, graus: 146 },
  { distancia: 90, graus: 170 },
  { distancia: 66, graus: 214 },
  { distancia: 104, graus: 246 },
  { distancia: 54, graus: 282 },
  { distancia: 92, graus: 318 },
];

// O que: converte polar (distância, ângulo) em x/y do SVG e calcula quando a varredura chega ao ponto.
// Conceito: cálculo feito UMA vez, fora do componente (módulo). Por quê: os dados nunca mudam, então
// não faz sentido recalcular a cada renderização.
const PONTOS = CLIENTES.map(({ distancia, graus }) => {
  const radianos = (graus * Math.PI) / 180;
  return {
    id: graus,
    x: Number((distancia * Math.sin(radianos)).toFixed(2)),
    y: Number((-distancia * Math.cos(radianos)).toFixed(2)),
    // O que: instante da volta em que a varredura passa pelo ponto (proporcional ao ângulo).
    // Por quê: atraso NEGATIVO faz a animação já começar "no meio do ciclo" — assim o ponto acende
    // na hora certa desde a primeira volta, sem piscar antes de a varredura chegar.
    atraso: (graus / 360) * SEGUNDOS_POR_VOLTA - SEGUNDOS_POR_VOLTA,
  };
});

// O que: a rota tracejada passa pelos pontos na ordem em que a varredura os encontra.
const ROTA = PONTOS.map((ponto) => `${ponto.x},${ponto.y}`).join(" ");

// O que: a prop "calmo" liga a versão parada do fundo (sem varredura), usada atrás do painel.
// Conceito: prop booleana que vira uma classe CSS (modificador). Por quê: o mesmo desenho serve às duas telas.
export default function FundoRadar({ calmo = false }) {
  return (
    // O que: aria-hidden esconde o fundo de leitores de tela; --volta repassa a duração ao CSS.
    // Conceito: variável CSS definida pelo React (style). Por quê: JS e CSS usam o mesmo número.
    <div className={calmo ? "radar radar--calmo" : "radar"} aria-hidden="true" style={{ "--volta": `${SEGUNDOS_POR_VOLTA}s` }}>
      {/* O que: disco com degradê cônico que gira. Por quê: é a "luz" da varredura do radar. */}
      <div className="radar__varredura" />

      {/* O que: viewBox centralizado em 0,0 — então x/y dos pontos contam a partir do meio da tela. */}
      <svg className="radar__mapa" viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid meet">
        {ANEIS.map((raio) => (
          <circle key={raio} className="radar__anel" r={raio} />
        ))}
        <line className="radar__eixo" x1="-130" y1="0" x2="130" y2="0" />
        <line className="radar__eixo" x1="0" y1="-130" x2="0" y2="130" />

        <polyline className="radar__rota" points={ROTA} />

        {PONTOS.map((ponto) => (
          // O que: um grupo por cliente, movido até a posição dele. Conceito: <g> agrupa e transforma.
          <g key={ponto.id} transform={`translate(${ponto.x} ${ponto.y})`}>
            <circle className="radar__onda" r="0.9" style={{ animationDelay: `${ponto.atraso}s` }} />
            <circle className="radar__ponto" r="0.7" style={{ animationDelay: `${ponto.atraso}s` }} />
          </g>
        ))}
      </svg>
    </div>
  );
}
