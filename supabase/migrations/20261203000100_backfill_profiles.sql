-- Accounts created before the signup trigger can be missing a profile.
insert into public.profiles (id, display_name)
select id, nullif(left(trim(coalesce(raw_user_meta_data ->> 'display_name', '')), 60), '')
from auth.users
on conflict (id) do nothing;
