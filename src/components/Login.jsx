// O que: tela de entrada na conta existente — com as mesmas configurações do cadastro:
// mostrar/ocultar senha (olhinho), validação ao vivo com erro por campo e feedback de envio.
// Conceito: componente controlado. Por quê: o estado dos campos e do envio fica ligado à interface.
import { useState } from "react";
// O que: regra pura de e-mail reaproveitada do cadastro (src/utils/passwordRules.js).
// Conceito: separar regra de tela. Por quê: a MESMA validação nos dois formulários, sem repetir a regra.
import { isValidEmail } from "../utils/passwordRules";
// O que: escudo da marca em SVG (substitui o emoji). Conceito: componente reutilizável nas duas telas.
import EscudoRadar from "./EscudoRadar";

export default function Login({ onAuth, onGoToSignUp }) {
  // ---- Estados dos campos ----
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // O que: mostrar/ocultar senha. Conceito: estado alternado no clique — igual ao cadastro.
  const [showPassword, setShowPassword] = useState(false);

  // O que: campos que o usuário já preencheu e saiu (evento onBlur). Conceito: "touched".
  // Por quê: o erro só aparece em campo visitado — evita apontar defeito em campo intacto.
  const [touched, setTouched] = useState({});

  // O que: estados do envio. busy = falando com o Supabase; message = erro devolvido pela API.
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  // O que: validação ao vivo — recalculada a cada render. Conceito: estado derivado (sem useEffect).
  // Por quê: nunca fica desatualizada: a pessoa digitou, o React revalidou.
  // Diferença do cadastro: aqui NÃO exigimos força — a senha já existe, só precisa estar preenchida.
  const errors = {
    email: !email.trim()
      ? "Informe seu e-mail."
      : !isValidEmail(email)
        ? "Informe um e-mail válido, como nome@dominio.com."
        : "",
    password: !password ? "Informe sua senha." : "",
  };

  // O que: marca o campo como "tocado" quando o usuário sai dele. Conceito: atualização funcional.
  const markTouched = (campo) => setTouched((atual) => ({ ...atual, [campo]: true }));

  // O que: a mensagem de erro do campo, exibida só depois que ele foi visitado.
  const erroVisivel = (campo) => (touched[campo] ? errors[campo] : "");

  async function handleSubmit(event) {
    event.preventDefault();

    // Evita envios repetidos enquanto a autenticação está em andamento.
    if (busy) return;

    // O que: ao tentar enviar, revela os erros dos dois campos de uma vez.
    // Por quê: quem aperta "Entrar" direto recebe o feedback sem precisar passar campo por campo.
    setTouched({ email: true, password: true });
    if (errors.email || errors.password) return;

    setBusy(true);
    setMessage("");

    try {
      const { error } = await onAuth("signin", email, password);

      if (error) {
        setMessage(error.message);
      }
    } catch {
      setMessage("Não foi possível entrar. Tente novamente.");
    } finally {
      // O que: rode dando erro ou não. Por quê: o botão nunca fica travado para sempre.
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="login__brand">
        <EscudoRadar />
        <h1>Sistema de Ronda</h1>
        <p className="muted">Entre com sua conta.</p>
      </div>

      {/* O que: noValidate desliga a validação padrão do navegador. Por quê: as mensagens
          passam a ser as nossas, exibidas debaixo de cada campo — igual ao cadastro. */}
      <form className="card login__card" onSubmit={handleSubmit} noValidate>
        <label className="field">
          E-mail
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            onBlur={() => markTouched("email")}
            autoComplete="email"
            maxLength={254}
            placeholder="voce@exemplo.com"
            aria-invalid={Boolean(erroVisivel("email"))}
          />
          {erroVisivel("email") && <span className="signup__error">{erroVisivel("email")}</span>}
        </label>

        <label className="field">
          Senha
          {/* O que: campo + botão de olho na mesma linha, com as MESMAS classes do cadastro
              (signup__password e signup__eye já existem no index.css). Conceito: tipo dinâmico
              (text/password) dirigido pelo estado. Por quê: é assim que o "mostrar senha" funciona. */}
          <div className="signup__password">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onBlur={() => markTouched("password")}
              autoComplete="current-password"
              placeholder="Sua senha"
              aria-invalid={Boolean(erroVisivel("password"))}
            />
            <button
              type="button"
              className="signup__eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>
          {erroVisivel("password") && <span className="signup__error">{erroVisivel("password")}</span>}
        </label>

        {/* O que: erro devolvido pelo Supabase (ex.: "senha incorreta"). Conceito: estado de erro do servidor. */}
        {message && (
          <p className="signup__server" role="alert">
            {message}
          </p>
        )}

        {/* O que: botão principal desabilitado durante o envio. Por quê: sem envio duplicado. */}
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Entrando..." : "Entrar"}
        </button>

        <button type="button" className="link-button" onClick={onGoToSignUp}>
          Não tenho conta? Cadastrar
        </button>
      </form>
    </main>
  );
}
