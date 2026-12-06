-- =============================================================================
--  Rotina do Filho — segurança
--
--  - Sem login: nada.
--  - Logado, mas sem perfil: nada.
--  - Pai e Mãe (têm perfil): leem tudo; criam, editam e apagam registros e
--    eventos; mandam mensagens no próprio nome.
--  O cadastro público fica desligado no Supabase Auth: contas novas só pelo painel.
-- =============================================================================


-- ── Tabelas ──────────────────────────────────────────────────────────────────

alter table public.perfis    enable row level security;
alter table public.registros enable row level security;
alter table public.eventos   enable row level security;
alter table public.mensagens enable row level security;

create policy "familia le perfis" on public.perfis
  for select to authenticated using (public.eh_da_familia());

create policy "familia le registros" on public.registros
  for select to authenticated using (public.eh_da_familia());
create policy "familia cria registros" on public.registros
  for insert to authenticated with check (public.eh_da_familia() and criado_por = auth.uid());
create policy "familia altera registros" on public.registros
  for update to authenticated using (public.eh_da_familia()) with check (public.eh_da_familia());
create policy "familia apaga registros" on public.registros
  for delete to authenticated using (public.eh_da_familia());

create policy "familia le eventos" on public.eventos
  for select to authenticated using (public.eh_da_familia());
create policy "familia cria eventos" on public.eventos
  for insert to authenticated with check (public.eh_da_familia() and criado_por = auth.uid());
create policy "familia altera eventos" on public.eventos
  for update to authenticated using (public.eh_da_familia()) with check (public.eh_da_familia());
create policy "familia apaga eventos" on public.eventos
  for delete to authenticated using (public.eh_da_familia());

create policy "familia le mensagens" on public.mensagens
  for select to authenticated using (public.eh_da_familia());
create policy "familia manda mensagem no proprio nome" on public.mensagens
  for insert to authenticated with check (public.eh_da_familia() and autor = auth.uid());

revoke all on all tables in schema public from public, anon, authenticated;
grant select on public.perfis to authenticated;
grant select, insert, update, delete on public.registros, public.eventos to authenticated;
grant select, insert on public.mensagens to authenticated;


-- ── Funções: ninguém chama direto pela API ───────────────────────────────────
-- (eh_da_familia é usada pelas regras acima, que rodam em nome do usuário.)

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.eh_da_familia() to authenticated;

-- Objetos criados em migrações futuras começam fechados.
alter default privileges in schema public revoke all on tables from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;


-- ── Tempo real: um celular vê na hora o que o outro registrou ────────────────
-- (A publicação só existe no Supabase; nos testes locais este bloco é pulado.)

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime
      add table public.registros, public.eventos, public.mensagens;
  end if;
end
$$;
