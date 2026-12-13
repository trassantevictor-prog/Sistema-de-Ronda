// O que: desenha os avisos flutuantes que estão na lista "toasts".
// Conceito: componente de apresentação (só recebe dados e desenha; não tem lógica própria). Por quê: fácil de entender e de testar.
export default function Toasts({ toasts }) {
  return (
    // O que: área que anuncia mudanças para leitores de tela. Conceito: acessibilidade (aria-live). Por quê: avisos importantes também são "ouvidos" por quem usa leitor de tela.
    <div className="toasts" aria-live="polite">
      {/* O que: transforma cada aviso em uma <div>. Conceito: renderização de listas com .map + prop key. Por quê: o React usa a key para saber qual aviso entrou ou saiu. */}
      {toasts.map((toast) => (
        // O que: a classe muda conforme o tipo (info, success, alert). Conceito: className dinâmico com template string. Por quê: a cor do aviso comunica a gravidade.
        <div key={toast.id} className={`toast toast--${toast.type}`}>
          {toast.message}
        </div>
      ))}
    </div>
  );
}
