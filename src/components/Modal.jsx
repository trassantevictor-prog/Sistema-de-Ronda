// O que: janela modal genérica (fundo escuro + caixa com título e botão de fechar).
// Conceito: composição com a prop especial "children" (o que for escrito DENTRO de <Modal>...</Modal> aparece aqui).
// Por quê: o cadastro de cliente e a chegada precisam da mesma "moldura"; assim ela é escrita uma vez só.
export default function Modal({ title, onClose, children }) {
  return (
    // O que: fundo que cobre a tela. Conceito: className (no JSX o "class" do HTML se chama className). Por quê: o CSS (.modal-overlay) posiciona e escurece.
    <div className="modal-overlay">
      <div className="modal card">
        <header className="modal__header">
          {/* O que: título recebido por prop. Conceito: props (dados que o componente pai entrega). Por quê: cada modal mostra o seu título. */}
          <h3>{title}</h3>
          {/* O que: botão de fechar. Conceito: evento onClick recebendo uma função do pai. Por quê: quem sabe fechar é o App (dono do estado), não o Modal. */}
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </header>
        {/* O que: conteúdo específico de cada modal. Conceito: children. */}
        {children}
      </div>
    </div>
  );
}
