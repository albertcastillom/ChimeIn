begin;

create schema chimein_auth;

create table chimein_auth.claimed_usernames (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique
);

alter table chimein_auth.claimed_usernames enable row level security;

-- Reserve the normalized name in the same transaction as the Auth change.
create function chimein_auth.sync_claimed_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_username text := nullif(lower(btrim(new.raw_user_meta_data->>'username')), '');
begin
  if normalized_username is null then
    delete from chimein_auth.claimed_usernames where user_id = new.id;
  else
    insert into chimein_auth.claimed_usernames (user_id, username)
    values (new.id, normalized_username)
    on conflict (user_id) do update set username = excluded.username;
  end if;
  return new;
end;
$$;

revoke all on function chimein_auth.sync_claimed_username() from public;

create trigger sync_claimed_username
after insert or update of raw_user_meta_data on auth.users
for each row execute function chimein_auth.sync_claimed_username();

insert into chimein_auth.claimed_usernames (user_id, username)
select id, lower(btrim(raw_user_meta_data->>'username'))
from auth.users
where nullif(btrim(raw_user_meta_data->>'username'), '') is not null;

-- The Data API can check one name without returning the list of usernames.
create function chimein_auth.username_taken(name_to_check text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from chimein_auth.claimed_usernames
    where username = lower(btrim(name_to_check))
  );
$$;

create function public.username_taken(name_to_check text)
returns boolean
language sql stable set search_path = ''
as $$ select chimein_auth.username_taken(name_to_check); $$;

grant usage on schema chimein_auth to anon, authenticated;
revoke all on function chimein_auth.username_taken(text) from public;
revoke all on function public.username_taken(text) from public;
grant execute on function chimein_auth.username_taken(text) to anon, authenticated;
grant execute on function public.username_taken(text) to anon, authenticated;

commit;
