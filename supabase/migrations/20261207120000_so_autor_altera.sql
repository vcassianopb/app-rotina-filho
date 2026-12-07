-- =============================================================================
--  Só quem criou altera ou exclui
--
--  Pai e Mãe continuam vendo tudo, mas um registro ou compromisso só pode ser
--  editado ou excluído por quem o criou. (Mensagens já não podiam ser
--  alteradas nem apagadas por ninguém.)
-- =============================================================================

drop policy "familia altera registros" on public.registros;
drop policy "familia apaga registros" on public.registros;
drop policy "familia altera eventos" on public.eventos;
drop policy "familia apaga eventos" on public.eventos;

create policy "autor altera o proprio registro" on public.registros
  for update to authenticated
  using (public.eh_da_familia() and criado_por = auth.uid())
  with check (public.eh_da_familia());
create policy "autor apaga o proprio registro" on public.registros
  for delete to authenticated
  using (public.eh_da_familia() and criado_por = auth.uid());

create policy "autor altera o proprio evento" on public.eventos
  for update to authenticated
  using (public.eh_da_familia() and criado_por = auth.uid())
  with check (public.eh_da_familia());
create policy "autor apaga o proprio evento" on public.eventos
  for delete to authenticated
  using (public.eh_da_familia() and criado_por = auth.uid());
