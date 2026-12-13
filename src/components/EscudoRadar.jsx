// O que: o escudo da marca, desenhado como imagem vetorial (SVG) com um alvo de radar no meio.
// Conceito: SVG inline — imagem escrita como código, dentro do JSX. Por quê: ela nítida em qualquer
// tamanho de tela, não precisa baixar arquivo, e a cor e o brilho vêm do CSS (classe login__shield).
export default function EscudoRadar() {
  return (
    // O que: aria-hidden="true" esconde o desenho de leitores de tela. Por quê: é só enfeite;
    // o nome do sistema já está no título (h1) logo ao lado.
    <svg className="login__shield" viewBox="0 0 48 56" width="56" height="64" aria-hidden="true" focusable="false">
      {/* O que: contorno do escudo. Conceito: path (caminho) — M/L/C/V/Z são comandos de desenho. */}
      <path
        d="M24 3 L43 10 V27 C43 40 35 49 24 53 C13 49 5 40 5 27 V10 Z"
        fill="rgba(56, 189, 248, 0.1)"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* O que: dois círculos concêntricos + ponteiro = um pequeno radar dentro do escudo. */}
      <circle cx="24" cy="27" r="11" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <circle cx="24" cy="27" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="24" y1="27" x2="32" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
