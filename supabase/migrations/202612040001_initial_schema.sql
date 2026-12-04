create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'New member' check (char_length(display_name) between 1 and 80),
  handle text not null unique check (char_length(handle) between 3 and 30),
  bio text not null default '' check (char_length(bio) <= 300),
  location text not null default '' check (char_length(location) <= 100),
  avatar_url text,
  interests text[] not null default '{}',
  is_private boolean not null default false,
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  image_url text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  community_id uuid references public.communities(id) on delete set null,
  body text not null check (char_length(body) between 1 and 3000),
  media_url text,
  media_type text check (media_type in ('image', 'video')),
  kind text not null default 'post' check (kind in ('post', 'short')),
  created_at timestamptz not null default now(),
  constraint posts_media_url_https check (
    media_url is null
    or position('://' in media_url) = 0
    or lower(media_url) like 'https://%'
  ),
  constraint posts_short_requires_video check (
    kind <> 'short' or (media_type = 'video' and media_url is not null)
  )
);

create table if not exists public.friendships (
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester_id, recipient_id),
  check (requester_id <> recipient_id)
);

create unique index if not exists friendships_unique_pair
  on public.friendships (least(requester_id, recipient_id), greatest(requester_id, recipient_id));

create table if not exists public.community_members (
  user_id uuid not null references public.profiles(id) on delete cascade,
  community_id uuid not null references public.communities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, community_id)
);

create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  community_id uuid references public.communities(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint saved_items_exactly_one_target check (num_nonnulls(post_id, community_id, profile_id) = 1)
);

create unique index if not exists saved_items_unique_post
  on public.saved_items (user_id, post_id) where post_id is not null;
create unique index if not exists saved_items_unique_community
  on public.saved_items (user_id, community_id) where community_id is not null;
create unique index if not exists saved_items_unique_profile
  on public.saved_items (user_id, profile_id) where profile_id is not null;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('friend_request', 'friend_accepted', 'like', 'comment')),
  message text not null check (char_length(message) between 1 and 200),
  target_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_id_created_at_idx on public.posts (author_id, created_at desc);
create index if not exists comments_post_id_created_at_idx on public.comments (post_id, created_at);
create index if not exists notifications_user_id_created_at_idx on public.notifications (user_id, created_at desc);
create index if not exists profiles_interests_idx on public.profiles using gin (interests);
create index if not exists communities_tags_idx on public.communities using gin (tags);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'mosaic-media',
  'mosaic-media',
  false,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into public.communities (name, description, image_url, tags)
values
  ('Slow mornings club', 'Coffee, calm, and tiny rituals. Share the small things that make a morning feel like yours.', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1000&h=700&fit=crop', array['coffee', 'slow living', 'wellness']),
  ('Outside, together', 'Find your next little adventure, trade local trail tips, and make plans with kind people.', 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1000&h=700&fit=crop', array['outdoors', 'travel', 'hiking'])
on conflict (name) do nothing;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
  profile_handle text;
begin
  profile_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'New member');
  profile_handle := lower(regexp_replace(profile_name, '[^a-zA-Z0-9_]+', '', 'g'));
  profile_handle := left(profile_handle, 20) || '_' || left(replace(new.id::text, '-', ''), 6);

  insert into public.profiles (id, display_name, handle)
  values (new.id, left(profile_name, 80), profile_handle)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.is_verified_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users
    where id = (select auth.uid())
      and email_confirmed_at is not null
  );
$$;

create or replace function public.can_view_profile(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = target_id
      and (
        p.id = (select auth.uid())
        or not p.is_private
        or exists (
          select 1
          from public.friendships f
          where f.status = 'accepted'
            and (
              (f.requester_id = (select auth.uid()) and f.recipient_id = target_id)
              or (f.recipient_id = (select auth.uid()) and f.requester_id = target_id)
            )
        )
      )
  );
$$;

create or replace function public.create_interaction_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
  actor uuid;
  notice_type text;
  notice_message text;
  target uuid;
begin
  if tg_table_name = 'friendships' then
    actor := new.requester_id;
    if tg_op = 'INSERT' and new.status = 'pending' then
      recipient := new.recipient_id;
      notice_type := 'friend_request';
      notice_message := 'sent you a friend request';
    elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status <> 'accepted' then
      actor := new.recipient_id;
      recipient := new.requester_id;
      notice_type := 'friend_accepted';
      notice_message := 'accepted your friend request';
    else
      return new;
    end if;
  elsif tg_table_name = 'likes' then
    actor := new.user_id;
    select author_id into recipient from public.posts where id = new.post_id;
    notice_type := 'like';
    notice_message := 'liked your post';
    target := new.post_id;
  elsif tg_table_name = 'comments' then
    actor := new.author_id;
    select author_id into recipient from public.posts where id = new.post_id;
    notice_type := 'comment';
    notice_message := 'commented on your post';
    target := new.post_id;
  else
    return new;
  end if;

  if recipient is not null and recipient <> actor
    and exists (
      select 1
      from public.profiles
      where id = recipient and notifications_enabled
    ) then
    insert into public.notifications (user_id, actor_id, type, message, target_id)
    values (recipient, actor, notice_type, notice_message, target);
  end if;
  return new;
end;
$$;

drop trigger if exists notify_friendship_interaction on public.friendships;
create trigger notify_friendship_interaction
  after insert or update on public.friendships
  for each row execute procedure public.create_interaction_notification();

drop trigger if exists notify_like_interaction on public.likes;
create trigger notify_like_interaction
  after insert on public.likes
  for each row execute procedure public.create_interaction_notification();

drop trigger if exists notify_comment_interaction on public.comments;
create trigger notify_comment_interaction
  after insert on public.comments
  for each row execute procedure public.create_interaction_notification();

