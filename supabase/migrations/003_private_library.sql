-- Metadatos privados de biblioteca. Las canciones y playlists originales se conservan.
begin;
do $migration$
declare
  t text;
begin
  foreach t in array array['favorite_artists','favorite_albums','favorite_playlists','user_preferences']
  loop
    execute format('create table if not exists public.%I (
      owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
      item_key text not null check (length(item_key) between 1 and 2048),
      payload jsonb not null check (jsonb_typeof(payload) = ''object''),
      created_at timestamptz not null default now(),
      primary key (owner_id, item_key)
    )', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select,insert,update,delete on table public.%I to authenticated', t);
    execute format('drop policy if exists own_library on public.%I', t);
    execute format('create policy own_library on public.%I for all to authenticated
      using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id)', t);
  end loop;
end
$migration$;
commit;
