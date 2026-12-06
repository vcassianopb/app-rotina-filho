-- =============================================================================
--  Notificações no celular (Web Push)
--
--  1. Cada celular que aceita notificações fica em assinaturas_push.
--  2. Registro, compromisso ou mensagem nova → o banco chama a Edge Function
--     "notificar" (via pg_net), que avisa os celulares de quem NÃO criou.
--
--  O endereço da função e o segredo que ela confere ficam no Vault do Supabase
--  (notificar_url e notificar_segredo), fora do código. Sem eles, nada é enviado
--  e o resto do app segue normal.
-- =============================================================================


-- ── Celulares que recebem notificação ────────────────────────────────────────

create table public.assinaturas_push (
  id          bigint generated always as identity primary key,
  perfil_id   uuid not null references public.perfis (id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  aparelho    text,
  criado_em   timestamptz not null default now()
);

comment on table public.assinaturas_push is 'Celulares que aceitaram notificações (um por navegador/app instalado).';

alter table public.assinaturas_push enable row level security;

create policy "cada um ve os proprios aparelhos" on public.assinaturas_push
  for select to authenticated using (perfil_id = auth.uid());

grant select on public.assinaturas_push to authenticated;

-- Guarda (ou passa para quem está logado agora) a assinatura deste celular.
create function public.registrar_aparelho(p_endpoint text, p_p256dh text, p_auth text, p_aparelho text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.eh_da_familia() then
    raise exception 'Sua conta não tem acesso.' using errcode = '42501';
  end if;
  insert into public.assinaturas_push (perfil_id, endpoint, p256dh, auth, aparelho)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_aparelho, 200))
  on conflict (endpoint) do update
    set perfil_id = excluded.perfil_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        aparelho = excluded.aparelho;
end
$$;

create function public.remover_aparelho(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.assinaturas_push where endpoint = p_endpoint and perfil_id = auth.uid()
$$;

revoke execute on function public.registrar_aparelho(text, text, text, text) from public, anon;
revoke execute on function public.remover_aparelho(text) from public, anon;
grant execute on function public.registrar_aparelho(text, text, text, text) to authenticated;
grant execute on function public.remover_aparelho(text) to authenticated;


-- ── Avisar quando entra algo novo ────────────────────────────────────────────

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
  end if;
end
$$;

create function public.avisar_celulares()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  url text;
  segredo text;
begin
  -- Fora do Supabase (testes) não há pg_net nem Vault.
  if to_regnamespace('net') is null or to_regnamespace('vault') is null then
    return null;
  end if;

  select decrypted_secret into url from vault.decrypted_secrets where name = 'notificar_url';
  select decrypted_secret into segredo from vault.decrypted_secrets where name = 'notificar_segredo';
  if url is null or segredo is null then
    return null;
  end if;

  perform net.http_post(
    url := url,
    body := jsonb_build_object('tabela', tg_table_name, 'registro', to_jsonb(new)),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo', segredo),
    timeout_milliseconds := 8000
  );
  return null;
exception when others then
  -- Notificação nunca impede de salvar.
  raise warning 'avisar_celulares: %', sqlerrm;
  return null;
end
$$;

revoke execute on function public.avisar_celulares() from public, anon, authenticated;

create trigger avisar_celulares after insert on public.registros
  for each row execute function public.avisar_celulares();
create trigger avisar_celulares after insert on public.eventos
  for each row execute function public.avisar_celulares();
create trigger avisar_celulares after insert on public.mensagens
  for each row execute function public.avisar_celulares();
