// O que: tela de entrada do sistema — decide entre mostrar o LOGIN (entrar) ou o CADASTRO (criar conta).
// Conceito: "estado levantado" (lifting state up). Por quê: quem controla a troca de telas é este
// componente-pai, então o Login e o SignUpForm continuam simples — cada um só cuida do seu formulário.
import { useState } from "react";
import Login from "./Login";
import SignUpForm from "./SignUpForm";
// O que: fundo animado de radar, compartilhado pelas duas telas. Conceito: componente de apresentação.
import FundoRadar from "./FundoRadar";

export default function AuthScreen({ onAuth }) {
  // O que: qual tela está aberta ("signin" = entrar, "signup" = criar conta).
  // Conceito: um único estado dirige a navegação entre as duas telas de autenticação.
  // Por quê: o projeto não usa react-router; a troca de telas aqui funciona como o App já faz com as janelas.
  const [mode, setMode] = useState("signin");

  // O que: adapta a chamada do cadastro: o SignUpForm envia (email, senha, nome) e repassa
  // para o onAuth no formato (mode, email, senha, nome) que o App/useAuth já entendem.
  // Conceito: função intermediária (adaptadora). Por quê: o SignUpForm não precisa conhecer o Supabase.
  async function handleSignUp(email, password, name) {
    return onAuth("signup", email, password, name);
  }

  // O que: renderização condicional — uma tela por vez.
  // Conceito: cada tela recebe só as props de que precisa (dados descem; eventos sobem).
  // O que: o fundo fica FORA da condicional e vem antes da tela. Conceito: fragmento (<>...</>) agrupa
  // sem criar uma div extra. Por quê: o radar continua girando sem reiniciar ao trocar entre entrar e cadastrar.
  return (
    <>
      <FundoRadar />
      {mode === "signup" ? (
        <SignUpForm onSignUp={handleSignUp} onGoToSignIn={() => setMode("signin")} />
      ) : (
        <Login onAuth={onAuth} onGoToSignUp={() => setMode("signup")} />
      )}
    </>
  );
}