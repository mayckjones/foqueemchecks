-- ============================================================
-- FOCUS - BANCO DE DADOS E SEGURANÇA
-- Execute todo este arquivo no SQL Editor do Supabase.
-- ============================================================

create table if not exists public.focus_user_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  organizer_state jsonb,
  focus_state jsonb,
  updated_at timestamptz not null default now()
);

alter table public.focus_user_states enable row level security;

-- Histórico automático: permite recuperar versões anteriores caso uma atualização
-- válida, porém incorreta, substitua o estado atual. Guarda no máximo uma versão a cada
-- 10 minutos (sempre que a mudança parecer destrutiva) e mantém as 100 mais recentes.
create table if not exists public.focus_user_state_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  organizer_state jsonb,
  focus_state jsonb,
  source_updated_at timestamptz,
  archived_at timestamptz not null default now()
);

create index if not exists focus_user_state_history_user_archived_idx
on public.focus_user_state_history (user_id, archived_at desc);

alter table public.focus_user_state_history enable row level security;

-- Usuários não autenticados não acessam os dados.
revoke all on table public.focus_user_states from anon, authenticated;
grant select, insert, update, delete on table public.focus_user_states to authenticated;
revoke all on table public.focus_user_state_history from anon, authenticated;
grant select, delete on table public.focus_user_state_history to authenticated;

-- O script pode ser executado novamente sem gerar conflito.
drop policy if exists "Usuário visualiza o próprio estado" on public.focus_user_states;
drop policy if exists "Usuário cria o próprio estado" on public.focus_user_states;
drop policy if exists "Usuário atualiza o próprio estado" on public.focus_user_states;
drop policy if exists "Usuário exclui o próprio estado" on public.focus_user_states;
drop policy if exists "Usuário visualiza o próprio histórico" on public.focus_user_state_history;
drop policy if exists "Usuário exclui o próprio histórico" on public.focus_user_state_history;

create policy "Usuário visualiza o próprio estado"
on public.focus_user_states
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Usuário visualiza o próprio histórico"
on public.focus_user_state_history
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Usuário exclui o próprio histórico"
on public.focus_user_state_history
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Bucket privado de avatares. Cada usuário acessa somente user_id/avatar.*
insert into storage.buckets (id, name, public)
values ('focus-avatars', 'focus-avatars', false)
on conflict (id) do update set public = false;

drop policy if exists "focus avatar read own" on storage.objects;
drop policy if exists "focus avatar upload own" on storage.objects;
drop policy if exists "focus avatar update own" on storage.objects;
drop policy if exists "focus avatar delete own" on storage.objects;

create policy "focus avatar read own" on storage.objects for select to authenticated
using (bucket_id = 'focus-avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "focus avatar upload own" on storage.objects for insert to authenticated
with check (bucket_id = 'focus-avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "focus avatar update own" on storage.objects for update to authenticated
using (bucket_id = 'focus-avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "focus avatar delete own" on storage.objects for delete to authenticated
using (bucket_id = 'focus-avatars' and (storage.foldername(name))[1] = (select auth.uid()::text));

create policy "Usuário cria o próprio estado"
on public.focus_user_states
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Usuário atualiza o próprio estado"
on public.focus_user_states
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Usuário exclui o próprio estado"
on public.focus_user_states
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Medidas do organizador usadas para detectar mudanças destrutivas.
create or replace function public.focus_organizer_size(state jsonb)
returns int[]
language sql
immutable
set search_path = ''
as $$
  select array[
    coalesce(jsonb_array_length(case when jsonb_typeof(state->'folders') = 'array' then state->'folders' end), 0),
    coalesce(jsonb_array_length(case when jsonb_typeof(state->'blocks') = 'array' then state->'blocks' end), 0),
    coalesce(jsonb_array_length(case when jsonb_typeof(state->'recurrenceSequence') = 'array' then state->'recurrenceSequence' end), 0),
    coalesce(jsonb_array_length(case when jsonb_typeof(state->'inbox') = 'array' then state->'inbox' end), 0)
      + coalesce((
        select sum(coalesce(jsonb_array_length(case when jsonb_typeof(block->'tasks') = 'array' then block->'tasks' end), 0))::int
        from jsonb_array_elements(case when jsonb_typeof(state->'blocks') = 'array' then state->'blocks' else '[]'::jsonb end) as block
      ), 0)
  ];
$$;

create or replace function public.archive_focus_user_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_size int[];
  new_size int[];
  destructive boolean := false;
  last_archive timestamptz;
begin
  if tg_op = 'UPDATE'
     and old.organizer_state is not distinct from new.organizer_state
     and old.focus_state is not distinct from new.focus_state then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    old_size := public.focus_organizer_size(old.organizer_state);
    new_size := public.focus_organizer_size(new.organizer_state);
    -- Menos pastas, blocos, itens na sequência ou tarefas: sempre guarda a versão anterior.
    destructive := new_size[1] < old_size[1] or new_size[2] < old_size[2]
      or new_size[3] < old_size[3] or new_size[4] < old_size[4];

    select max(archived_at) into last_archive
    from public.focus_user_state_history
    where user_id = old.user_id;

    if not destructive and last_archive is not null and last_archive > now() - interval '10 minutes' then
      return new;
    end if;
  end if;

  insert into public.focus_user_state_history (
    user_id, organizer_state, focus_state, source_updated_at
  ) values (
    old.user_id, old.organizer_state, old.focus_state, old.updated_at
  );

  delete from public.focus_user_state_history
  where id in (
    select id
    from public.focus_user_state_history
    where user_id = old.user_id
    order by archived_at desc, id desc
    offset 100
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.archive_focus_user_state() from public, anon, authenticated;
revoke all on function public.focus_organizer_size(jsonb) from public, anon, authenticated;

drop trigger if exists archive_focus_user_state_trigger on public.focus_user_states;
create trigger archive_focus_user_state_trigger
before update or delete on public.focus_user_states
for each row execute function public.archive_focus_user_state();

-- Autoexclusão segura: a função não recebe user_id. Ela só pode excluir
-- a conta que corresponde ao token autenticado que a chamou.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  requesting_user_id uuid := auth.uid();
begin
  if requesting_user_id is null then
    raise exception 'Usuário não autenticado';
  end if;

  -- Objetos do Storage precisam sair antes de auth.users.
  delete from storage.objects
  where bucket_id = 'focus-avatars'
    and (storage.foldername(name))[1] = requesting_user_id::text;

  delete from public.focus_user_states where user_id = requesting_user_id;
  delete from auth.users where id = requesting_user_id;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
