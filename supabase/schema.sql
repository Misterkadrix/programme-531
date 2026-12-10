-- Schéma Supabase pour Programme 5/3/1
-- À exécuter dans « SQL Editor » du projet Supabase.
-- La clé « anon » du client est publique : toute la sécurité repose sur RLS.

create extension if not exists pgcrypto;

-- Profil public (nom affiché sur les partages)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- Athlètes : un enregistrement par athlète local de l'application
create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  client_id text not null,
  name text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (owner_id, client_id)
);
create index if not exists athletes_owner_idx on public.athletes(owner_id);

-- Partages : snapshot figé, lisible via la fonction RPC ci-dessous
create table if not exists public.shares (
  token text primary key,
  owner_id uuid not null references auth.users on delete cascade,
  name text not null,
  snapshot jsonb not null,
  mode text not null default 'copy' check (mode in ('read', 'copy')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists shares_owner_idx on public.shares(owner_id);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.athletes enable row level security;
alter table public.shares enable row level security;

drop policy if exists "profiles self" on public.profiles;
create policy "profiles self" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "athletes owner" on public.athletes;
create policy "athletes owner" on public.athletes
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "shares owner" on public.shares;
create policy "shares owner" on public.shares
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Mise à jour automatique de updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists athletes_touch on public.athletes;
create trigger athletes_touch before update on public.athletes
  for each row execute function public.touch_updated_at();

-- Lecture publique d'un partage (sans exposer la table)
create or replace function public.get_shared_program(p_token text)
returns table (name text, snapshot jsonb, owner_name text)
language sql
security definer
set search_path = public
as $$
  select s.name, s.snapshot, coalesce(pr.display_name, 'un athlète')
  from public.shares s
  left join public.profiles pr on pr.id = s.owner_id
  where s.token = p_token
    and (s.expires_at is null or s.expires_at > now());
$$;

revoke all on function public.get_shared_program(text) from public;
grant execute on function public.get_shared_program(text) to anon, authenticated;

-- Création automatique du profil public à l'inscription.
-- Le nom affiché sur les partages n'est pas tiré de l'adresse e-mail.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Droits d'accès par l'API (les politiques RLS ci-dessus restent appliquées)
grant select, insert, update, delete on public.athletes to authenticated;
grant select, insert, update, delete on public.shares to authenticated;
grant select, insert, update on public.profiles to authenticated;
