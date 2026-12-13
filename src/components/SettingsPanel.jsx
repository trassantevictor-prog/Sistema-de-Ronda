import { useState } from "react";
import { SETTING_OPTIONS } from "../constants";

// O que: painel com as três chaves de aviso (voz, alertas na tela, som), em estilo sanfona (accordion).
// Conceito: componentes controlados — o "checked" vem do estado do App, e o clique avisa o App para mudar.
// Por quê: a tela sempre mostra o que realmente está configurado (uma única fonte da verdade).
export default function SettingsPanel({ settings, onToggle }) {
  // O que: controla se a sanfona está aberta ou fechada. Conceito: booleano no estado + renderização condicional.
  // Por quê: o clique no título alterna o valor, e o conteúdo sobe/desce acompanhando o estado.
  const [aberto, setAberto] = useState(true);

  return (
    <section className="card">
      {/* O que: título clicável da sanfona. Conceito: alternar o booleano do estado a cada clique. */}
      <h3
        className="accordion__header"
        onClick={() => setAberto((atual) => !atual)}
        aria-expanded={aberto}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        <span>Preferências de avisos</span>
        <span aria-hidden="true">{aberto ? "▼" : "►"}</span>
      </h3>
      {/* O que: conteúdo que sobe e desce. Conceito: maxHeight animado (0 = fechado, valor alto = aberto). */}
      <div
        className="accordion__body"
        style={{
          overflow: "hidden",
          maxHeight: aberto ? "500px" : "0px",
          opacity: aberto ? 1 : 0,
          transition: "max-height 0.25s ease, opacity 0.25s ease",
        }}
      >
        <p className="muted">Se a voz estiver desligada, os avisos continuam aparecendo na tela.</p>
        <div className="row settings__options">
          {/* O que: um checkbox por opção da lista SETTING_OPTIONS. Conceito: .map + key. */}
          {SETTING_OPTIONS.map((option) => (
            <label key={option.key} className="toggle">
              {/* O que: checkbox controlado. Conceito: input controlado (checked + onChange). Por quê: o React decide o valor, não o navegador. */}
              <input type="checkbox" checked={settings[option.key]} onChange={() => onToggle(option.key)} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>
    </section>
  );
}
