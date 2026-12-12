begin;

create table public.playlist_comments (
  id bigint generated always as identity primary key,
  playlist_id bigint not null references public.playlists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500)
);

create index playlist_comments_playlist_id_idx
on public.playlist_comments (playlist_id, id desc);
create index playlist_comments_user_id_idx on public.playlist_comments (user_id);

alter table public.playlist_comments enable row level security;
revoke all on public.playlist_comments from public, anon, authenticated;

commit;
