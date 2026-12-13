// O que: Hook que gerencia a sessão do usuário com o Supabase Auth.
// Conceito: estado + inscrição em mudanças de autenticação.
// Por quê: o App precisa saber se há usuário logado para mostrar o login ou o painel.
import { useEffect, useState } from "react";
import { supabase } from "../utils/supabaseClient";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Recupera a sessão salva, caso o usuário já tenha entrado.
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    // Escuta mudanças de autenticação (entrada, saída ou renovação do token).
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  // O nome é armazenado como metadado de cadastro no Supabase Auth.
  const signUp = (email, password, fullName) =>
    supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: fullName.trim(),
        },
      },
    });

  const signIn = (email, password) =>
    supabase.auth.signInWithPassword({ email, password });

  const signOut = () => supabase.auth.signOut();

  return { user, loading, signUp, signIn, signOut };
}