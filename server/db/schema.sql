begin;

-- PLAYLISTS
-- Each playlist belongs to a Supabase Auth user.
create table public.playlists (
  id bigint generated always as identity primary key,

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  title text not null
    check (char_length(title) between 1 and 100),

  description text not null default '',
  image_url text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- VIDEOS
-- A YouTube video exists once and can belong to many playlists.
create table public.videos (
  id bigint generated always as identity primary key,

  youtube_video_id text not null unique,
  title text not null,
  channel_title text,
  thumbnail_url text,

  created_at timestamptz not null default now()
);

-- PLAYLIST / VIDEO RELATIONSHIP
-- Also stores the video's position within the playlist.
create table public.playlist_videos (
  playlist_id bigint not null
    references public.playlists(id)
    on delete cascade,

  video_id bigint not null
    references public.videos(id)
    on delete cascade,

  position integer not null
    check (position >= 0),

  added_at timestamptz not null default now(),

  primary key (playlist_id, video_id),
  unique (playlist_id, position)
);

-- PLAYLIST LIKES
-- The composite key prevents duplicate likes from one user.
create table public.playlist_likes (
  playlist_id bigint not null
    references public.playlists(id)
    on delete cascade,

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  created_at timestamptz not null default now(),

  primary key (playlist_id, user_id)
);

-- INDEXES
-- PostgreSQL does not automatically index foreign keys.
create index playlists_user_id_idx
  on public.playlists(user_id);

create index playlists_created_at_idx
  on public.playlists(created_at desc);

create index playlist_videos_video_id_idx
  on public.playlist_videos(video_id);

create index playlist_likes_user_id_idx
  on public.playlist_likes(user_id);

-- PLAYLIST SUMMARY VIEW
-- Provides likes_count without storing a counter that could
-- become inaccurate.
create view public.playlist_summaries
with (security_invoker = true)
as
select
  p.id,
  p.user_id,
  p.title,
  p.description,
  p.image_url,
  p.created_at,
  p.updated_at,
  count(pl.user_id)::integer as likes_count
from public.playlists p
left join public.playlist_likes pl
  on pl.playlist_id = p.id
group by p.id;

-- ROW LEVEL SECURIT
alter table public.playlists enable row level security;
alter table public.videos enable row level security;
alter table public.playlist_videos enable row level security;
alter table public.playlist_likes enable row level security;

-- REMOVE DEFAULT CLIENT PRIVILEGES
revoke all on table public.playlists from anon, authenticated;
revoke all on table public.videos from anon, authenticated;
revoke all on table public.playlist_videos from anon, authenticated;
revoke all on table public.playlist_likes from anon, authenticated;
revoke all on table public.playlist_summaries from anon, authenticated;

-- MINIMUM REQUIRED PRIVILEGES
grant select on table public.playlists
  to anon, authenticated;

grant select on table public.videos
  to anon, authenticated;

grant select on table public.playlist_videos
  to anon, authenticated;

grant select on table public.playlist_likes
  to anon, authenticated;

grant select on table public.playlist_summaries
  to anon, authenticated;

grant insert, update, delete on table public.playlists
  to authenticated;

grant insert on table public.videos
  to authenticated;

grant insert, update, delete on table public.playlist_videos
  to authenticated;

grant insert, delete on table public.playlist_likes
  to authenticated;

grant usage, select on sequence public.playlists_id_seq
  to authenticated;

grant usage, select on sequence public.videos_id_seq
  to authenticated;

-- PUBLIC READ POLICIES
create policy "Playlists are publicly readable"
on public.playlists
for select
to anon, authenticated
using (true);

create policy "Videos are publicly readable"
on public.videos
for select
to anon, authenticated
using (true);

create policy "Playlist videos are publicly readable"
on public.playlist_videos
for select
to anon, authenticated
using (true);

create policy "Playlist likes are publicly readable"
on public.playlist_likes
for select
to anon, authenticated
using (true);

-- PLAYLIST OWNERSHIP POLICIES
create policy "Users can create their own playlists"
on public.playlists
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own playlists"
on public.playlists
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own playlists"
on public.playlists
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- =========================================================
-- VIDEO POLICIES
-- Videos are shared, so authenticated users may create them,
-- but cannot modify or delete existing shared video records.
create policy "Authenticated users can create videos"
on public.videos
for insert
to authenticated
with check (true);

-- PLAYLIST VIDEO OWNERSHIP POLICIES
create policy "Playlist owners can add videos"
on public.playlist_videos
for insert
to authenticated
with check (
  exists (
    select 1
    from public.playlists p
    where p.id = playlist_id
      and p.user_id = (select auth.uid())
  )
);

create policy "Playlist owners can reorder videos"
on public.playlist_videos
for update
to authenticated
using (
  exists (
    select 1
    from public.playlists p
    where p.id = playlist_id
      and p.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.playlists p
    where p.id = playlist_id
      and p.user_id = (select auth.uid())
  )
);

create policy "Playlist owners can remove videos"
on public.playlist_videos
for delete
to authenticated
using (
  exists (
    select 1
    from public.playlists p
    where p.id = playlist_id
      and p.user_id = (select auth.uid())
  )
);

-- LIKE POLICIES
create policy "Users can like playlists"
on public.playlist_likes
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can remove their own likes"
on public.playlist_likes
for delete
to authenticated
using ((select auth.uid()) = user_id);

commit;