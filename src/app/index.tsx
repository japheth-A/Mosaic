import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import ShortPlayer from '@/components/short-player';
import {
  addComment,
  createPost,
  getComments,
  getCommunities,
  getCommunityMemberships,
  getNotifications,
  getPosts,
  markNotificationsRead,
  removeUploadedMedia,
  toggleLike,
  togglePostSave,
  uploadMedia,
} from '@/lib/data';
import { useAuth } from '@/contexts/auth-context';
import type { Comment, Community, NotificationItem, Post } from '@/lib/types';

const ink = '#202326';
const muted = '#898D91';
const paper = '#F7F7F3';
const accent = '#7158D9';

function formatTime(date: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function Notice({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{message}</Text>
      <Pressable accessibilityLabel="Dismiss message" onPress={onDismiss}>
        <Text style={styles.dismiss}>×</Text>
      </Pressable>
    </View>
  );
}

function PostCard({
  post,
  onLike,
  onSave,
  onComment,
  onPlay,
}: {
  post: Post;
  onLike: () => void;
  onSave: () => void;
  onComment: () => void;
  onPlay: () => void;
}) {
  const image = post.media_url && post.media_type === 'image';
  return (
    <Animated.View entering={FadeInDown.duration(320)} style={styles.postCard}>
      <View style={styles.postHeader}>
        {post.author.avatar_url ? (
          <Image source={{ uri: post.author.avatar_url }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.avatarInitial}>{post.author.display_name.slice(0, 1).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.byline}>
          <Text style={styles.authorName}>{post.author.display_name}</Text>
          <Text style={styles.meta}>@{post.author.handle} · {formatTime(post.created_at)}</Text>
        </View>
        {post.kind === 'short' && <Text style={styles.shortBadge}>SHORT</Text>}
      </View>
      {post.body ? <Text style={styles.body}>{post.body}</Text> : null}
      {image && (
        <Image
          accessibilityLabel="Post image"
          source={{ uri: post.media_url ?? undefined }}
          style={styles.postImage}
          contentFit="cover"
          transition={180}
        />
      )}
      {post.media_type === 'video' && (
        <Pressable accessibilityRole="button" onPress={onPlay} style={styles.videoTeaser}>
          <Text style={styles.playIcon}>▶</Text>
          <Text style={styles.videoTeaserText}>{post.kind === 'short' ? 'Play short' : 'Play video'}</Text>
        </Pressable>
      )}
      <View style={styles.postActions}>
        <View style={styles.actionGroup}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: post.liked }} onPress={onLike} style={styles.actionButton}>
            <Text style={[styles.actionIcon, post.liked && styles.likedIcon]}>{post.liked ? '♥' : '♡'}</Text>
            <Text style={styles.actionCount}>{post.like_count}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onComment} style={styles.actionButton}>
            <Text style={styles.actionIcon}>◯</Text>
            <Text style={styles.actionCount}>{post.comment_count}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share post"
            onPress={() => void Share.share({ message: `${post.author.display_name}: ${post.body}${post.media_url ? `\n${post.media_url}` : ''}` })}
            style={styles.actionButton}>
            <Text style={styles.shareIcon}>↗</Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.saved ? 'Remove bookmark' : 'Save post'}
          accessibilityState={{ selected: post.saved }}
          onPress={onSave}>
          <Text style={[styles.bookmarkIcon, post.saved && styles.savedIcon]}>{post.saved ? '▣' : '▢'}</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

function CommentsSheet({
  post,
  userId,
  visible,
  onClose,
  onCommented,
}: {
  post: Post | null;
  userId: string;
  visible: boolean;
  onClose: () => void;
  onCommented: () => void;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!post) return;
    try {
      setComments(await getComments(post.id));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load comments.');
    } finally {
      setLoading(false);
    }
  }, [post]);

  useEffect(() => {
    if (visible) void Promise.resolve().then(refresh);
  }, [refresh, visible]);

  const submit = async () => {
    if (!post || !draft.trim()) return;
    setSending(true);
    setError(null);
    try {
      await addComment(userId, post.id, draft.trim());
      setDraft('');
      onCommented();
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to post your comment.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible={visible}>
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.eyebrow}>KEEP IT GOING</Text>
            <Text style={styles.sheetTitle}>Comments</Text>
          </View>
          <Pressable accessibilityLabel="Close comments" onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        </View>
        {error && <Text style={styles.errorText}>{error}</Text>}
        {loading ? <ActivityIndicator color={accent} /> : (
          <ScrollView contentContainerStyle={styles.commentList}>
            {comments.map((comment) => (
              <View key={comment.id} style={styles.commentRow}>
                <Text style={styles.commentAuthor}>{comment.author.display_name}</Text>
                <Text style={styles.commentBody}>{comment.body}</Text>
              </View>
            ))}
            {!comments.length && <Text style={styles.emptyText}>Be the first to add a thought.</Text>}
          </ScrollView>
        )}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.commentComposer}>
            <TextInput
              accessibilityLabel="Write a comment"
              onChangeText={setDraft}
              placeholder="Add a kind thought..."
              placeholderTextColor={muted}
              style={styles.commentInput}
              value={draft}
            />
            <Pressable disabled={sending || !draft.trim()} onPress={() => void submit()} style={styles.sendButton}>
              <Text style={styles.sendText}>{sending ? '…' : 'Send'}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function NotificationsSheet({ userId, visible, onClose }: { userId: string; visible: boolean; onClose: () => void }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const load = async () => {
      setError(null);
      try {
        await markNotificationsRead(userId);
        const notifications = await getNotifications(userId);
        if (active) setItems(notifications);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load notifications.');
      }
    };
    void load();
    return () => { active = false; };
  }, [userId, visible]);

  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible={visible}>
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.eyebrow}>YOUR PEOPLE</Text>
            <Text style={styles.sheetTitle}>Notifications</Text>
          </View>
          <Pressable accessibilityLabel="Close notifications" onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        </View>
        {error ? <Text style={styles.errorText}>{error}</Text> : (
          <ScrollView contentContainerStyle={styles.commentList}>
            {items.map((item) => (
              <View key={item.id} style={styles.notificationRow}>
                <View style={styles.notificationDot} />
                <View style={styles.notificationCopy}>
                  <Text style={styles.notificationText}>
                    <Text style={styles.commentAuthor}>{item.actor?.display_name ?? 'A member'} </Text>
                    {item.message}
                  </Text>
                  <Text style={styles.meta}>{formatTime(item.created_at)}</Text>
                </View>
              </View>
            ))}
            {!items.length && <Text style={styles.emptyText}>You’re all caught up. New activity will show up here.</Text>}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function CreatePostSheet({
  visible,
  communities,
  memberships,
  userId,
  onClose,
  onCreated,
}: {
  visible: boolean;
  communities: Community[];
  memberships: Set<string>;
  userId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [body, setBody] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [kind, setKind] = useState<'post' | 'short'>('post');
  const [communityId, setCommunityId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickMedia = async () => {
    setError(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow photo library access to choose an image or video.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false,
        quality: 0.85,
      });
      if (result.canceled) return;
      const selected = result.assets[0];
      setAsset(selected);
      setMediaUrl('');
      const isVideo = selected.type === 'video';
      setKind(isVideo ? 'short' : 'post');
      setMediaType(isVideo ? 'video' : 'image');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to open your photo library.');
    }
  };

  const submit = async () => {
    if (!body.trim()) {
      setError('Write a few words before you share.');
      return;
    }
    const hasVideo = asset ? asset.type === 'video' : Boolean(mediaUrl.trim()) && mediaType === 'video';
    if (kind === 'short' && !hasVideo) {
      setError('A short needs a video. Pick one from your library or paste a public video URL.');
      return;
    }
    if (mediaUrl.trim() && !/^https:\/\//i.test(mediaUrl.trim())) {
      setError('Media links must use HTTPS.');
      return;
    }
    setBusy(true);
    setError(null);
    let uploadedPath: string | null = null;
    try {
      if (asset) uploadedPath = await uploadMedia(userId, asset);
      await createPost(userId, {
        body: body.trim(),
        kind,
        media_url: (uploadedPath ?? mediaUrl.trim()) || null,
        media_type: asset ? (asset.type === 'video' ? 'video' : 'image') : mediaUrl.trim() ? mediaType : null,
        community_id: communityId,
      });
      setBody('');
      setMediaUrl('');
      setAsset(null);
      setKind('post');
      setCommunityId(null);
      onCreated();
      onClose();
    } catch (cause) {
      let message = cause instanceof Error ? cause.message : 'Unable to publish your post.';
      if (uploadedPath) {
        try {
          await removeUploadedMedia(uploadedPath);
        } catch (cleanupCause) {
          const cleanupMessage = cleanupCause instanceof Error ? cleanupCause.message : 'Media cleanup failed.';
          message = `${message} The uploaded media could not be removed: ${cleanupMessage}`;
        }
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible={visible}>
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.eyebrow}>MAKE IT A MOMENT</Text>
            <Text style={styles.sheetTitle}>{kind === 'short' ? 'Share a short' : 'Share something'}</Text>
          </View>
          <Pressable accessibilityLabel="Close composer" onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        </View>
        {error && <Text style={styles.errorText}>{error}</Text>}
        <View style={styles.modeRow}>
          {(['post', 'short'] as const).map((option) => (
            <Pressable key={option} onPress={() => { setKind(option); setMediaType(option === 'short' ? 'video' : 'image'); }} style={[styles.modeChip, kind === option && styles.modeChipSelected]}>
              <Text style={[styles.modeText, kind === option && styles.modeTextSelected]}>{option === 'post' ? 'Post' : 'Short video'}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          accessibilityLabel="Post text"
          multiline
          onChangeText={setBody}
          placeholder="A thought, a photo, a little moment..."
          placeholderTextColor={muted}
          style={[styles.commentInput, styles.bodyInput]}
          value={body}
        />
        <Pressable accessibilityRole="button" onPress={() => void pickMedia()} style={styles.pickMediaButton}>
          <Text style={styles.mediaTypeText}>{asset ? 'Choose different media' : '＋  Add a photo or video'}</Text>
        </Pressable>
        {asset && (
          <View style={styles.selectedMedia}>
            {asset.type === 'image' ? (
              <Image source={{ uri: asset.uri }} style={styles.selectedImage} contentFit="cover" />
            ) : (
              <View style={styles.selectedVideo}><Text style={styles.playIcon}>▶</Text></View>
            )}
            <Text numberOfLines={1} style={styles.selectedMediaName}>{asset.fileName ?? (asset.type === 'video' ? 'Video selected' : 'Image selected')}</Text>
          </View>
        )}
        <TextInput
          accessibilityLabel={kind === 'short' ? 'Public video URL' : 'Optional media URL'}
          autoCapitalize="none"
          keyboardType="url"
          onChangeText={(value) => { setMediaUrl(value); if (value) setAsset(null); }}
          placeholder={kind === 'short' ? 'Or paste a public video URL' : 'Or paste a public image/video URL'}
          placeholderTextColor={muted}
          style={styles.fieldInput}
          value={mediaUrl}
        />
        {kind === 'post' && !asset && mediaUrl.trim().length > 0 && (
          <Pressable onPress={() => setMediaType(mediaType === 'image' ? 'video' : 'image')} style={styles.mediaTypeToggle}>
            <Text style={styles.mediaTypeText}>Media type: {mediaType} · tap to change</Text>
          </Pressable>
        )}
        <Text style={styles.fieldLabel}>Share with a community (optional)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
          <Pressable onPress={() => setCommunityId(null)} style={[styles.modeChip, !communityId && styles.modeChipSelected]}>
            <Text style={[styles.modeText, !communityId && styles.modeTextSelected]}>Everyone</Text>
          </Pressable>
          {communities.filter((community) => memberships.has(community.id)).map((community) => (
            <Pressable key={community.id} onPress={() => setCommunityId(community.id)} style={[styles.modeChip, communityId === community.id && styles.modeChipSelected]}>
              <Text style={[styles.modeText, communityId === community.id && styles.modeTextSelected]}>{community.name}</Text>
            </Pressable>
          ))}
          {!communities.some((community) => memberships.has(community.id)) && (
            <Text style={styles.emptyText}>Join a community in Discover to share with that circle.</Text>
          )}
        </ScrollView>
        <Pressable disabled={busy} onPress={() => void submit()} style={[styles.primaryButton, busy && styles.disabled]}>
          <Text style={styles.primaryButtonText}>{busy ? 'Sharing…' : 'Share with your circle'}</Text>
        </Pressable>
      </SafeAreaView>
    </Modal>
  );
}

export default function HomeScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const [posts, setPosts] = useState<Post[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [memberships, setMemberships] = useState<Set<string>>(new Set());
  const [feed, setFeed] = useState<'For you' | 'Following'>('For you');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [commentPost, setCommentPost] = useState<Post | null>(null);
  const [shortPost, setShortPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const [nextPosts, nextCommunities, nextMemberships] = await Promise.all([
        getPosts(userId, feed === 'Following'),
        getCommunities(),
        getCommunityMemberships(userId),
      ]);
      setPosts(nextPosts);
      setCommunities(nextCommunities);
      setMemberships(nextMemberships);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load your feed.');
    }
  }, [feed, userId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(refresh).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [refresh]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const changePost = async (post: Post, field: 'liked' | 'saved') => {
    const oldValue = post[field];
    setPosts((current) => current.map((item) => item.id === post.id
      ? { ...item, [field]: !oldValue, ...(field === 'liked' ? { like_count: item.like_count + (oldValue ? -1 : 1) } : {}) }
      : item));
    try {
      if (field === 'liked') await toggleLike(userId, post.id, oldValue);
      else await togglePostSave(userId, post.id, oldValue);
    } catch (cause) {
      setPosts((current) => current.map((item) => item.id === post.id
        ? { ...item, [field]: oldValue, ...(field === 'liked' ? { like_count: item.like_count + (oldValue ? 1 : -1) } : {}) }
        : item));
      setError(cause instanceof Error ? cause.message : 'Unable to update this post.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.page}
        refreshControl={<RefreshControl onRefresh={() => void onRefresh()} refreshing={refreshing} tintColor={accent} />}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brandLockup}>
            <View style={styles.brandMark}><View style={styles.brandDotOne} /><View style={styles.brandDotTwo} /><View style={styles.brandDotThree} /></View>
            <Text style={styles.brand}>mosaic</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" onPress={() => setNotificationsOpen(true)} style={styles.bellButton}>
            <Text style={styles.bellIcon}>♧</Text>
          </Pressable>
        </View>

        <Animated.View entering={FadeInDown.duration(420)} style={styles.welcomeCard}>
          <Text style={styles.eyebrow}>A LITTLE SPACE FOR YOUR PEOPLE</Text>
          <Text style={styles.headline}>Your world,{'\n'}<Text style={styles.headlineAccent}>together.</Text></Text>
          <Text style={styles.welcomeText}>Share a moment, catch up, and find your circle.</Text>
          <Pressable onPress={() => setComposeOpen(true)} style={styles.createButton}>
            <Text style={styles.createButtonText}>＋  Share a moment</Text>
          </Pressable>
        </Animated.View>

        <View style={styles.feedHeading}>
          <View>
            <Text style={styles.eyebrow}>THE GOOD STUFF</Text>
            <Text style={styles.sectionTitle}>Your feed</Text>
          </View>
          <View style={styles.feedSwitch}>
            {(['For you', 'Following'] as const).map((option) => (
              <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: feed === option }} onPress={() => setFeed(option)} style={[styles.feedOption, feed === option && styles.feedOptionSelected]}>
                <Text style={[styles.feedOptionText, feed === option && styles.feedOptionTextSelected]}>{option}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {error && <Notice message={error} onDismiss={() => setError(null)} />}
        {loading ? <ActivityIndicator color={accent} style={styles.loader} /> : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onLike={() => void changePost(post, 'liked')}
              onSave={() => void changePost(post, 'saved')}
              onComment={() => setCommentPost(post)}
              onPlay={() => setShortPost(post)}
            />
          ))
        )}
        {!loading && !posts.length && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{feed === 'Following' ? 'Your circle is just getting started.' : 'Your feed is ready for its first moment.'}</Text>
            <Text style={styles.emptyText}>{feed === 'Following' ? 'Find people in Discover, then their updates will appear here.' : 'Share something with your people to get the conversation going.'}</Text>
            {feed === 'For you' && <Pressable onPress={() => setComposeOpen(true)} style={styles.emptyAction}><Text style={styles.emptyActionText}>Create a post</Text></Pressable>}
          </View>
        )}
        <Text style={styles.footerTagline}>ONE PLACE. ALL YOUR PEOPLE.</Text>
      </ScrollView>

      <CreatePostSheet
        communities={communities}
        memberships={memberships}
        onClose={() => setComposeOpen(false)}
        onCreated={() => void refresh()}
        userId={userId}
        visible={composeOpen}
      />
      <NotificationsSheet userId={userId} visible={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
      <CommentsSheet
        post={commentPost}
        userId={userId}
        visible={commentPost !== null}
        onClose={() => setCommentPost(null)}
        onCommented={() => {
          if (!commentPost) return;
          setPosts((current) => current.map((post) => post.id === commentPost.id
            ? { ...post, comment_count: post.comment_count + 1 }
            : post));
        }}
      />
      {shortPost && <ShortPlayer post={shortPost} onClose={() => setShortPost(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
  page: { width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 18 },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 31, height: 31, borderRadius: 11, backgroundColor: '#ECE8FA', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 1 },
  brandDotOne: { width: 5, height: 14, borderRadius: 4, backgroundColor: accent, transform: [{ rotate: '-25deg' }] },
  brandDotTwo: { width: 5, height: 18, borderRadius: 4, backgroundColor: '#A99AE7' },
  brandDotThree: { width: 5, height: 12, borderRadius: 4, backgroundColor: '#D0C8F3', transform: [{ rotate: '25deg' }] },
  brand: { color: ink, fontSize: 22, fontWeight: '800', letterSpacing: -1 },
  bellButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#ECE8FA', alignItems: 'center', justifyContent: 'center' },
  bellIcon: { color: accent, fontSize: 22 },
  welcomeCard: { padding: 21, minHeight: 230, borderRadius: 23, backgroundColor: '#EAE5FA', overflow: 'hidden' },
  eyebrow: { color: muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  headline: { color: ink, fontSize: 32, lineHeight: 34, fontWeight: '700', letterSpacing: -1.3, marginTop: 12 },
  headlineAccent: { color: accent },
  welcomeText: { color: '#666A68', fontSize: 12, marginTop: 8 },
  createButton: { alignSelf: 'flex-start', paddingHorizontal: 13, paddingVertical: 10, borderRadius: 12, backgroundColor: '#FFFFFF', marginTop: 17 },
  createButtonText: { color: accent, fontSize: 12, fontWeight: '700' },
  feedHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 26, marginBottom: 12 },
  sectionTitle: { color: ink, fontSize: 20, fontWeight: '700', letterSpacing: -0.5, marginTop: 4 },
  feedSwitch: { flexDirection: 'row', gap: 4, padding: 3, borderRadius: 12, backgroundColor: '#EDEDE8' },
  feedOption: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9 },
  feedOptionSelected: { backgroundColor: '#FFFFFF' },
  feedOptionText: { color: muted, fontSize: 10, fontWeight: '600' },
  feedOptionTextSelected: { color: ink },
  postCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB', borderRadius: 20, padding: 13, marginBottom: 13, overflow: 'hidden' },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 11 },
  avatar: { width: 41, height: 41, borderRadius: 15 },
  avatarFallback: { backgroundColor: '#ECE8FA', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: accent, fontWeight: '800' },
  byline: { flex: 1, gap: 3 },
  authorName: { color: ink, fontSize: 13, fontWeight: '700' },
  meta: { color: muted, fontSize: 10 },
  shortBadge: { color: accent, backgroundColor: '#F1EFFA', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, fontSize: 9, fontWeight: '800' },
  body: { color: '#424644', fontSize: 14, lineHeight: 21, marginBottom: 10 },
  postImage: { width: '100%', height: 250, borderRadius: 14, backgroundColor: '#E7E8E3' },
  videoTeaser: { height: 140, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#282532', marginBottom: 7 },
  playIcon: { color: '#FFFFFF', fontSize: 24 },
  videoTeaserText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginTop: 7 },
  postActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 11 },
  actionGroup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionIcon: { color: '#676B68', fontSize: 20 },
  likedIcon: { color: '#D84D67' },
  actionCount: { color: muted, fontSize: 11 },
  shareIcon: { color: '#676B68', fontSize: 18 },
  bookmarkIcon: { color: '#676B68', fontSize: 19 },
  savedIcon: { color: accent },
  notice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 10, backgroundColor: '#FFF0F1', marginBottom: 10 },
  noticeText: { flex: 1, color: '#A33B48', fontSize: 11 },
  dismiss: { color: '#A33B48', fontSize: 20, paddingHorizontal: 5 },
  loader: { padding: 30 },
  emptyCard: { alignItems: 'center', padding: 25, borderRadius: 18, borderWidth: 1, borderColor: '#EFEFEB', backgroundColor: '#FFFFFF', marginTop: 6 },
  emptyTitle: { color: ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 7 },
  emptyAction: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 11, backgroundColor: accent, marginTop: 13 },
  emptyActionText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  footerTagline: { color: '#A2A49F', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, textAlign: 'center', paddingTop: 23 },
  sheet: { flex: 1, backgroundColor: paper, paddingHorizontal: 17 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 17 },
  sheetTitle: { color: ink, fontSize: 23, fontWeight: '700', letterSpacing: -0.6, marginTop: 4 },
  closeButton: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA' },
  closeText: { color: accent, fontSize: 23, lineHeight: 26 },
  commentList: { gap: 12, paddingVertical: 10 },
  commentRow: { padding: 12, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB' },
  commentAuthor: { color: ink, fontSize: 12, fontWeight: '700' },
  commentBody: { color: '#515651', fontSize: 13, lineHeight: 18, marginTop: 4 },
  errorText: { color: '#A33B48', padding: 10, fontSize: 12, backgroundColor: '#FFF0F1', borderRadius: 9 },
  commentComposer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  commentInput: { flex: 1, minHeight: 43, color: ink, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: '#E8E9E4', backgroundColor: '#FFFFFF', fontSize: 13 },
  sendButton: { paddingHorizontal: 12, paddingVertical: 12, borderRadius: 10, backgroundColor: accent },
  sendText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  notificationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 13, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB' },
  notificationDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: accent, marginTop: 5 },
  notificationCopy: { flex: 1, gap: 5 },
  notificationText: { color: '#555A56', fontSize: 12, lineHeight: 17 },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 12 },
  modeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: '#ECECE7' },
  modeChipSelected: { backgroundColor: ink },
  modeText: { color: '#727679', fontSize: 11, fontWeight: '600' },
  modeTextSelected: { color: '#FFFFFF' },
  bodyInput: { minHeight: 126, textAlignVertical: 'top', paddingTop: 12, marginBottom: 10 },
  fieldInput: { minHeight: 46, color: ink, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: '#E8E9E4', backgroundColor: '#FFFFFF', fontSize: 12, marginBottom: 13 },
  pickMediaButton: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 9, backgroundColor: '#F1EFFA', marginBottom: 10 },
  selectedMedia: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 12 },
  selectedImage: { width: 52, height: 52, borderRadius: 9, backgroundColor: '#E7E8E3' },
  selectedVideo: { width: 52, height: 52, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#51467E' },
  selectedMediaName: { flex: 1, color: ink, fontSize: 11 },
  mediaTypeToggle: { alignSelf: 'flex-start', padding: 8, backgroundColor: '#F1EFFA', borderRadius: 8, marginTop: -7, marginBottom: 12 },
  mediaTypeText: { color: accent, fontSize: 10, fontWeight: '600' },
  fieldLabel: { color: '#676B68', fontSize: 11, fontWeight: '700', marginBottom: 9 },
  primaryButton: { minHeight: 48, borderRadius: 13, justifyContent: 'center', alignItems: 'center', backgroundColor: accent, marginTop: 6 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
