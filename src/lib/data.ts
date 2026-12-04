import { requireSupabase } from './supabase';
import type {
  Comment,
  Community,
  Friendship,
  NotificationItem,
  Post,
  Profile,
  SavedContent,
} from './types';

function throwOnError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

const maxMediaSize = 25 * 1024 * 1024;
const mediaExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-m4v': 'm4v',
};

async function signedMediaUrls(paths: (string | null)[]) {
  const privatePaths = [...new Set(paths.filter((path): path is string => !!path && !path.includes('://')))];
  if (!privatePaths.length) return paths;

  const { data, error } = await requireSupabase()
    .storage
    .from('mosaic-media')
    .createSignedUrls(privatePaths, 86400);
  throwOnError(error);
  if (!data) throw new Error('Unable to create a media link.');

  const signedByPath = new Map<string, string>();
  data.forEach((item) => {
    if (item.error) throw new Error(item.error);
    if (item.path && item.signedUrl) signedByPath.set(item.path, item.signedUrl);
  });

  return paths.map((path) => {
    if (!path || path.includes('://')) return path;
    const signedUrl = signedByPath.get(path);
    if (!signedUrl) throw new Error('Unable to create a media link.');
    return signedUrl;
  });
}

async function signedMediaUrl(path: string | null) {
  return (await signedMediaUrls([path]))[0] ?? null;
}

async function withSignedAvatar<T extends { avatar_url: string | null }>(profile: T): Promise<T> {
  return { ...profile, avatar_url: await signedMediaUrl(profile.avatar_url) };
}

export async function uploadMedia(
  userId: string,
  asset: { uri: string; mimeType?: string | null; type?: string | null; fileName?: string | null; fileSize?: number | null },
) {
  const mimeType = asset.mimeType ?? (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');
  const extension = mediaExtensions[mimeType];
  if (!extension) throw new Error('Choose a JPEG, PNG, WebP, GIF, HEIC, or MP4/MOV/WebM video.');
  if (asset.fileSize && asset.fileSize > maxMediaSize) throw new Error('Choose a file smaller than 25 MB.');

  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error('Could not read the selected media file.');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > maxMediaSize) throw new Error('Choose a file smaller than 25 MB.');

  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  const { error } = await requireSupabase()
    .storage
    .from('mosaic-media')
    .upload(path, bytes, { contentType: mimeType, cacheControl: '86400', upsert: false });
  throwOnError(error);
  return path;
}

export async function removeUploadedMedia(path: string) {
  const { error } = await requireSupabase().storage.from('mosaic-media').remove([path]);
  throwOnError(error);
}

export async function getMyProfile(userId: string) {
  const { data, error } = await requireSupabase()
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  throwOnError(error);
  return withSignedAvatar(data as Profile);
}

export async function updateMyProfile(
  userId: string,
  fields: Pick<Profile, 'display_name' | 'handle' | 'bio' | 'location' | 'interests' | 'is_private' | 'notifications_enabled'>
    & Partial<Pick<Profile, 'avatar_url'>>,
) {
  const { data, error } = await requireSupabase()
    .from('profiles')
    .update(fields)
    .eq('id', userId)
    .select('*')
    .single();
  throwOnError(error);
  return withSignedAvatar(data as Profile);
}

export async function getCommunities() {
  const { data, error } = await requireSupabase()
    .from('communities')
    .select('id,name,description,image_url,tags,created_at,member_count:community_members(count)')
    .order('name');
  throwOnError(error);
  return ((data ?? []) as unknown as (Community & { member_count: { count: number }[] })[]).map((community) => ({
    ...community,
    member_count: community.member_count[0]?.count ?? 0,
  }));
}

export async function getCommunityMemberships(userId: string) {
  const { data, error } = await requireSupabase()
    .from('community_members')
    .select('community_id')
    .eq('user_id', userId);
  throwOnError(error);
  return new Set((data ?? []).map((row) => row.community_id as string));
}

