create table public.game_notes (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  constraint game_notes_content_length
    check (char_length(btrim(content)) between 1 and 500)
);

create index game_notes_game_id_idx on public.game_notes (game_id);

alter table public.game_notes enable row level security;

revoke all on table public.game_notes from anon, authenticated;
grant select, insert, delete on table public.game_notes to authenticated;

create policy "Users can view own game notes"
on public.game_notes
for select
to authenticated
using (owner_id = auth.uid());

create policy "Users can insert notes to own games"
on public.game_notes
for insert
to authenticated
with check (
  owner_id = auth.uid()
  and exists (
    select 1
    from public.games g
    where g.id = game_id
      and g.owner_id = auth.uid()
  )
);

create policy "Users can delete own game notes"
on public.game_notes
for delete
to authenticated
using (owner_id = auth.uid());