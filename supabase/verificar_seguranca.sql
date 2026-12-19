-- VERIFICAÇÃO DE SEGURANÇA DO BANCO (só LÊ, não altera nada). Pode rodar à vontade.
-- Como usar: Supabase > SQL Editor > + > SQL snippet (NÃO use o explorador de Logs) > cole tudo > Run.
-- O Supabase mostra só o resultado da ÚLTIMA consulta; por isso as 4 conferências vêm numa só tabela (coluna "conferencia").
-- O que esperar: cada linha traz um "resultado". Os valores esperados estão na coluna "esperado".

-- 1) O RLS (segurança em nível de linha) está LIGADO nas duas tabelas?
select '1. RLS ligado' as conferencia, c.relname::text as item, c.relrowsecurity::text as resultado, 'true' as esperado
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('locais', 'visitas')

union all
-- 2) Quais políticas existem? (Políticas se SOMAM: basta UMA permissiva demais para abrir o acesso. Todas devem usar user_id = auth.uid().)
select '2. políticas', tablename::text || ' · ' || policyname::text || ' · ' || cmd::text || ' · para ' || array_to_string(roles, ','),
       'using: ' || coalesce(qual, '-') || ' | check: ' || coalesce(with_check, '-'), 'user_id = auth.uid()'
from pg_policies
where schemaname = 'public' and tablename in ('locais', 'visitas')

union all
-- 3) O papel "anon" (visitante sem login) tem algum acesso às tabelas?
select '3. permissões do anon', table_name::text, string_agg(privilege_type, ', ' order by privilege_type), '(vazio = sem acesso; o RLS já bloqueia, isto é reforço)'
from information_schema.role_table_grants
where table_schema = 'public' and table_name in ('locais', 'visitas') and grantee = 'anon'
group by table_name

union all
-- 4) Existe alguma OUTRA tabela no schema public sem RLS? (esperado: nenhuma linha)
select '4. tabela SEM RLS', c.relname::text, c.relrowsecurity::text, '(nenhuma linha = tudo protegido)'
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
order by 1, 2;
