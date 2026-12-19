// O que: formulário de criação de conta (cadastro) com validação ao vivo, indicador de força da senha,
// mostrar/ocultar senha e feedback de envio. Conceito: componente controlado — cada campo é ligado a um
// estado (valor + onChange). Por quê: o React valida em tempo real e mostra mensagens personalizadas,
// coisa que o HTML sozinho não faz.
import { useState } from "react";
// O que: regras puras de validação do arquivo src/utils/passwordRules.js. Conceito: separar regra de tela.
// Por quê: o formulário só EXIBE o resultado; quem decide "o que é válido" fica em um arquivo só.
import { passwordCriteria, passwordStrength, validateSignUpForm } from "../utils/passwordRules";
// O que: escudo da marca em SVG (o mesmo do login). Conceito: componente reutilizável.
import EscudoRadar from "./EscudoRadar";

export default function SignUpForm({ onSignUp, onGoToSignIn }) {
  // ---- Estados dos campos ----
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // O que: mostrar/ocultar senha (um booleano por campo). Conceito: estado alternado no clique.
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // O que: campos que o usuário já preencheu e saiu (evento onBlur). Conceito: "touched".
  // Por quê: o erro só aparece em campo visitado — evita apontar defeito em campo intacto.
  const [touched, setTouched] = useState({});

  // O que: estados do envio. busy = falando com o Supabase; serverError = erro devolvido pela API;
  // success = conta criada. Por quê: cada um muda o que a tela mostra durante e depois do cadastro.
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);

  // O que: validação ao vivo — recalculada a cada render. Conceito: estado derivado (sem useEffect).
  // Por quê: nunca fica desatualizada: a pessoa digitou, o React revalidou.
  const errors = validateSignUpForm({ name, email, password, confirmPassword });
  const formValid = Object.keys(errors).length === 0;

  // O que: dados do indicador de força e da checklist de critérios. Conceito: funções puras.
  const strength = passwordStrength(password);
  const criteria = passwordCriteria(password);

  // O que: marca o campo como "tocado" quando o usuário sai dele. Conceito: atualização funcional
  // (usa o estado anterior em vez de sobrescrever). Por quê: serve para os quatro campos com uma função só.
  const markTouched = (campo) => setTouched((atual) => ({ ...atual, [campo]: true }));

  // O que: a mensagem de erro do campo, exibida só depois que ele foi visitado.
  // Conceito: renderização condicional. Por quê: a mensagem fica colada ao campo dela.
  const erroVisivel = (campo) => (touched[campo] ? errors[campo] : "");

  async function handleSubmit(event) {
    event.preventDefault();
    // O que: trava um segundo envio enquanto o primeiro roda. Conceito: guarda de envio.
    // Por quê: evita criar duas contas por clique duplo (envios duplicados).
    if (busy) return;
    setBusy(true);
    setServerError("");
    try {
      // O que: envia e-mail + senha + nome para o Supabase (a função vem do App via prop, como no Login).
      const { error } = await onSignUp(email, password, name);
      if (error) setServerError(error.message);
      else setSuccess(true); // O que: conta criada — a tela troca para a confirmação.
    } finally {
      // O que: rode dando erro ou não. Por quê: o botão nunca fica travado para sempre.
      setBusy(false);
    }
  }

  // O que: depois de criar a conta, mostra só a confirmação e o caminho para entrar.
  // Conceito: retorno antecipado (early return). Por quê: o restante do formulário nem é desenhado.
  if (success) {
    return (
      <main className="login">
        <div className="login__brand">
          <EscudoRadar />
          <h1>Sistema de Ronda</h1>
        </div>
        <div className="card login__card signup__success-box">
          <p className="signup__success">✅ Conta criada! Confirme o e-mail e entre.</p>
          <button type="button" className="btn btn--primary" onClick={onGoToSignIn}>
            Ir para o login
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="login">
      <div className="login__brand">
        <EscudoRadar />
        <h1>Sistema de Ronda</h1>
        <p className="muted">Crie sua conta para começar.</p>
      </div>

      {/* O que: noValidate desliga a validação padrão do navegador. Por quê: as mensagens
          passam a ser as nossas, exibidas debaixo de cada campo. */}
      <form className="card login__card" onSubmit={handleSubmit} noValidate>
        <label className="field">
          Nome completo
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => markTouched("name")}
            autoComplete="name"
            maxLength={80}
            placeholder="Ex.: Sérgio Trassante"
            aria-invalid={Boolean(erroVisivel("name"))}
          />
          {erroVisivel("name") && <span className="signup__error">{erroVisivel("name")}</span>}
        </label>

        <label className="field">
          E-mail
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
          {/* O que: campo + botão de olho na mesma linha. Conceito: tipo dinâmico
              (text/password) dirigido pelo estado. Por quê: é assim que o "mostrar senha" funciona. */}
          <div className="signup__password">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => markTouched("password")}
              autoComplete="new-password"
              maxLength={72}
              placeholder="Mínimo de 8 caracteres"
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

        {/* O que: indicador de força — a barra enche conforme a nota (1=fraca, 2=média, 3=forte).
            Conceito: renderização condicional (só aparece com algo digitado). */}
        {password.length > 0 && (
          <div className="signup__strength">
            <div className="signup__strength-track">
              <div className={`signup__strength-fill signup__strength-fill--${strength.level}`} />
            </div>
            <span className={`signup__strength-label signup__strength-label--${strength.level}`}>
              Senha {strength.label.toLowerCase()}
            </span>
          </div>
        )}

        {/* O que: checklist dos critérios — cada item fica verde quando cumprido.
            Conceito: lista derivada do passwordRules. Por quê: feedback em tempo real do que falta. */}
        <ul className="signup__criteria">
          {criteria.map((criterio) => (
            <li key={criterio.label} className={`signup__criterion${criterio.ok ? " signup__criterion--ok" : ""}`}>
              {criterio.ok ? "✓" : "○"} {criterio.label}
            </li>
          ))}
        </ul>

        <label className="field">
          Confirmar senha
          <div className="signup__password">
            <input
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onBlur={() => markTouched("confirmPassword")}
              autoComplete="new-password"
              maxLength={72}
              placeholder="Digite a senha novamente"
              aria-invalid={Boolean(erroVisivel("confirmPassword"))}
            />
            <button
              type="button"
              className="signup__eye"
              onClick={() => setShowConfirm(!showConfirm)}
              aria-label={showConfirm ? "Ocultar senha" : "Mostrar senha"}
            >
              {showConfirm ? "🙈" : "👁️"}
            </button>
          </div>
          {erroVisivel("confirmPassword") && <span className="signup__error">{erroVisivel("confirmPassword")}</span>}
        </label>

        {/* O que: erro devolvido pelo Supabase (ex.: "e-mail já registrado"). Conceito: estado de erro do servidor. */}
        {serverError && <p className="signup__server">{serverError}</p>}

        {/* O que: botão principal — desabilitado enquanto o formulário é inválido OU durante o envio.
            Conceito: disabled dirigido por estado derivado + busy. Por quê: sem envio inválido nem duplicado. */}
        <button type="submit" className="btn btn--primary" disabled={busy || !formValid}>
          {busy ? "Criando conta..." : "Criar minha conta"}
        </button>

        {/* O que: link para voltar ao login (o AuthScreen troca de tela). Conceito: comunicação por prop. */}
        <button type="button" className="link-button signup__link" onClick={onGoToSignIn}>
          Já possui uma conta? Entrar
        </button>
      </form>
    </main>
  );
}