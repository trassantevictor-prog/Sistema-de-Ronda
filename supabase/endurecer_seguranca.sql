-- ENDURECIMENTO DO BANCO (altera regras; seguro para rodar de novo; NÃO mexe nos dados).
-- Antes de rodar: execute "verificar_seguranca.sql" e confira o resultado.
-- Como usar: Supabase > SQL Editor > + > SQL snippet (NÃO use o explorador de Logs) > cole tudo > Run.
--
-- O que faz:
--  1) visitas: só deixa registrar visita em um local que é SEU (antes bastava o user_id ser o seu).
--  2) Limita o tamanho dos campos no servidor (nome, endereço, dados, observação). Quem burlar o app e falar direto com a API também esbarra aqui.
--     "not valid" = vale para dados NOVOS e não reclama das linhas que já existem.
--  3) Tira do papel "anon" (visitante sem login) qualquer acesso às tabelas. O app só acessa logado, então nada muda para você.

-- 1) Política de inserção das visitas, agora checando o dono do local.
drop policy if exists "visitas_insert_dono" on public.visitas;
create policy "visitas_insert_dono" on public.visitas for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.locais l where l.id = local_id and l.user_id = auth.uid())
  );

-- 2) Limites de tamanho.
alter table public.locais drop constraint if exists locais_tamanhos_ck;
alter table public.locais add constraint locais_tamanhos_ck check (
  char_length(nome) between 1 and 120
  and (endereco is null or char_length(endereco) <= 200)
  and jsonb_typeof(dados) = 'object'
  and pg_column_size(dados) <= 8192
) not valid;

alter table public.visitas drop constraint if exists visitas_tamanhos_ck;
alter table public.visitas add constraint visitas_tamanhos_ck check (
  observacao is null or char_length(observacao) <= 200
) not valid;

-- 3) O visitante sem login não precisa de acesso nenhum às tabelas.
revoke all on table public.locais from anon;
revoke all on table public.visitas from anon;

-- Conferência rápida: deve listar as duas restrições de tamanho e a política de inserção nova.
select 'restrição' as tipo, conname::text as nome from pg_constraint where conname in ('locais_tamanhos_ck', 'visitas_tamanhos_ck')
union all
select 'política', policyname::text from pg_policies where schemaname = 'public' and policyname = 'visitas_insert_dono';
