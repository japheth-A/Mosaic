import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/auth-context';
import {
  getFriendRequests,
  getMyProfile,
  getNotifications,
  getProfileCounts,
  getSavedItems,
  markNotificationsRead,
  removeUploadedMedia,
  requestFriend,
  toggleCommunitySave,
  togglePostSave,
  toggleProfileSave,
  uploadMedia,
  updateMyProfile,
} from '@/lib/data';
import type { NotificationItem, Profile, SavedContent } from '@/lib/types';

const ink = '#202326';
const muted = '#898D91';
const paper = '#F7F7F3';
const accent = '#7158D9';

function EditProfileSheet({
  visible,
  profile,
  onClose,
  onSaved,
}: {
  visible: boolean;
  profile: Profile;
  onClose: () => void;
  onSaved: (profile: Profile) => void;
}) {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const [name, setName] = useState(profile.display_name);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [location, setLocation] = useState(profile.location);
  const [interests, setInterests] = useState(profile.interests.join(', '));
  const [avatarAsset, setAvatarAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!name.trim() || handle.trim().length < 3) {
      setError('Add your name and a handle with at least 3 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    let uploadedPath: string | null = null;
    try {
      if (avatarAsset) uploadedPath = await uploadMedia(userId, avatarAsset);
      const fields = {
        display_name: name.trim(),
        handle: handle.trim().replace(/^@/, '').toLowerCase(),
        bio: bio.trim(),
        location: location.trim(),
        interests: interests.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean).slice(0, 12),
        is_private: profile.is_private,
        notifications_enabled: profile.notifications_enabled,
        ...(uploadedPath ? { avatar_url: uploadedPath } : {}),
      };
      const updated = await updateMyProfile(userId, fields);
      onSaved(updated);
      onClose();
    } catch (cause) {
      let message = cause instanceof Error ? cause.message : 'Unable to save your profile.';
      if (uploadedPath) {
        try {
          await removeUploadedMedia(uploadedPath);
        } catch (cleanupCause) {
          const cleanupMessage = cleanupCause instanceof Error ? cleanupCause.message : 'Media cleanup failed.';
          message = `${message} The uploaded avatar could not be removed: ${cleanupMessage}`;
        }
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const chooseAvatar = async () => {
    setError(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow photo library access to choose a profile photo.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) setAvatarAsset(result.assets[0]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to open your photo library.');
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible={visible}>
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <View style={styles.sheetHeader}>
          <View><Text style={styles.eyebrow}>MAKE IT YOURS</Text><Text style={styles.sheetTitle}>Edit profile</Text></View>
          <Pressable accessibilityLabel="Close profile editor" onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
        <ScrollView keyboardShouldPersistTaps="handled">
          <Pressable accessibilityRole="button" onPress={() => void chooseAvatar()} style={styles.avatarPicker}>
            {avatarAsset ? (
              <Image source={{ uri: avatarAsset.uri }} style={styles.avatarPreview} contentFit="cover" />
            ) : profile.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarPreview} contentFit="cover" />
            ) : (
              <View style={[styles.avatarPreview, styles.avatarFallback]}><Text style={styles.avatarInitial}>{name.slice(0, 1).toUpperCase()}</Text></View>
            )}
            <Text style={styles.avatarPickerText}>Change profile photo</Text>
          </Pressable>
          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput autoCapitalize="words" onChangeText={setName} placeholder="Your name" style={styles.input} value={name} />
          <Text style={styles.fieldLabel}>Handle</Text>
          <TextInput autoCapitalize="none" onChangeText={setHandle} placeholder="yourhandle" style={styles.input} value={handle} />
          <Text style={styles.fieldLabel}>Bio</Text>
          <TextInput multiline onChangeText={setBio} placeholder="A little about you" style={[styles.input, styles.bioInput]} value={bio} />
          <Text style={styles.fieldLabel}>Location</Text>
          <TextInput onChangeText={setLocation} placeholder="City, region" style={styles.input} value={location} />
          <Text style={styles.fieldLabel}>Interests</Text>
          <TextInput onChangeText={setInterests} placeholder="Coffee, hiking, ceramics" style={styles.input} value={interests} />
          <Text style={styles.hint}>Add a few comma-separated interests to improve your recommendations.</Text>
          <Pressable disabled={busy} onPress={() => void save()} style={[styles.primaryButton, busy && styles.disabled]}>
            <Text style={styles.primaryButtonText}>{busy ? 'Saving…' : 'Save changes'}</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function SavedItemsSheet({ userId, visible, onClose }: { userId: string; visible: boolean; onClose: () => void }) {
  const [items, setItems] = useState<SavedContent>({ posts: [], communities: [], profiles: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const nextItems = await getSavedItems(userId);
      setItems(nextItems);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load saved items.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { if (visible) void Promise.resolve().then(refresh); }, [refresh, visible]);

  const remove = async (type: 'post' | 'community' | 'profile', id: string) => {
    try {
      if (type === 'post') await togglePostSave(userId, id, true);
      else if (type === 'community') await toggleCommunitySave(userId, id, true);
      else await toggleProfileSave(userId, id, true);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to remove the saved item.');
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible={visible}>
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <View style={styles.sheetHeader}>
          <View><Text style={styles.eyebrow}>YOUR COLLECTION</Text><Text style={styles.sheetTitle}>Saved items</Text></View>
          <Pressable accessibilityLabel="Close saved items" onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
        {loading ? <ActivityIndicator color={accent} style={styles.loader} /> : (
          <ScrollView contentContainerStyle={styles.savedList}>
            {!!items.posts.length && <Text style={styles.sectionLabel}>Posts & shorts</Text>}
            {items.posts.map((post) => (
              <View key={post.id} style={styles.savedRow}>
                <View style={styles.savedCopy}><Text style={styles.savedTitle}>{post.kind === 'short' ? 'Short video' : 'Post'} · {post.author.display_name}</Text><Text numberOfLines={2} style={styles.savedDetail}>{post.body}</Text></View>
                <Pressable accessibilityLabel="Remove saved post" onPress={() => void remove('post', post.id)}><Text style={styles.removeIcon}>×</Text></Pressable>
              </View>
            ))}
            {!!items.communities.length && <Text style={styles.sectionLabel}>Communities</Text>}
            {items.communities.map((community) => (
              <View key={community.id} style={styles.savedRow}>
                <View style={styles.savedCopy}><Text style={styles.savedTitle}>{community.name}</Text><Text numberOfLines={2} style={styles.savedDetail}>{community.description}</Text></View>
                <Pressable accessibilityLabel="Remove saved community" onPress={() => void remove('community', community.id)}><Text style={styles.removeIcon}>×</Text></Pressable>
              </View>
            ))}
            {!!items.profiles.length && <Text style={styles.sectionLabel}>People</Text>}
            {items.profiles.map((person) => (
              <View key={person.id} style={styles.savedRow}>
                <View style={styles.savedCopy}><Text style={styles.savedTitle}>{person.display_name} · @{person.handle}</Text><Text numberOfLines={2} style={styles.savedDetail}>{person.bio}</Text></View>
                <Pressable accessibilityLabel="Remove saved profile" onPress={() => void remove('profile', person.id)}><Text style={styles.removeIcon}>×</Text></Pressable>
              </View>
            ))}
            {!items.posts.length && !items.communities.length && !items.profiles.length && <Text style={styles.emptyText}>Save posts, circles, and people to keep them close.</Text>}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function RequestsSheet({ userId, visible, onClose }: { userId: string; visible: boolean; onClose: () => void }) {
  const [requests, setRequests] = useState<Awaited<ReturnType<typeof getFriendRequests>>>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const nextRequests = await getFriendRequests(userId);
      setRequests(nextRequests);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load friend requests.');
    }
  }, [userId]);

  useEffect(() => { if (visible) void Promise.resolve().then(refresh); }, [refresh, visible]);

  const accept = async (requesterId: string) => {
    try {
      await requestFriend(userId, requesterId, 'incoming');
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to accept this request.');
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible={visible}>
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <View style={styles.sheetHeader}>
          <View><Text style={styles.eyebrow}>NEW CONNECTIONS</Text><Text style={styles.sheetTitle}>Friend requests</Text></View>
          <Pressable accessibilityLabel="Close friend requests" onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
        <ScrollView contentContainerStyle={styles.savedList}>
          {requests.map((request) => (
            <Animated.View entering={FadeInDown.duration(250)} key={request.requester_id} style={styles.requestRow}>
              <View style={styles.savedCopy}><Text style={styles.savedTitle}>{request.requester.display_name}</Text><Text style={styles.savedDetail}>@{request.requester.handle} wants to connect</Text></View>
              <Pressable onPress={() => void accept(request.requester_id)} style={styles.acceptButton}><Text style={styles.acceptText}>Accept</Text></Pressable>
            </Animated.View>
          ))}
          {!requests.length && !error && <Text style={styles.emptyText}>No new requests. Your connections will show here.</Text>}
        </ScrollView>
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
          <View><Text style={styles.eyebrow}>YOUR PEOPLE</Text><Text style={styles.sheetTitle}>Notifications</Text></View>
          <Pressable accessibilityLabel="Close notifications" onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
        <ScrollView contentContainerStyle={styles.savedList}>
          {items.map((item) => (
            <View key={item.id} style={styles.requestRow}>
              <View style={styles.savedCopy}>
                <Text style={styles.savedTitle}>{item.actor?.display_name ?? 'A member'} {item.message}</Text>
                <Text style={styles.savedDetail}>{new Date(item.created_at).toLocaleString()}</Text>
              </View>
              {!item.is_read && <View style={styles.unreadDot} />}
            </View>
          ))}
          {!items.length && !error && <Text style={styles.emptyText}>You’re all caught up. New activity will show here.</Text>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function editableFields(profile: Profile, changes: Partial<Pick<Profile, 'is_private' | 'notifications_enabled'>>) {
  return {
    display_name: profile.display_name,
    handle: profile.handle,
    bio: profile.bio,
    location: profile.location,
    interests: profile.interests,
    is_private: changes.is_private ?? profile.is_private,
    notifications_enabled: changes.notifications_enabled ?? profile.notifications_enabled,
  };
}

export default function ProfileScreen() {
  const { session, signOut } = useAuth();
  const userId = session?.user.id ?? '';
  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState({ posts: 0, friends: 0, circles: 0 });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editSession, setEditSession] = useState(0);
  const [savedOpen, setSavedOpen] = useState(false);
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const [nextProfile, nextCounts] = await Promise.all([getMyProfile(userId), getProfileCounts(userId)]);
      setProfile(nextProfile);
      setCounts(nextCounts);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load your profile.');
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(refresh).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const openEditor = () => {
    setEditSession((current) => current + 1);
    setEditing(true);
  };

  const updatePreference = async (field: 'is_private' | 'notifications_enabled', value: boolean) => {
    if (!profile) return;
    const previous = profile;
    const next = { ...profile, [field]: value };
    setProfile(next);
    try {
      const saved = await updateMyProfile(userId, editableFields(profile, { [field]: value }));
      setProfile(saved);
    } catch (cause) {
      setProfile(previous);
      setError(cause instanceof Error ? cause.message : 'Unable to update this preference.');
    }
  };

  const invite = async () => {
    try {
      await Share.share({ message: 'I’d love to see you on Mosaic — a little space for our people.' });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to share an invite.');
    }
  };

  const logout = async () => {
    try {
      await signOut();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign out.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View><Text style={styles.eyebrow}>YOUR SPACE</Text><Text style={styles.title}>Profile</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={openEditor} style={styles.settingsButton}><Text style={styles.settingsIcon}>✎</Text></Pressable>
        </View>

        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {loading || !profile ? <ActivityIndicator color={accent} style={styles.loader} /> : (
          <>
            <Animated.View entering={FadeInDown.duration(400)} style={styles.profileCard}>
              <View style={styles.avatarRing}>
                {profile.avatar_url ? <Image source={{ uri: profile.avatar_url }} style={styles.avatar} contentFit="cover" /> : <View style={[styles.avatar, styles.avatarFallback]}><Text style={styles.avatarInitial}>{profile.display_name.slice(0, 1).toUpperCase()}</Text></View>}
              </View>
              <Text style={styles.profileName}>{profile.display_name}</Text>
              <Text style={styles.profileHandle}>@{profile.handle}{profile.location ? ` · ${profile.location}` : ''}</Text>
              {session?.user.email && <Text style={styles.verifiedEmail}>✓  {session.user.email} verified</Text>}
              <Text style={styles.profileBio}>{profile.bio || 'Tell your circle a little about you.'}</Text>
              <View style={styles.stats}>
                <View style={styles.stat}><Text style={styles.statValue}>{counts.posts}</Text><Text style={styles.statLabel}>Posts</Text></View>
                <View style={styles.statDivider} />
                <View style={styles.stat}><Text style={styles.statValue}>{counts.friends}</Text><Text style={styles.statLabel}>Friends</Text></View>
                <View style={styles.statDivider} />
                <View style={styles.stat}><Text style={styles.statValue}>{counts.circles}</Text><Text style={styles.statLabel}>Circles</Text></View>
              </View>
              <Pressable accessibilityRole="button" onPress={openEditor} style={styles.editButton}><Text style={styles.editButtonText}>Edit profile</Text></Pressable>
            </Animated.View>

            <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Quick menu</Text></View>
            <View style={styles.menuCard}>
              <MenuRow icon="♡" title="Saved items" detail="Posts, people, and communities" onPress={() => setSavedOpen(true)} />
              <MenuRow icon="＋" title="Friend requests" detail="Meet people who want to connect" onPress={() => setRequestsOpen(true)} />
              <MenuRow icon="◉" title="Notifications" detail="Likes, comments, and friend activity" onPress={() => setNotificationsOpen(true)} />
              <MenuRow icon="↗" title="Invite friends" detail="Grow your little world" last onPress={() => void invite()} />
            </View>

            <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Preferences</Text></View>
            <View style={styles.preferenceCard}>
              <View style={styles.preferenceRow}>
                <View style={styles.preferenceCopy}><Text style={styles.preferenceTitle}>Notifications</Text><Text style={styles.preferenceDetail}>In-app updates for new activity</Text></View>
                <Switch value={profile.notifications_enabled} onValueChange={(value) => void updatePreference('notifications_enabled', value)} trackColor={{ false: '#D8D8D3', true: '#A99AE7' }} thumbColor={profile.notifications_enabled ? accent : '#F7F7F3'} />
              </View>
              <View style={styles.preferenceRow}>
                <View style={styles.preferenceCopy}><Text style={styles.preferenceTitle}>Private profile</Text><Text style={styles.preferenceDetail}>Only friends can see your posts</Text></View>
                <Switch value={profile.is_private} onValueChange={(value) => void updatePreference('is_private', value)} trackColor={{ false: '#D8D8D3', true: '#A99AE7' }} thumbColor={profile.is_private ? accent : '#F7F7F3'} />
              </View>
            </View>

            <Pressable accessibilityRole="button" onPress={() => void logout()} style={styles.signOutButton}><Text style={styles.signOutText}>Sign out</Text></Pressable>
          </>
        )}
      </ScrollView>

      {profile && <EditProfileSheet key={editSession} profile={profile} visible={editing} onClose={() => setEditing(false)} onSaved={setProfile} />}
      <SavedItemsSheet userId={userId} visible={savedOpen} onClose={() => setSavedOpen(false)} />
      <RequestsSheet userId={userId} visible={requestsOpen} onClose={() => setRequestsOpen(false)} />
      <NotificationsSheet userId={userId} visible={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    </SafeAreaView>
  );
}

function MenuRow({ icon, title, detail, last, onPress }: { icon: string; title: string; detail: string; last?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.menuRow, last && styles.menuRowLast]}>
      <View style={styles.menuIconWrap}><Text style={styles.menuIcon}>{icon}</Text></View>
      <View style={styles.menuCopy}><Text style={styles.menuTitle}>{title}</Text><Text style={styles.menuDetail}>{detail}</Text></View>
      <Text style={styles.menuArrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
  page: { flex: 1, backgroundColor: paper },
  content: { width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: Platform.OS === 'web' ? 100 : 35 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 19 },
  eyebrow: { color: muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: ink, fontSize: 30, fontWeight: '700', letterSpacing: -1, marginTop: 6 },
  settingsButton: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA' },
  settingsIcon: { color: accent, fontSize: 19 },
  profileCard: { alignItems: 'center', borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB', paddingVertical: 22, paddingHorizontal: 16, marginBottom: 25 },
  avatarRing: { width: 82, height: 82, borderRadius: 41, padding: 4, backgroundColor: '#ECE8FA' },
  avatar: { width: 74, height: 74, borderRadius: 37 },
  avatarFallback: { backgroundColor: '#F1EFFA', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: accent, fontSize: 27, fontWeight: '700' },
  profileName: { color: ink, fontSize: 21, fontWeight: '700', marginTop: 12 },
  profileHandle: { color: muted, fontSize: 12, marginTop: 4 },
  verifiedEmail: { color: '#467C57', fontSize: 10, fontWeight: '600', marginTop: 7 },
  profileBio: { color: '#666A68', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, maxWidth: 330 },
  stats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: 18 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: ink, fontSize: 16, fontWeight: '700' },
  statLabel: { color: muted, fontSize: 10, marginTop: 3 },
  statDivider: { width: 1, height: 28, backgroundColor: '#ECECE7' },
  editButton: { marginTop: 18, backgroundColor: accent, borderRadius: 11, paddingHorizontal: 18, paddingVertical: 9 },
  editButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sectionHeading: { marginBottom: 12, marginTop: 4 },
  sectionTitle: { color: ink, fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  menuCard: { backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1, borderColor: '#EFEFEB', paddingHorizontal: 12, marginBottom: 25 },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F1EE' },
  menuRowLast: { borderBottomWidth: 0 },
  menuIconWrap: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1EFFA' },
  menuIcon: { color: accent, fontSize: 16 },
  menuCopy: { flex: 1, marginLeft: 11 },
  menuTitle: { color: ink, fontSize: 14, fontWeight: '700' },
  menuDetail: { color: muted, fontSize: 10, marginTop: 3 },
  menuArrow: { color: '#A7A9A5', fontSize: 24 },
  preferenceCard: { backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1, borderColor: '#EFEFEB', paddingHorizontal: 12 },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#F1F1EE' },
  preferenceCopy: { flex: 1 },
  preferenceTitle: { color: ink, fontSize: 14, fontWeight: '700' },
  preferenceDetail: { color: muted, fontSize: 10, marginTop: 3 },
  signOutButton: { alignItems: 'center', marginTop: 18, borderRadius: 12, borderWidth: 1, borderColor: '#E7DADA', backgroundColor: '#FFF8F8', paddingVertical: 12 },
  signOutText: { color: '#A04C4C', fontSize: 13, fontWeight: '700' },
  sheet: { flex: 1, backgroundColor: paper, paddingHorizontal: 17 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 17 },
  sheetTitle: { color: ink, fontSize: 23, fontWeight: '700', letterSpacing: -0.6, marginTop: 4 },
  closeButton: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA' },
  closeText: { color: accent, fontSize: 23, lineHeight: 26 },
  input: { minHeight: 47, color: ink, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: '#E8E9E4', backgroundColor: '#FFFFFF', fontSize: 13, marginBottom: 13 },
  avatarPicker: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  avatarPreview: { width: 58, height: 58, borderRadius: 20, backgroundColor: '#E7E3F8' },
  avatarPickerText: { color: accent, fontSize: 12, fontWeight: '700' },
  bioInput: { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 },
  fieldLabel: { color: '#676B68', fontSize: 11, fontWeight: '700', marginBottom: 7 },
  hint: { color: muted, fontSize: 10, lineHeight: 15, marginTop: -4, marginBottom: 13 },
  primaryButton: { minHeight: 47, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: accent, marginBottom: 20 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  error: { color: '#A33B48', backgroundColor: '#FFF0F1', padding: 10, borderRadius: 9, fontSize: 11, marginBottom: 10 },
  savedList: { gap: 9, paddingBottom: 25 },
  sectionLabel: { color: muted, fontSize: 10, fontWeight: '800', letterSpacing: 1, paddingTop: 12, paddingBottom: 4 },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB' },
  savedCopy: { flex: 1 },
  savedTitle: { color: ink, fontSize: 12, fontWeight: '700' },
  savedDetail: { color: muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  removeIcon: { color: '#A04C4C', fontSize: 22, paddingHorizontal: 5 },
  emptyText: { color: muted, fontSize: 12, lineHeight: 18, textAlign: 'center', padding: 20 },
  loader: { padding: 30 },
  requestRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB' },
  acceptButton: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10, backgroundColor: accent },
  acceptText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: accent },
});
