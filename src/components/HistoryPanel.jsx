import { HISTORY_VISIBLE } from "../constants";
import { formatDate } from "../utils/format";

// O que: ícone de cada tipo de evento. Conceito: JS puro (dicionário). Por quê: evita uma cadeia de if/else no JSX.
const ICONS = { alert: "🚨", success: "✅", info: "•" };

// O que: lista os eventos mais recentes e permite limpar o histórico.
// Conceito: componente de apresentação com renderização condicional. Por quê: o vigilante confere o que já foi registrado no plantão.
export default function HistoryPanel({ history, onClear }) {
  // O que: pega só os eventos que cabem na tela. Conceito: valor derivado (o histórico completo continua guardado).
  const recent = history.slice(0, HISTORY_VISIBLE);

  // O que: pede confirmação antes de apagar. Conceito: função de evento. Por quê: apagar sem querer perderia o registro do plantão.
  const handleClear = () => {
    if (window.confirm("Deseja apagar todo o histórico deste navegador?")) onClear();
  };

  return (
    <section className="card">
      <header className="history__header">
        <div>
          <h3>Histórico recente</h3>
          <p className="muted">Registros realizados neste navegador.</p>
        </div>
        <button type="button" className="link-button" onClick={handleClear}>
          Limpar histórico
        </button>
      </header>

      {/* O que: mostra uma mensagem se não há eventos; senão, a lista. Conceito: renderização condicional (ternário). */}
      {recent.length === 0 ? (
        <p className="muted">Nenhum evento registrado.</p>
      ) : (
        <ul className="history__list">
          {recent.map((event) => (
            <li key={event.id} className="history__item">
              <span>{ICONS[event.type] ?? ICONS.info}</span>
              <p>{event.message}</p>
              <time className="muted">{formatDate(event.at)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
