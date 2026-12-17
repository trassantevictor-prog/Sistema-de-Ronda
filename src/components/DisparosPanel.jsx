import { prioridadeDe } from "../data/prioridades";
import { formatTime } from "../utils/format";
import ClientesPertoDoDisparo from "./ClientesPertoDoDisparo";

// O que: lista os disparos em aberto (o mais grave primeiro), cada um com o tempo desde que chegou e as ações.
// Conceito: componente de apresentação — recebe dados e funções por props; não tem lógica própria.
// Por quê: os disparos de prioridade mais baixa não podem ser esquecidos enquanto a ronda continua; ficam visíveis no topo até serem verificados.
export default function DisparosPanel({ disparos, clients, coordenadas, now, onNavigate, onRotaPerto, onVerify, onDiscard }) {
  // O que: sem disparos, não desenha nada. Conceito: componente que devolve null. Por quê: a tela só mostra o painel quando há o que verificar.
  if (disparos.length === 0) return null;

  return (
    <section className="disparos">
      <h3>Disparos pendentes ({disparos.length})</h3>
      {/* O que: um card por disparo. Conceito: lista com .map e key={disparo.id}. */}
      {disparos.map((disparo) => {
        const nivel = prioridadeDe(disparo.priority);
        return (
          // O que: a classe muda com o nível (disparo--p1, disparo--p2, disparo--gravissima). Conceito: className dinâmico. Por quê: a cor comunica a urgência.
          <article key={disparo.id} className={`card disparo disparo--${nivel.key}`}>
            <header className="disparo__header">
              <span className={`badge badge--${nivel.key}`}>{nivel.label}</span>
              {/* O que: tempo desde o disparo = agora − horário. "now" muda a cada segundo, então o contador anda sozinho. */}
              <span className="muted">há {formatTime(now - disparo.createdAt)}</span>
            </header>
            <h4>{disparo.local}</h4>
            {disparo.address !== disparo.local && <p className="muted">{disparo.address}</p>}
            {disparo.note && <p className="muted">“{disparo.note}”</p>}
            <p className="hint">{nivel.instruction}</p>
            {/* O que: clientes pendentes perto do local deste disparo. Por quê: dá para aproveitar a ida ao disparo para fazer a ronda de quem está por perto. */}
            <ClientesPertoDoDisparo disparo={disparo} clients={clients} coordenadas={coordenadas} onNavigate={onNavigate} onRotaPerto={onRotaPerto} />
            <div className="disparo__actions">
              <button type="button" className="btn btn--small" onClick={() => onNavigate(disparo)}>
                🧭 Traçar trajeto
              </button>
              <button type="button" className="btn btn--success btn--small" onClick={() => onVerify(disparo)}>
                ✓ Disparo verificado
              </button>
              <button type="button" className="link-button" onClick={() => onDiscard(disparo)}>
                Registrei por engano
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