export async function getProfiles(userId: string) {
  const client = requireSupabase();
  const [{ data: profiles, error }, { data: relations, error: relationError }] = await Promise.all([
    client.from('profiles').select('*').neq('id', userId).order('display_name').limit(80),
    client
      .from('friendships')
      .select('requester_id,recipient_id,status')
      .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`),
  ]);
  throwOnError(error);
  throwOnError(relationError);

  const statusByProfile = new Map<string, 'accepted' | 'outgoing' | 'incoming'>();
  (relations ?? []).forEach((relation) => {
    const friendId = relation.requester_id === userId ? relation.recipient_id : relation.requester_id;
    const status: 'accepted' | 'outgoing' | 'incoming' =
      relation.status === 'accepted' ? 'accepted' : relation.requester_id === userId ? 'outgoing' : 'incoming';
    statusByProfile.set(friendId, status);
  });

  const listedProfiles = (profiles ?? []) as Profile[];
  const signedAvatars = await signedMediaUrls(listedProfiles.map((profile) => profile.avatar_url));
  return listedProfiles.map((profile, index) => ({
    profile: { ...profile, avatar_url: signedAvatars[index] ?? null },
    friendship: statusByProfile.get(profile.id) ?? null,
  }));
}

export async function getPosts(
  userId: string,
  followingOnly = false,
  kind?: Post['kind'],
  communityId?: string,
) {
  const client = requireSupabase();
  let authorIds: string[] | null = null;
  if (followingOnly) {
    const { data: relations, error: relationError } = await client
      .from('friendships')
      .select('requester_id,recipient_id')
      .eq('status', 'accepted')
      .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`);
    throwOnError(relationError);
    authorIds = (relations ?? []).map((relation) =>
      relation.requester_id === userId ? relation.recipient_id : relation.requester_id,
    );
    if (authorIds.length === 0) return [];
  }

  let query = client
    .from('posts')
    .select('id,author_id,community_id,body,media_url,media_type,kind,created_at,author:profiles!posts_author_id_fkey(id,display_name,handle,avatar_url,interests),likes(count),comments(count)')
    .order('created_at', { ascending: false })
    .limit(40);
  if (followingOnly && authorIds) query = query.in('author_id', authorIds);
  if (kind) query = query.eq('kind', kind);
  if (communityId) query = query.eq('community_id', communityId);

  const { data, error } = await query;
  throwOnError(error);
  const rows = (data ?? []) as unknown as (
    Omit<Post, 'liked' | 'saved' | 'like_count' | 'comment_count'> & {
      likes: { count: number }[];
      comments: { count: number }[];
    }
  )[];
  if (!rows.length) return [];

  const postIds = rows.map((post) => post.id);
  const [{ data: likes, error: likesError }, { data: saves, error: savesError }] = await Promise.all([
    client.from('likes').select('post_id').eq('user_id', userId).in('post_id', postIds),
    client.from('saved_items').select('post_id').eq('user_id', userId).in('post_id', postIds),
  ]);
  throwOnError(likesError);
  throwOnError(savesError);
  let interests = new Set<string>();
  if (!followingOnly) {
    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('interests')
      .eq('id', userId)
      .single();
    throwOnError(profileError);
    interests = new Set((profile?.interests ?? []) as string[]);
  }
  const likedIds = new Set((likes ?? []).map((row) => row.post_id));
  const savedIds = new Set((saves ?? []).map((row) => row.post_id));
  const mapped = await Promise.all(rows.map(async (post) => ({
    ...post,
    media_url: await signedMediaUrl(post.media_url),
    author: await withSignedAvatar(post.author),
    like_count: post.likes[0]?.count ?? 0,
    comment_count: post.comments[0]?.count ?? 0,
    liked: likedIds.has(post.id),
    saved: savedIds.has(post.id),
  })));
  if (!followingOnly && interests.size) {
    mapped.sort((left, right) => {
      const score = (post: (typeof mapped)[number]) =>
        ((post.author as typeof post.author & { interests?: string[] }).interests ?? [])
          .filter((interest) => interests.has(interest)).length;
      return score(right) - score(left) || right.created_at.localeCompare(left.created_at);
    });
  }
  return mapped as Post[];
}

