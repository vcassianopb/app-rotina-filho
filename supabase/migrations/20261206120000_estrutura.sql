-- =============================================================================
--  Rotina do Filho — estrutura do banco
--
--  perfis     → quem usa o app (Pai e Mãe), um por login do Supabase Auth
--  registros  → rotina do dia: refeição, sono e atividade
--  eventos    → agenda (consultas, vacinas, compromissos)
--  mensagens  → chat entre Pai e Mãe
-- =============================================================================


-- ── Perfis ───────────────────────────────────────────────────────────────────

create table public.perfis (
  id         uuid primary key references auth.users (id) on delete cascade,
  nome       text not null check (length(trim(nome)) between 1 and 40),
  criado_em  timestamptz not null default now()
);

comment on table public.perfis is 'Quem usa o app. Criado sozinho quando um usuário é cadastrado no Auth.';

-- Cada usuário novo do Auth ganha um perfil. O nome vem de user_metadata.nome.
create function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1))
  );
  return new;
end
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- Só quem tem perfil é da família e enxerga os dados.
create function public.eh_da_familia()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.perfis where id = auth.uid())
$$;


-- ── Registros da rotina ──────────────────────────────────────────────────────

create type public.tipo_registro as enum ('REFEICAO', 'SONO', 'ATIVIDADE');
create type public.quantidade_refeicao as enum ('POUCO', 'REGULAR', 'MUITO');

create table public.registros (
  id             bigint generated always as identity primary key,
  tipo           public.tipo_registro not null,
  descricao      text check (descricao is null or length(descricao) <= 200),
  quantidade     public.quantidade_refeicao,
  inicio         timestamptz not null,
  -- Só sono tem fim; vazio = ainda dormindo.
  fim            timestamptz,
  criado_por     uuid default auth.uid() references public.perfis (id) on delete set null,
  criado_em      timestamptz not null default now(),
  alterado_por   uuid references public.perfis (id) on delete set null,
  atualizado_em  timestamptz,

  constraint quantidade_so_em_refeicao check (tipo = 'REFEICAO' or quantidade is null),
  constraint fim_so_em_sono check (tipo = 'SONO' or fim is null),
  constraint fim_depois_do_inicio check (fim is null or fim > inicio),
  constraint sono_de_ate_24h check (fim is null or fim - inicio <= interval '24 hours')
);

create index registros_inicio on public.registros (inicio desc);


-- ── Agenda ───────────────────────────────────────────────────────────────────

create table public.eventos (
  id             bigint generated always as identity primary key,
  titulo         text not null check (length(trim(titulo)) between 1 and 120),
  data           date not null,
  -- Vazio = o dia todo.
  hora           time,
  observacao     text check (observacao is null or length(observacao) <= 500),
  criado_por     uuid default auth.uid() references public.perfis (id) on delete set null,
  criado_em      timestamptz not null default now(),
  alterado_por   uuid references public.perfis (id) on delete set null,
  atualizado_em  timestamptz
);

create index eventos_data on public.eventos (data, hora);


-- ── Chat ─────────────────────────────────────────────────────────────────────

create table public.mensagens (
  id         bigint generated always as identity primary key,
  texto      text not null check (length(trim(texto)) between 1 and 2000),
  autor      uuid default auth.uid() references public.perfis (id) on delete set null,
  criado_em  timestamptz not null default now()
);

create index mensagens_criado_em on public.mensagens (criado_em desc);


-- ── Quem criou não muda; quem alterou fica anotado ───────────────────────────

create function public.anotar_alteracao()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.criado_por := old.criado_por;
  new.criado_em := old.criado_em;
  new.alterado_por := auth.uid();
  new.atualizado_em := now();
  return new;
end
$$;

create trigger anotar_alteracao
  before update on public.registros
  for each row execute function public.anotar_alteracao();

create trigger anotar_alteracao
  before update on public.eventos
  for each row execute function public.anotar_alteracao();
