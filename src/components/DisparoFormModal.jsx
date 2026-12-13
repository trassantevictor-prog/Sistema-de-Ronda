import { useState } from "react";
import { PRIORIDADES } from "../data/prioridades";
import { ordenarPorEndereco } from "../utils/clientRules";
import Modal from "./Modal";

// O que: valor especial do <select> que significa "local fora da lista de clientes" (aí o endereço é digitado).
const OTHER_PLACE = "other";

// O que: janela para registrar um disparo de alarme recebido no grupo do WhatsApp.
// Conceito: formulário controlado com UM estado objeto (igual ao ClientFormModal). Por quê: nível, local e mensagem ficam juntos e a tela sempre mostra o que foi escolhido.
export default function DisparoFormModal({ clients, onSave, onClose }) {
  // O que: guarda o que o vigilante escolheu. O nível começa vazio de propósito. Conceito: useState com objeto.
  // Por quê: em emergência o nível precisa ser uma escolha consciente; um nível já marcado poderia registrar um disparo grave como leve.
  const [form, setForm] = useState({ priority: "", placeId: "", address: "", note: "" });

  // O que: atualiza o campo que mudou, mantendo os outros. Conceito: atualização funcional + chave computada [name].
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  // O que: a lista do <select> ordenada pelo ENDEREÇO (nome da rua A–Z e depois o número) e o texto de cada opção ("ENDEREÇO — CLIENTE").
  // Conceito: valores derivados (calculados a cada desenho, sem estado próprio). Por quê: o aviso do disparo costuma vir com a rua; assim o vigilante acha o local
  // pela rua e ainda vê o nome do cliente. Unidades de mesmo nome (ex.: várias lojas da mesma empresa) ficam distintas pelo endereço.
  const locais = ordenarPorEndereco(clients);
  const rotuloDoLocal = (client) => (client.address && client.address !== client.name ? `${client.address} — ${client.name}` : client.name);

  // O que: valores derivados do formulário (calculados, sem estado próprio).
  const isOtherPlace = form.placeId === OTHER_PLACE;
  // O que: só libera "Registrar" com nível escolhido E local definido (cliente da lista ou endereço digitado).
  const canSave = form.priority !== "" && (isOtherPlace ? form.address.trim() !== "" : form.placeId !== "");

  // O que: ao enviar, descobre nome e endereço do local, entrega ao App e fecha a janela.
  // Conceito: evento onSubmit + preventDefault. Por quê: o React cuida do envio; o navegador não deve recarregar a página.
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canSave) return;
    const client = clients.find((item) => String(item.id) === form.placeId);
    const address = isOtherPlace ? form.address.trim() : client.address;
    onSave({ priority: form.priority, local: isOtherPlace ? address : client.name, address, note: form.note.trim() });
    onClose();
  };

  return (
    <Modal title="Registrar disparo de alarme" onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <span>Urgência</span>
          <div className="priority-grid">
            {/* O que: um botão por nível, montado a partir da lista PRIORIDADES. Conceito: lista com .map e key. Por quê: novo nível = uma linha no arquivo de dados. */}
            {PRIORIDADES.map((nivel) => (
              <button
                key={nivel.key}
                type="button"
                className={`priority-choice priority-choice--${nivel.key} ${form.priority === nivel.key ? "is-selected" : ""}`}
                onClick={() => setForm((current) => ({ ...current, priority: nivel.key }))}
              >
                <strong>{nivel.label}</strong>
                <span>{nivel.instruction}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span>Local do disparo</span>
          {/* O que: select controlado (value + onChange). A lista vem dos clientes do roteiro, ordenada por rua e número. */}
          <select name="placeId" value={form.placeId} onChange={handleChange}>
            <option value="">Selecione o local</option>
            {locais.map((client) => (
              <option key={client.id} value={String(client.id)}>
                {rotuloDoLocal(client)}
              </option>
            ))}
            <option value={OTHER_PLACE}>Outro local (digitar endereço)</option>
          </select>
        </label>

        {/* O que: o campo de endereço só aparece para "Outro local". Conceito: renderização condicional com &&. */}
        {isOtherPlace && (
          <label className="field">
            <span>Endereço do disparo</span>
            <input name="address" value={form.address} onChange={handleChange} maxLength={120} placeholder="Ex.: Rua das Flores, 100" autoFocus />
          </label>
        )}

        <label className="field">
          <span>Mensagem do grupo (opcional)</span>
          <input name="note" value={form.note} onChange={handleChange} maxLength={160} placeholder="Ex.: zona 3, porta dos fundos" />
        </label>

        <div className="row">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--alarm" disabled={!canSave}>
            🚨 Registrar disparo
          </button>
        </div>
      </form>
    </Modal>
  );
}
