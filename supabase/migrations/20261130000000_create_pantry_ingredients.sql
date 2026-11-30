create table public.pantry_ingredients (
  user_id uuid not null references auth.users (id) on delete cascade,
  ingredient_key text not null check (char_length(ingredient_key) between 1 and 100),
  ingredient_name text not null check (char_length(ingredient_name) between 1 and 100),
  primary key (user_id, ingredient_key)
);

alter table public.pantry_ingredients enable row level security;

revoke all on public.pantry_ingredients from public, anon, authenticated;
grant select, insert, delete on public.pantry_ingredients to authenticated;

create policy pantry_select_own on public.pantry_ingredients
  for select to authenticated using ((select auth.uid()) = user_id);
create policy pantry_insert_own on public.pantry_ingredients
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy pantry_delete_own on public.pantry_ingredients
  for delete to authenticated using ((select auth.uid()) = user_id);
