// O que: desenha a faixa das voltas do cliente (bolinhas ●●○○, título grande e detalhe).
// Conceito: componente de apresentação — recebe a faixa pronta (calculada por faixaDeVoltas em clientRules.js) e só desenha.
// Por quê: o card do cliente e a parada da Estratégia mostram a MESMA faixa, sem copiar código. Letra grande: dá para ler de relance, de noite e na chuva.
// Props: faixa = { tom, titulo, detalhe, pontos } ou null; compacta = versão menor, para listas.
export default function FaixaDeVoltas({ faixa, compacta = false }) {
  // O que: sem faixa (local de 1 passagem por ronda) não desenha nada. Conceito: retorno antecipado (early return).
  if (!faixa) return null;

  return (
    // O que: classe do tom (faltam, urgente, completo) e, se for o caso, a versão compacta. Conceito: className dinâmico.
    <div className={`voltas voltas--${faixa.tom} ${compacta ? "voltas--compacta" : ""}`} role="status">
      {/* O que: as bolinhas só aparecem quando existem (locais com até 8 passagens). Conceito: renderização condicional. */}
      {faixa.pontos && <span className="voltas__pontos" aria-hidden="true">{faixa.pontos}</span>}
      <div className="voltas__texto">
        <strong className="voltas__titulo">{faixa.titulo}</strong>
        <span className="voltas__detalhe">{faixa.detalhe}</span>
      </div>
    </div>
  );
}