export async function createPost(
  authorId: string,
  post: Pick<Post, 'body' | 'kind' | 'media_url' | 'media_type' | 'community_id'>,
) {
  const { error } = await requireSupabase().from('posts').insert({ ...post, author_id: authorId });
  throwOnError(error);
}

export async function toggleLike(userId: string, postId: string, isLiked: boolean) {
  const client = requireSupabase();
  if (isLiked) {
    const { error } = await client.from('likes').delete().eq('user_id', userId).eq('post_id', postId);
    throwOnError(error);
    return;
  }
  const { error } = await client.from('likes').insert({ user_id: userId, post_id: postId });
  throwOnError(error);
}

export async function togglePostSave(userId: string, postId: string, isSaved: boolean) {
  const client = requireSupabase();
  if (isSaved) {
    const { error } = await client.from('saved_items').delete().eq('user_id', userId).eq('post_id', postId);
    throwOnError(error);
    return;
  }
  const { error } = await client.from('saved_items').insert({ user_id: userId, post_id: postId });
  throwOnError(error);
}

export async function toggleCommunitySave(userId: string, communityId: string, isSaved: boolean) {
  const client = requireSupabase();
  if (isSaved) {
    const { error } = await client.from('saved_items').delete().eq('user_id', userId).eq('community_id', communityId);
    throwOnError(error);
    return;
  }
  const { error } = await client.from('saved_items').insert({ user_id: userId, community_id: communityId });
  throwOnError(error);
}

export async function toggleProfileSave(userId: string, profileId: string, isSaved: boolean) {
  const client = requireSupabase();
  if (isSaved) {
    const { error } = await client.from('saved_items').delete().eq('user_id', userId).eq('profile_id', profileId);
    throwOnError(error);
    return;
  }
  const { error } = await client.from('saved_items').insert({ user_id: userId, profile_id: profileId });
  throwOnError(error);
}

export async function requestFriend(userId: string, friendId: string, status: string | null) {
  const client = requireSupabase();
  if (status === 'incoming') {
    const { error } = await client
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('requester_id', friendId)
      .eq('recipient_id', userId);
    throwOnError(error);
    return;
  }
  if (status === 'outgoing' || status === 'accepted') {
    const filter =
      status === 'outgoing'
        ? `and(requester_id.eq.${userId},recipient_id.eq.${friendId})`
        : `and(requester_id.eq.${userId},recipient_id.eq.${friendId}),and(requester_id.eq.${friendId},recipient_id.eq.${userId})`;
    const { error } = await client.from('friendships').delete().or(filter);
    throwOnError(error);
    return;
  }
  const { error } = await client
    .from('friendships')
    .insert({ requester_id: userId, recipient_id: friendId, status: 'pending' });
  throwOnError(error);
}

