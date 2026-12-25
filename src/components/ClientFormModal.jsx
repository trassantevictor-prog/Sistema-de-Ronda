import { useState } from "react";
import { GRUPOS, PLANO_OPTIONS } from "../constants";
import { descricaoDaRegra } from "../utils/clientRules";
import Modal from "./Modal";

// O que: janela para cadastrar um cliente novo OU editar um que já existe.
// Conceito: formulário controlado com UM estado objeto + o MESMO componente para dois usos (prop "client" opcional). Por quê: nome, endereço e observações ficam juntos
// e a tela sempre reflete o que foi digitado; sem "client" é cadastro, com "client" é edição (os campos já vêm preenchidos).
export default function ClientFormModal({ client = null, onSave, onClose }) {
  const editando = client !== null;
  // O que: guarda o que o usuário digitou. Conceito: useState com objeto.
  // Por quê: como o modal só existe enquanto está aberto, o formulário começa do zero (ou com os dados do cliente) toda vez: o estado nasce e morre com o componente.
  // Grupo e plano vazios ("") são clientes antigos sem grupo/plano: ficam assim se você não mexer.
  const [form, setForm] = useState(
    editando
      ? { name: client.name, address: client.address, notes: client.notes ?? "", grupo: client.grupo ?? "", plano: client.plano ?? "" }
      : { name: "", address: "", notes: "", grupo: GRUPOS[0], plano: PLANO_OPTIONS[0] },
  );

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
    <Modal title={editando ? "Editar cliente" : "Cadastrar cliente"} onClose={onClose}>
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
              {/* O que: opção "Sem grupo" só para quem já está sem grupo. Por quê: sem ela o select mostraria outro grupo e, ao salvar, trocaria o grupo sem querer. */}
              {editando && !client.grupo && <option value="">Sem grupo</option>}
              {GRUPOS.map((grupo) => (
                <option key={grupo} value={grupo}>{grupo}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Plano</span>
            <select name="plano" value={form.plano} onChange={handleChange}>
              {/* O que: cliente sem plano segue a regra de frequência dele (ex.: "3 visitas por ronda"). Por quê: manter essa regra se você não escolher um plano. */}
              {editando && !client.plano && <option value="">Sem plano ({descricaoDaRegra(client)})</option>}
              {PLANO_OPTIONS.map((plano) => (
                <option key={plano} value={plano}>{plano}</option>
              ))}
            </select>
          </label>
        </div>
        {/* O que: aviso de que o plano não manda neste cliente. Por quê: a meta semanal própria vale mais que o plano (ver regraDoCliente); sem o aviso a troca de plano pareceria não funcionar. */}
        {editando && client.metaSemanal && <p className="hint">Este cliente tem meta semanal própria de {client.metaSemanal} visitas; ela vale mais que o plano.</p>}
        <label className="field">
          <span>Observações</span>
          <input name="notes" value={form.notes} onChange={handleChange} maxLength={160} placeholder="Informações úteis para a ronda" />
        </label>
        <div className="row">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--primary">
            {editando ? "Salvar alterações" : "Salvar cliente"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
