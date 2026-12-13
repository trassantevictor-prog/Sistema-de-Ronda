// O que: importa a função que cria a configuração do Vite.
// Conceito: Vite (ferramenta que serve e empacota o projeto; não é React). Por quê: dá o servidor local com recarga automática.
import { defineConfig } from "vite";

// O que: importa o plugin que ensina o Vite a entender JSX (o HTML dentro do JavaScript).
// Conceito: JSX. Por quê: sem o plugin, o Vite não saberia transformar <App /> em código que o navegador executa.
import react from "@vitejs/plugin-react";

// O que: exporta a configuração do projeto, ativando o plugin do React.
// Conceito: configuração do bundler. Por quê: é o único ajuste que o projeto precisa para rodar.
export default defineConfig({ plugins: [react()] });
