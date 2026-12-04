export type Profile = {
  id: string;
  display_name: string;
  handle: string;
  bio: string;
  location: string;
  avatar_url: string | null;
  interests: string[];
  is_private: boolean;
  notifications_enabled: boolean;
  created_at: string;
};

export type Community = {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  tags: string[];
  member_count?: number;
  created_at: string;
};

export type Post = {
  id: string;
  author_id: string;
  community_id: string | null;
  body: string;
  media_url: string | null;
  media_type: 'image' | 'video' | null;
  kind: 'post' | 'short';
  created_at: string;
  author: Pick<Profile, 'id' | 'display_name' | 'handle' | 'avatar_url'>;
  like_count: number;
  comment_count: number;
  liked: boolean;
  saved: boolean;
};

export type Comment = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: Pick<Profile, 'id' | 'display_name' | 'avatar_url'>;
};

export type Friendship = {
  requester_id: string;
  recipient_id: string;
  status: 'pending' | 'accepted';
};

export type NotificationItem = {
  id: string;
  actor_id: string | null;
  type: string;
  message: string;
  target_id: string | null;
  is_read: boolean;
  created_at: string;
  actor: Pick<Profile, 'id' | 'display_name' | 'avatar_url'> | null;
};

export type SavedContent = {
  posts: Pick<Post, 'id' | 'body' | 'kind' | 'media_url' | 'author'>[];
  communities: Pick<Community, 'id' | 'name' | 'description' | 'image_url' | 'tags'>[];
  profiles: Pick<Profile, 'id' | 'display_name' | 'handle' | 'bio' | 'avatar_url'>[];
};
