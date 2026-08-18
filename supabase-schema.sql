-- ============================================================
-- SISTEMA RPG — Schema do banco (Supabase / Postgres)
-- Execute este script inteiro no SQL Editor do seu projeto Supabase
-- (Painel Supabase > SQL Editor > New query > cole tudo > Run)
-- ============================================================

-- Extensão para gerar UUIDs
create extension if not exists "pgcrypto";

-- ============================================================
-- TABELA: profiles (dados extras do usuário, ligada ao auth.users)
-- ============================================================
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "profiles_select_own"
  on profiles for select
  to authenticated
  using (id = auth.uid());

create policy "profiles_update_own"
  on profiles for update
  to authenticated
  using (id = auth.uid());

-- Cria automaticamente um profile quando um usuário se cadastra
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ============================================================
-- TABELA: rooms (salas de campanha)
-- ============================================================
create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  codigo text unique not null,
  criado_por uuid references auth.users not null,
  created_at timestamptz default now()
);

alter table rooms enable row level security;

-- Qualquer usuário autenticado pode ver salas (nome/código não são sigilosos —
-- necessário para o fluxo de "entrar por código"). O que é protegido são os
-- MEMBROS e as FICHAS de cada sala, abaixo.
create policy "rooms_select_authenticated"
  on rooms for select
  to authenticated
  using (true);

create policy "rooms_insert_own"
  on rooms for insert
  to authenticated
  with check (criado_por = auth.uid());

create policy "rooms_delete_own"
  on rooms for delete
  to authenticated
  using (criado_por = auth.uid());

-- ============================================================
-- TABELA: room_members (quem está em qual sala, com qual papel)
-- ============================================================
create table if not exists room_members (
  room_id uuid references rooms(id) on delete cascade,
  user_id uuid references auth.users on delete cascade,
  papel text not null default 'jogador' check (papel in ('mestre','jogador')),
  joined_at timestamptz default now(),
  primary key (room_id, user_id)
);

alter table room_members enable row level security;

-- Vê a lista de membros de uma sala se você também for membro dela
create policy "room_members_select_if_member"
  on room_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from room_members rm2
      where rm2.room_id = room_members.room_id and rm2.user_id = auth.uid()
    )
  );

-- Só pode se auto-inserir (entrar na sala). Só pode entrar como "mestre"
-- se você for quem criou a sala — evita alguém se autopromover em sala alheia.
create policy "room_members_insert_self"
  on room_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      papel = 'jogador'
      or exists (select 1 from rooms r where r.id = room_members.room_id and r.criado_por = auth.uid())
    )
  );

-- Pode sair da sala (remover a própria participação)
create policy "room_members_delete_self"
  on room_members for delete
  to authenticated
  using (user_id = auth.uid());

-- ============================================================
-- TABELA: characters (fichas de personagem)
-- ============================================================
create table if not exists characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users not null,
  room_id uuid references rooms(id) on delete set null,
  nome text not null default 'Personagem sem nome',
  dados jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table characters enable row level security;

-- Dono sempre vê a própria ficha. Mestre da sala vê todas as fichas daquela sala.
create policy "characters_select_own_or_gm"
  on characters for select
  to authenticated
  using (
    owner_id = auth.uid()
    or (
      room_id is not null
      and exists (
        select 1 from room_members rm
        where rm.room_id = characters.room_id
          and rm.user_id = auth.uid()
          and rm.papel = 'mestre'
      )
    )
  );

-- Só cria ficha pra si mesmo, e só até o limite de 10 por conta
create policy "characters_insert_own_limited"
  on characters for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and (select count(*) from characters c where c.owner_id = auth.uid()) < 10
  );

-- Só o dono edita/exclui a própria ficha (o mestre só visualiza, não edita a ficha do jogador)
create policy "characters_update_own"
  on characters for update
  to authenticated
  using (owner_id = auth.uid());

create policy "characters_delete_own"
  on characters for delete
  to authenticated
  using (owner_id = auth.uid());

-- Atualiza "updated_at" automaticamente a cada edição da ficha
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists characters_set_updated_at on characters;
create trigger characters_set_updated_at
  before update on characters
  for each row execute procedure set_updated_at();

-- ============================================================
-- Fim do script. Depois de rodar:
-- 1. Vá em Authentication > Providers e confirme que "Email" está habilitado.
-- 2. Vá em Authentication > URL Configuration e configure a Site URL
--    (e Redirect URLs) com o domínio do seu site publicado no Vercel.
-- 3. Vá em Project Settings > API e copie a "Project URL" e a "anon public key"
--    para dentro do arquivo js/supabaseClient.js do seu projeto.
-- ============================================================
