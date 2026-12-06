alter table public.games
  alter column owner_id set default auth.uid();

grant select, insert, update, delete on table public.games to authenticated;

create policy "Users can view own games"
on public.games
for select
to authenticated
using (owner_id = auth.uid());

create policy "Users can insert own games"
on public.games
for insert
to authenticated
with check (owner_id = auth.uid());

create policy "Users can update own games"
on public.games
for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy "Users can delete own games"
on public.games
for delete
to authenticated
using (owner_id = auth.uid());