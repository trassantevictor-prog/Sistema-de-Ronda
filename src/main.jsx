// O que: importa o modo estrito do React. Conceito: StrictMode (ferramenta de desenvolvimento).
// Por quê: avisa sobre erros comuns (como efeitos sem limpeza) enquanto você estuda; não aparece na tela.
import { StrictMode } from "react";

// O que: importa a função que conecta o React ao HTML. Conceito: react-dom (a "ponte" entre React e o navegador).
// Por quê: o React cria a interface; o react-dom a desenha dentro da página.
import { createRoot } from "react-dom/client";

// O que: importa o componente principal do painel. Conceito: componente (função que devolve JSX).
// Por quê: o App é a raiz da "árvore" de componentes; todo o resto fica dentro dele.
import App from "./App.jsx";

// O que: importa os estilos globais. Conceito: o Vite trata CSS como módulo. Por quê: aplica o tema escuro em toda a página.
import "./index.css";

// O que: pega a div #root, cria a raiz do React nela e desenha o <App /> (dentro do StrictMode).
// Conceito: renderização inicial (render). Por quê: é o "liga" do sistema; a partir daqui o React cuida da tela.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
