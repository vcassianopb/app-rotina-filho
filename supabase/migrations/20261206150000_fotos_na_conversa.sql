-- =============================================================================
--  Fotos na Conversa
--
--  A mensagem pode ter uma foto, com ou sem texto. As fotos ficam no Storage,
--  no bucket privado "fotos", em uma pasta por pessoa: <id do usuário>/<arquivo>.
--  Só Pai e Mãe veem; cada um só envia para a própria pasta; ninguém apaga.
-- =============================================================================

alter table public.mensagens
  alter column texto drop not null,
  drop constraint mensagens_texto_check,
  add constraint texto_valido check (texto is null or length(trim(texto)) between 1 and 2000),
  add column foto text,
  add column foto_largura integer check (foto_largura > 0),
  add column foto_altura integer check (foto_altura > 0),
  add constraint texto_ou_foto check (texto is not null or foto is not null);

comment on column public.mensagens.foto is 'Caminho no bucket "fotos" do Storage (<id do autor>/<arquivo>.jpg).';

-- A foto da mensagem tem que estar na pasta de quem manda.
drop policy "familia manda mensagem no proprio nome" on public.mensagens;
create policy "familia manda mensagem no proprio nome" on public.mensagens
  for insert to authenticated
  with check (
    public.eh_da_familia()
    and autor = auth.uid()
    and (foto is null or foto like auth.uid()::text || '/%')
  );


-- ── Bucket e regras dos arquivos ─────────────────────────────────────────────
-- Fotos já chegam reduzidas pelo app (~300 KB); 5 MB é só o teto de segurança.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5 * 1024 * 1024, array['image/jpeg', 'image/webp', 'image/png']);

create policy "familia ve as fotos" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos' and public.eh_da_familia());

create policy "familia envia foto na propria pasta" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and public.eh_da_familia()
    and (storage.foldername(name))[1] = auth.uid()::text
  );