alter table public.profiles enable row level security;
alter table public.communities enable row level security;
alter table public.posts enable row level security;
alter table public.friendships enable row level security;
alter table public.community_members enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.saved_items enable row level security;
alter table public.notifications enable row level security;

create policy "verified members upload their own media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'mosaic-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_verified_user())
  );
create policy "members read media they are allowed to view"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'mosaic-media'
    and (select public.is_verified_user())
    and (
      exists (
        select 1 from public.profiles p
        where p.avatar_url = storage.objects.name
          and (p.id = (select auth.uid()) or (select public.is_verified_user()))
      )
      or exists (
        select 1 from public.posts p
        where p.media_url = storage.objects.name
          and (select public.can_view_profile(p.author_id))
          and (
            p.community_id is null
            or exists (
              select 1 from public.community_members cm
              where cm.community_id = p.community_id
                and cm.user_id = (select auth.uid())
            )
          )
      )
    )
  );
create policy "members delete their own media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'mosaic-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_verified_user())
  );

revoke all on public.profiles, public.communities, public.posts, public.friendships,
  public.community_members, public.likes, public.comments, public.saved_items,
  public.notifications from anon, authenticated;

grant select on public.profiles, public.communities, public.posts, public.friendships,
  public.community_members, public.likes, public.comments, public.saved_items,
  public.notifications to authenticated;
grant update (display_name, handle, bio, location, avatar_url, interests, is_private, notifications_enabled)
  on public.profiles to authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
grant insert, delete on public.community_members, public.likes, public.comments, public.saved_items to authenticated;
grant update (is_read) on public.notifications to authenticated;
grant usage on schema public to authenticated;
revoke all on function public.is_verified_user() from public, anon;
revoke all on function public.can_view_profile(uuid) from public, anon;
grant execute on function public.is_verified_user() to authenticated;
grant execute on function public.can_view_profile(uuid) to authenticated;

create policy "verified members view profiles"
  on public.profiles for select to authenticated
  using ((select public.is_verified_user()));
create policy "members update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.is_verified_user()))
  with check (id = (select auth.uid()) and (select public.is_verified_user()));

create policy "verified members view communities"
  on public.communities for select to authenticated
  using ((select public.is_verified_user()));

create policy "members view allowed posts"
  on public.posts for select to authenticated
  using (
    (select public.is_verified_user())
    and (select public.can_view_profile(author_id))
    and (
      community_id is null
      or exists (
        select 1 from public.community_members cm
        where cm.community_id = posts.community_id
          and cm.user_id = (select auth.uid())
      )
    )
  );
create policy "members create their own posts"
  on public.posts for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_verified_user())
    and (
      community_id is null
      or exists (
        select 1 from public.community_members cm
        where cm.community_id = posts.community_id
          and cm.user_id = (select auth.uid())
      )
    )
  );
create policy "authors edit their own posts"
  on public.posts for update to authenticated
  using (author_id = (select auth.uid()) and (select public.is_verified_user()))
  with check (
    author_id = (select auth.uid())
    and (select public.is_verified_user())
    and (
      community_id is null
      or exists (
        select 1 from public.community_members cm
        where cm.community_id = posts.community_id
          and cm.user_id = (select auth.uid())
      )
    )
  );
create policy "authors delete their own posts"
  on public.posts for delete to authenticated
  using (author_id = (select auth.uid()) and (select public.is_verified_user()));

create policy "members view relevant friendships"
  on public.friendships for select to authenticated
  using (
    (select public.is_verified_user())
    and (requester_id = (select auth.uid()) or recipient_id = (select auth.uid()))
  );
create policy "members send friend requests"
  on public.friendships for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and status = 'pending'
    and (select public.is_verified_user())
  );
create policy "recipients accept friend requests"
  on public.friendships for update to authenticated
  using (recipient_id = (select auth.uid()) and status = 'pending' and (select public.is_verified_user()))
  with check (recipient_id = (select auth.uid()) and status = 'accepted');
create policy "members remove their own friendships"
  on public.friendships for delete to authenticated
  using (
    (requester_id = (select auth.uid()) or recipient_id = (select auth.uid()))
    and (select public.is_verified_user())
  );

create policy "members view community memberships"
  on public.community_members for select to authenticated
  using ((select public.is_verified_user()));
create policy "members join communities as themselves"
  on public.community_members for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_verified_user()));
create policy "members leave their communities"
  on public.community_members for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.is_verified_user()));

create policy "members view likes on visible posts"
  on public.likes for select to authenticated
  using (
    (select public.is_verified_user())
    and exists (select 1 from public.posts p where p.id = post_id)
  );
create policy "members like visible posts"
  on public.likes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select public.is_verified_user())
    and exists (select 1 from public.posts p where p.id = post_id)
  );
create policy "members remove their own likes"
  on public.likes for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.is_verified_user()));

create policy "members view comments on visible posts"
  on public.comments for select to authenticated
  using (
    (select public.is_verified_user())
    and exists (select 1 from public.posts p where p.id = post_id)
  );
create policy "members comment as themselves"
  on public.comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_verified_user())
    and exists (select 1 from public.posts p where p.id = post_id)
  );
create policy "members remove their own comments"
  on public.comments for delete to authenticated
  using (author_id = (select auth.uid()) and (select public.is_verified_user()));

create policy "members view their saved items"
  on public.saved_items for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_verified_user()));
create policy "members save items to their own list"
  on public.saved_items for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_verified_user()));
create policy "members remove their saved items"
  on public.saved_items for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.is_verified_user()));

create policy "members view their own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_verified_user()));
create policy "members mark their notifications read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()) and (select public.is_verified_user()))
  with check (user_id = (select auth.uid()) and (select public.is_verified_user()));
