
-- Delicious 5 Ingredients Recipes
-- Shared persistent translation cache
-- Final project integration
--
-- Supports recipe titles, ingredient vocabulary,
-- and eligible future community content.
--
-- Existing recipe translations, pantry tables,
-- authentication and usage limits remain unchanged.

create table public.shared_translation_cache (
  content_type text not null,
  source_locale text not null,
  target_locale text not null,
  source_hash text not null,
  source_text text not null,
  translated_text text,
  status text not null default 'pending',
  translation_method text not null default 'automatic',
  review_status text not null default 'pending',
  reservation_token uuid,
  reserved_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (
    content_type,
    source_locale,
    target_locale,
    source_hash
  ),

  check (
    content_type in (
      'recipe_title',
      'ingredient',
      'community_recipe_title',
      'community_recipe_content'
    )
  ),

  check (source_locale in ('en', 'es', 'pt-BR')),
  check (target_locale in ('en', 'es', 'pt-BR')),
  check (source_locale <> target_locale),
  check (char_length(source_hash) = 64),
  check (char_length(source_text) between 1 and 5000),

  check (status in ('pending', 'ready')),
  check (translation_method in ('automatic', 'manual')),
  check (review_status in ('pending', 'approved', 'rejected')),

  check (
    status <> 'ready'
    or (
      translated_text is not null
      and char_length(translated_text) > 0
    )
  )
);

create index shared_translation_vocabulary_idx
  on public.shared_translation_cache (
    content_type,
    target_locale,
    status
  );

alter table public.shared_translation_cache
  enable row level security;

revoke all on public.shared_translation_cache
  from public, anon, authenticated;

grant select, insert, update
  on public.shared_translation_cache
  to service_role;


-- Reserve a translation before calling Google.
-- Existing completed translations cannot be overwritten
-- by automatic translation requests.

create function public.claim_shared_translation(
  p_content_type text,
  p_source_locale text,
  p_target_locale text,
  p_source_hash text,
  p_source_text text,
  p_token uuid
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_claimed boolean;
begin
  insert into public.shared_translation_cache (
    content_type,
    source_locale,
    target_locale,
    source_hash,
    source_text,
    status,
    reservation_token,
    reserved_until
  )
  values (
    p_content_type,
    p_source_locale,
    p_target_locale,
    p_source_hash,
    p_source_text,
    'pending',
    p_token,
    now() + interval '2 minutes'
  )
  on conflict (
    content_type,
    source_locale,
    target_locale,
    source_hash
  )
  do update set
    reservation_token = excluded.reservation_token,
    reserved_until = excluded.reserved_until,
    updated_at = now()
  where
    shared_translation_cache.status = 'pending'
    and shared_translation_cache.translation_method = 'automatic'
    and shared_translation_cache.review_status = 'pending'
    and (
      shared_translation_cache.reserved_until is null
      or shared_translation_cache.reserved_until < now()
    )
  returning true into v_claimed;

  return coalesce(v_claimed, false);
end;
$$;


-- Save only if the current request owns the reservation.

create function public.complete_shared_translation(
  p_content_type text,
  p_source_locale text,
  p_target_locale text,
  p_source_hash text,
  p_token uuid,
  p_translated_text text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_saved boolean;
begin
  update public.shared_translation_cache
  set
    translated_text = p_translated_text,
    status = 'ready',
    reservation_token = null,
    reserved_until = null,
    updated_at = now()
  where
    content_type = p_content_type
    and source_locale = p_source_locale
    and target_locale = p_target_locale
    and source_hash = p_source_hash
    and reservation_token = p_token
    and status = 'pending'
    and translation_method = 'automatic'
    and review_status = 'pending'
  returning true into v_saved;

  return coalesce(v_saved, false);
end;
$$;


-- Restrict translation reservation functions
-- to the server-side service role.

revoke execute on function
  public.claim_shared_translation(
    text, text, text, text, text, uuid
  )
  from public, anon, authenticated;

grant execute on function
  public.claim_shared_translation(
    text, text, text, text, text, uuid
  )
  to service_role;

revoke execute on function
  public.complete_shared_translation(
    text, text, text, text, uuid, text
  )
  from public, anon, authenticated;

grant execute on function
  public.complete_shared_translation(
    text, text, text, text, uuid, text
  )
  to service_role;
