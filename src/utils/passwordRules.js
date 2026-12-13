// O que: regras puras de validação do cadastro (nome, e-mail, senha e confirmação).
// Conceito: funções puras — recebem texto e devolvem resultado, sem mexer em tela nem em estado.
// Por quê: a regra fica num lugar só; o componente do formulário só chama as funções e mostra o resultado.

// O que: expressão regular de e-mail (algo@dominio.extensão). Conceito: regex literal.
// Por quê: para o cadastro, exigir "texto@texto.texto" já evita os erros mais comuns de digitação.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// O que: valida o formato do e-mail (o .trim() ignora espaços digitados sem querer).
// Conceito: função pura com retorno booleano (true/false).
export function isValidEmail(email) {
  return EMAIL_RE.test(email.trim());
}

// O que: lista os critérios de segurança e diz se a senha cumpre cada um.
// Conceito: array derivado do dado de entrada. Por quê: o formulário usa esta lista para o
// feedback em tempo real e o indicador de força, sem escrever as regras duas vezes.
export function passwordCriteria(password) {
  return [
    { label: "8 caracteres ou mais", ok: password.length >= 8 },
    { label: "1 letra maiúscula", ok: /[A-Z]/.test(password) },
    { label: "1 letra minúscula", ok: /[a-z]/.test(password) },
    { label: "1 número", ok: /\d/.test(password) },
  ];
}

// O que: mede a força da senha pela quantidade de critérios cumpridos (0 a 4).
// Conceito: pontuação simples. Por quê: 0 a 2 = fraca, 3 = média, 4 = forte — as três faixas do indicador.
export function passwordStrength(password) {
  if (!password) return { level: 0, label: "" };
  const cumpridos = passwordCriteria(password).filter((criterio) => criterio.ok).length;
  if (cumpridos <= 2) return { level: 1, label: "Fraca" };
  if (cumpridos === 3) return { level: 2, label: "Média" };
  return { level: 3, label: "Forte" };
}

// O que: devolve só os critérios que ainda faltam na senha. Conceito: .filter() + .map().
// Por quê: a mensagem de erro aponta exatamente o que falta, em vez de uma frase genérica.
export function passwordIssues(password) {
  return passwordCriteria(password)
    .filter((criterio) => !criterio.ok)
    .map((criterio) => criterio.label);
}

// O que: valida o formulário inteiro e devolve os erros por campo (objeto: nome do campo -> mensagem).
// Conceito: acumulador de erros. Por quê: cada mensagem aparece junto do seu campo, e o botão
// "Criar minha conta" só libera quando este objeto volta vazio (nenhum erro).
export function validateSignUpForm({ name, email, password, confirmPassword }) {
  const errors = {};
  if (name.trim().length < 3) errors.name = "Informe seu nome completo.";
  if (!isValidEmail(email)) errors.email = "Informe um e-mail válido, como nome@dominio.com.";
  const faltando = passwordIssues(password);
  if (faltando.length > 0) errors.password = `A senha precisa de: ${faltando.join(", ").toLowerCase()}.`;
  if (confirmPassword !== password) errors.confirmPassword = "As senhas não coincidem.";
  return errors;
}