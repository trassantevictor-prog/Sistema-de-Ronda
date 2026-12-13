import { useState } from "react";
import { GRUPOS, PLANO_OPTIONS } from "../constants";
import Modal from "./Modal";

// O que: janela para cadastrar um novo cliente no roteiro.
// Conceito: formulário controlado com UM estado objeto. Por quê: nome, endereço e observações ficam juntos e a tela sempre reflete o que foi digitado.
export default function ClientFormModal({ onSave, onClose }) {
  // O que: guarda o que o usuário digitou. Conceito: useState com objeto.
  // Por quê: como o modal só existe enquanto está aberto, o formulário começa vazio toda vez (o estado nasce e morre com o componente).
  const [form, setForm] = useState({ name: "", address: "", notes: "", grupo: GRUPOS[0], plano: PLANO_OPTIONS[0] });

  // O que: atualiza o campo que mudou, mantendo os outros. Conceito: atualização funcional + chave computada [event.target.name].
  // Por quê: uma única função serve para os três campos (cada <input> tem um atributo "name").
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  // O que: ao enviar, impede a recarga da página, limpa espaços, salva o cliente e fecha a janela.
  // Conceito: evento onSubmit + preventDefault. Por quê: o React cuida do envio; o navegador não deve recarregar a página.
  const handleSubmit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    onSave({ name, address: form.address.trim(), notes: form.notes.trim(), grupo: form.grupo, plano: form.plano });
    onClose();
  };

  return (
    <Modal title="Cadastrar cliente" onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Nome / identificação</span>
          {/* O que: campo controlado (value + onChange). "required" impede enviar vazio. */}
          <input name="name" value={form.name} onChange={handleChange} required maxLength={70} placeholder="Ex.: Loja Central" autoFocus />
        </label>
        <label className="field">
          <span>Endereço / referência</span>
          <input name="address" value={form.address} onChange={handleChange} maxLength={120} placeholder="Ex.: Rua das Flores, 100 (se vazio, usa o nome)" />
        </label>
        {/* O que: grupo e plano do cliente. O plano define quantas visitas ele exige (ver PLANOS em constants.js). */}
        <div className="row">
          <label className="field">
            <span>Grupo</span>
            <select name="grupo" value={form.grupo} onChange={handleChange}>
              {GRUPOS.map((grupo) => (
                <option key={grupo} value={grupo}>{grupo}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Plano</span>
            <select name="plano" value={form.plano} onChange={handleChange}>
              {PLANO_OPTIONS.map((plano) => (
                <option key={plano} value={plano}>{plano}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span>Observações</span>
          <input name="notes" value={form.notes} onChange={handleChange} maxLength={160} placeholder="Informações úteis para a ronda" />
        </label>
        <div className="row">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--primary">
            Salvar cliente
          </button>
        </div>
      </form>
    </Modal>
  );
}