export async function getFriendRequests(userId: string) {
  const { data, error } = await requireSupabase()
    .from('friendships')
    .select('requester_id,recipient_id,status,requester:profiles!friendships_requester_id_fkey(id,display_name,handle,avatar_url)')
    .eq('recipient_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  throwOnError(error);
  return Promise.all(((data ?? []) as unknown as (Friendship & { requester: Pick<Profile, 'id' | 'display_name' | 'handle' | 'avatar_url'> })[]).map(async (request) => ({
    ...request,
    requester: await withSignedAvatar(request.requester),
  })));
}

export async function setCommunityMembership(userId: string, communityId: string, isMember: boolean) {
  const client = requireSupabase();
  if (isMember) {
    const { error } = await client.from('community_members').delete().eq('user_id', userId).eq('community_id', communityId);
    throwOnError(error);
    return;
  }
  const { error } = await client.from('community_members').insert({ user_id: userId, community_id: communityId });
  throwOnError(error);
}

export async function getComments(postId: string) {
  const { data, error } = await requireSupabase()
    .from('comments')
    .select('id,post_id,author_id,body,created_at,author:profiles!comments_author_id_fkey(id,display_name,avatar_url)')
    .eq('post_id', postId)
    .order('created_at');
  throwOnError(error);
  return Promise.all(((data ?? []) as unknown as Comment[]).map(async (comment) => ({
    ...comment,
    author: await withSignedAvatar(comment.author),
  })));
}

export async function addComment(userId: string, postId: string, body: string) {
  const { error } = await requireSupabase().from('comments').insert({
    author_id: userId,
    post_id: postId,
    body,
  });
  throwOnError(error);
}

export async function getSavedItems(userId: string): Promise<SavedContent> {
  const client = requireSupabase();
  const [postsResult, communitiesResult, profilesResult] = await Promise.all([
    client
      .from('saved_items')
      .select('post:posts!saved_items_post_id_fkey(id,body,kind,media_url,author:profiles!posts_author_id_fkey(id,display_name,handle,avatar_url))')
      .eq('user_id', userId)
      .not('post_id', 'is', null),
    client
      .from('saved_items')
      .select('community:communities!saved_items_community_id_fkey(id,name,description,image_url,tags)')
      .eq('user_id', userId)
      .not('community_id', 'is', null),
    client
      .from('saved_items')
      .select('profile:profiles!saved_items_profile_id_fkey(id,display_name,handle,bio,avatar_url)')
      .eq('user_id', userId)
      .not('profile_id', 'is', null),
  ]);
  throwOnError(postsResult.error);
  throwOnError(communitiesResult.error);
  throwOnError(profilesResult.error);
  const savedPostRows = (postsResult.data ?? []) as unknown as { post: SavedContent['posts'][number] | null }[];
  const savedCommunityRows = (communitiesResult.data ?? []) as unknown as { community: SavedContent['communities'][number] | null }[];
  const savedProfileRows = (profilesResult.data ?? []) as unknown as { profile: SavedContent['profiles'][number] | null }[];
  const [posts, communities, profiles] = await Promise.all([
    Promise.all(savedPostRows.flatMap((row) => row.post ? [row.post] : []).map(async (post) => ({
      ...post,
      media_url: await signedMediaUrl(post.media_url),
      author: await withSignedAvatar(post.author),
    }))),
    Promise.resolve(savedCommunityRows.flatMap((row) => row.community ? [row.community] : [])),
    Promise.all(savedProfileRows.flatMap((row) => row.profile ? [row.profile] : []).map(withSignedAvatar)),
  ]);
  return { posts, communities, profiles };
}

export async function getNotifications(userId: string) {
  const { data, error } = await requireSupabase()
    .from('notifications')
    .select('id,actor_id,type,message,target_id,is_read,created_at,actor:profiles!notifications_actor_id_fkey(id,display_name,avatar_url)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  throwOnError(error);
  return Promise.all(((data ?? []) as unknown as NotificationItem[]).map(async (item) => ({
    ...item,
    actor: item.actor ? await withSignedAvatar(item.actor) : null,
  })));
}

export async function markNotificationsRead(userId: string) {
  const { error } = await requireSupabase()
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  throwOnError(error);
}

export async function getProfileCounts(userId: string) {
  const client = requireSupabase();
  const [posts, friends, circles] = await Promise.all([
    client.from('posts').select('id', { count: 'exact', head: true }).eq('author_id', userId),
    client
      .from('friendships')
      .select('requester_id', { count: 'exact', head: true })
      .eq('status', 'accepted')
      .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`),
    client.from('community_members').select('community_id', { count: 'exact', head: true }).eq('user_id', userId),
  ]);
  throwOnError(posts.error);
  throwOnError(friends.error);
  throwOnError(circles.error);
  return { posts: posts.count ?? 0, friends: friends.count ?? 0, circles: circles.count ?? 0 };
}
