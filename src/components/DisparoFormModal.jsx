import { useState } from "react";
import { PRIORIDADES } from "../data/prioridades";
import { ordenarPorEndereco } from "../utils/clientRules";
import Modal from "./Modal";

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

  // O que: o vigilante escolheu um cliente na lista: guarda o id e APAGA o endereço digitado. Conceito: dois campos que se excluem (só um vale por vez).
  // Por quê: assim nunca fica "cliente escolhido + endereço digitado" ao mesmo tempo, e não há dúvida sobre qual local será registrado.
  const escolherCliente = (event) => setForm((current) => ({ ...current, placeId: event.target.value, address: "" }));

  // O que: o vigilante digitou um local que não é cliente: guarda o texto e DESMARCA o cliente da lista. Conceito: o mesmo par excludente, no sentido contrário.
  const digitarLocal = (event) => setForm((current) => ({ ...current, address: event.target.value, placeId: "" }));

  // O que: a lista do <select> ordenada pelo ENDEREÇO (nome da rua A–Z e depois o número) e o texto de cada opção ("ENDEREÇO — CLIENTE").
  // Conceito: valores derivados (calculados a cada desenho, sem estado próprio). Por quê: o aviso do disparo costuma vir com a rua; assim o vigilante acha o local
  // pela rua e ainda vê o nome do cliente. Unidades de mesmo nome (ex.: várias lojas da mesma empresa) ficam distintas pelo endereço.
  const locais = ordenarPorEndereco(clients);
  const rotuloDoLocal = (client) => (client.address && client.address !== client.name ? `${client.address} — ${client.name}` : client.name);

  // O que: valores derivados do formulário (calculados, sem estado próprio).
  // O que: true quando há um local digitado (não cadastrado). Conceito: .trim() ignora espaços, então "   " não conta como endereço.
  const isTypedPlace = form.address.trim() !== "";
  // O que: só libera "Registrar" com nível escolhido E local definido (cliente da lista ou endereço digitado).
  const canSave = form.priority !== "" && (isTypedPlace || form.placeId !== "");

  // O que: ao enviar, descobre nome e endereço do local, entrega ao App e fecha a janela.
  // Conceito: evento onSubmit + preventDefault. Por quê: o React cuida do envio; o navegador não deve recarregar a página.
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canSave) return;
    const client = clients.find((item) => String(item.id) === form.placeId);
    const address = isTypedPlace ? form.address.trim() : client.address;
    onSave({ priority: form.priority, local: isTypedPlace ? address : client.name, address, note: form.note.trim() });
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
          <span>Local do disparo (cliente cadastrado)</span>
          {/* O que: select controlado (value + onChange). A lista vem dos clientes do roteiro, ordenada por rua e número. */}
          <select name="placeId" value={form.placeId} onChange={escolherCliente}>
            <option value="">Selecione o local</option>
            {locais.map((client) => (
              <option key={client.id} value={String(client.id)}>
                {rotuloDoLocal(client)}
              </option>
            ))}
          </select>
        </label>

        {/* O que: campo SEMPRE visível para o local que não é cliente. Conceito: input controlado. Por quê: antes isso ficava escondido no fim da lista e ninguém achava; agora é só digitar. */}
        <label className="field">
          <span>Ou digite o local (não cadastrado)</span>
          <input name="address" value={form.address} onChange={digitarLocal} maxLength={120} placeholder="Ex.: Rua das Flores, 100" autoComplete="off" />
          {/* O que: lembrete de que a cidade é completada sozinha. Por quê: o vigilante digita só rua e número, como no grupo do WhatsApp. */}
          <small className="field__hint">A cidade (Porto Alegre) é completada sozinha.</small>
        </label>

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
