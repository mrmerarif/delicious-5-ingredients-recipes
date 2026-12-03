-- Community recipe submissions.
-- Signed-in users can share a recipe with up to 5 ingredients.
-- Submissions start as "pending" and are only visible to their author
-- until the team reviews them (no unmoderated public posts).

create table public.community_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  ingredients text[] not null check (
    cardinality(ingredients) between 1 and 5
    and array_position(ingredients, null) is null
  ),
  instructions text not null check (char_length(instructions) between 10 and 2000),
  locale text not null default 'en' check (locale in ('en', 'es', 'pt-BR')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index community_recipes_user_created_idx
  on public.community_recipes (user_id, created_at desc);

alter table public.community_recipes enable row level security;

revoke all on public.community_recipes from public, anon, authenticated;
grant select, delete on public.community_recipes to authenticated;
-- Users choose the content only; status and timestamps are set by the database.
grant insert (user_id, title, ingredients, instructions, locale)
  on public.community_recipes to authenticated;

-- Each user only sees, adds and removes their own submissions.
create policy community_recipes_select_own on public.community_recipes
  for select to authenticated using ((select auth.uid()) = user_id);

create policy community_recipes_insert_own on public.community_recipes
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Only pending submissions can be withdrawn by their author.
create policy community_recipes_delete_own_pending on public.community_recipes
  for delete to authenticated
  using ((select auth.uid()) = user_id and status = 'pending');
