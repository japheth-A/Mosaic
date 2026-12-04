import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import ShortPlayer from '@/components/short-player';
import { useAuth } from '@/contexts/auth-context';
import {
  getCommunities,
  getCommunityMemberships,
  getMyProfile,
  getPosts,
  getProfiles,
  getSavedItems,
  requestFriend,
  setCommunityMembership,
  toggleCommunitySave,
  toggleProfileSave,
} from '@/lib/data';
import type { Community, Post, Profile } from '@/lib/types';

const ink = '#202326';
const muted = '#898D91';
const paper = '#F7F7F3';
const accent = '#7158D9';
const categories = ['For you', 'People', 'Communities', 'Shorts'] as const;
type Category = (typeof categories)[number];
type SuggestedPerson = { profile: Profile; friendship: 'accepted' | 'outgoing' | 'incoming' | null };

function CommunitySheet({
  community,
  visible,
  isMember,
  isSaved,
  onClose,
  onMembership,
  onSave,
  posts,
  postsLoading,
}: {
  community: Community | null;
  visible: boolean;
  isMember: boolean;
  isSaved: boolean;
  onClose: () => void;
  onMembership: () => void;
  onSave: () => void;
  posts: Post[];
  postsLoading: boolean;
}) {
  if (!community) return null;
  return (
    <Modal animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet" visible={visible}>
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.sheetContent}>
          <Pressable accessibilityLabel="Close community details" onPress={onClose} style={styles.sheetClose}>
            <Text style={styles.sheetCloseText}>×</Text>
          </Pressable>
          {community.image_url ? (
            <Image source={{ uri: community.image_url }} style={styles.detailImage} contentFit="cover" />
          ) : null}
          <Text style={styles.eyebrow}>A MOSAIC COMMUNITY</Text>
          <Text style={styles.detailTitle}>{community.name}</Text>
          <Text style={styles.detailDescription}>{community.description}</Text>
          <Text style={styles.memberCount}>{community.member_count ?? 0} members · {community.tags.join(' · ')}</Text>
          <View style={styles.detailActions}>
            <Pressable onPress={onMembership} style={styles.joinButton}>
              <Text style={styles.joinText}>{isMember ? 'Leave community' : 'Join community'}</Text>
            </Pressable>
            <Pressable accessibilityLabel={isSaved ? 'Remove saved community' : 'Save community'} onPress={onSave} style={styles.saveCircle}>
              <Text style={[styles.saveIcon, isSaved && styles.activeSave]}>{isSaved ? '▣' : '▢'}</Text>
            </Pressable>
          </View>
          <View style={styles.communityPosts}>
            <Text style={styles.communityNoteTitle}>Latest in this circle</Text>
            {postsLoading ? <ActivityIndicator color={accent} style={styles.postsLoader} /> : posts.length ? posts.slice(0, 4).map((post) => (
              <View key={post.id} style={styles.communityPost}>
                <Text style={styles.communityPostAuthor}>{post.author.display_name}</Text>
                <Text numberOfLines={3} style={styles.communityPostBody}>{post.body}</Text>
              </View>
            )) : (
              <Text style={styles.communityNoteText}>{isMember ? 'No posts here yet. Share the first moment from Home.' : 'Join this circle to see and share its posts.'}</Text>
            )}
          </View>
          <View style={styles.communityNote}>
            <Text style={styles.communityNoteTitle}>Start with a little hello</Text>
            <Text style={styles.communityNoteText}>Join to find members in Discover and share a post with this circle.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

export default function ExploreScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const [category, setCategory] = useState<Category>('For you');
  const [search, setSearch] = useState('');
  const [communities, setCommunities] = useState<Community[]>([]);
  const [people, setPeople] = useState<SuggestedPerson[]>([]);
  const [shorts, setShorts] = useState<Post[]>([]);
  const [memberships, setMemberships] = useState<Set<string>>(new Set());
  const [savedCommunityIds, setSavedCommunityIds] = useState<Set<string>>(new Set());
  const [savedProfileIds, setSavedProfileIds] = useState<Set<string>>(new Set());
  const [myInterests, setMyInterests] = useState<string[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<Community | null>(null);
  const [communityPosts, setCommunityPosts] = useState<Post[]>([]);
  const [communityPostsLoading, setCommunityPostsLoading] = useState(false);
  const [selectedShort, setSelectedShort] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const [nextCommunities, nextPeople, nextShorts, nextMemberships, saved, profile] = await Promise.all([
        getCommunities(),
        getProfiles(userId),
        getPosts(userId, false, 'short'),
        getCommunityMemberships(userId),
        getSavedItems(userId),
        getMyProfile(userId),
      ]);
      const sortedPeople = nextPeople.sort((left, right) => {
        const sharedTags = (person: SuggestedPerson) =>
          person.profile.interests.filter((interest) => profile.interests.includes(interest)).length;
        return sharedTags(right) - sharedTags(left);
      });
      setCommunities(nextCommunities);
      setPeople(sortedPeople);
      setShorts(nextShorts);
      setMemberships(nextMemberships);
      setSavedCommunityIds(new Set(saved.communities.map((community) => community.id)));
      setSavedProfileIds(new Set(saved.profiles.map((person) => person.id)));
      setMyInterests(profile.interests);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load Discover right now.');
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(refresh).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (!selectedCommunity || !userId) return;
    let active = true;
    void Promise.resolve().then(() => getPosts(userId, false, undefined, selectedCommunity.id))
      .then((rows) => { if (active) setCommunityPosts(rows); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load this community’s posts.');
      })
      .finally(() => { if (active) setCommunityPostsLoading(false); });
    return () => { active = false; };
  }, [selectedCommunity, userId]);

  const openCommunity = (community: Community) => {
    setCommunityPosts([]);
    setCommunityPostsLoading(true);
    setSelectedCommunity(community);
  };

  const query = search.trim().toLocaleLowerCase();
  const filteredCommunities = useMemo(
    () => communities.filter((community) =>
      `${community.name} ${community.description} ${community.tags.join(' ')}`.toLocaleLowerCase().includes(query),
    ),
    [communities, query],
  );
  const filteredPeople = useMemo(
    () => people.filter(({ profile }) =>
      `${profile.display_name} ${profile.handle} ${profile.bio} ${profile.interests.join(' ')}`.toLocaleLowerCase().includes(query),
    ),
    [people, query],
  );
  const filteredShorts = useMemo(
    () => shorts.filter((post) =>
      `${post.body} ${post.author.display_name} ${post.author.handle}`.toLocaleLowerCase().includes(query),
    ),
    [shorts, query],
  );

  const updateMembership = async (community: Community) => {
    const isMember = memberships.has(community.id);
    setMemberships((current) => {
      const next = new Set(current);
      if (isMember) next.delete(community.id);
      else next.add(community.id);
      return next;
    });
    try {
      await setCommunityMembership(userId, community.id, isMember);
      await refresh();
      setSelectedCommunity((current) => current ? { ...current, member_count: (current.member_count ?? 0) + (isMember ? -1 : 1) } : current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update community membership.');
      await refresh();
    }
  };

  const updateCommunitySave = async (community: Community) => {
    const isSaved = savedCommunityIds.has(community.id);
    setSavedCommunityIds((current) => {
      const next = new Set(current);
      if (isSaved) next.delete(community.id);
      else next.add(community.id);
      return next;
    });
    try {
      await toggleCommunitySave(userId, community.id, isSaved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save this community.');
      await refresh();
    }
  };

  const updateFriend = async (person: SuggestedPerson) => {
    try {
      await requestFriend(userId, person.profile.id, person.friendship);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update this connection.');
    }
  };

  const updateProfileSave = async (person: SuggestedPerson) => {
    const isSaved = savedProfileIds.has(person.profile.id);
    setSavedProfileIds((current) => {
      const next = new Set(current);
      if (isSaved) next.delete(person.profile.id);
      else next.add(person.profile.id);
      return next;
    });
    try {
      await toggleProfileSave(userId, person.profile.id, isSaved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save this profile.');
      await refresh();
    }
  };

  const showCommunities = category === 'For you' || category === 'Communities';
  const showPeople = category === 'For you' || category === 'People';
  const showShorts = category === 'For you' || category === 'Shorts';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>A BIGGER LITTLE WORLD</Text>
            <Text style={styles.title}>Find your people.</Text>
          </View>
          <View style={styles.sparkle}><Text style={styles.sparkleText}>✦</Text></View>
        </View>

        <View style={styles.search}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            accessibilityLabel="Search people and communities"
            onChangeText={setSearch}
            placeholder="People, places, little things..."
            placeholderTextColor={muted}
            style={styles.searchInput}
            value={search}
          />
          {search.length > 0 && <Pressable accessibilityLabel="Clear search" onPress={() => setSearch('')}><Text style={styles.clearSearch}>×</Text></Pressable>}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {categories.map((item) => (
            <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: category === item }} onPress={() => setCategory(item)} style={[styles.categoryChip, category === item && styles.categoryChipActive]}>
              <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {error && <View style={styles.errorBanner}><Text style={styles.errorText}>{error}</Text></View>}
        {loading ? <ActivityIndicator color={accent} style={styles.loader} /> : (
          <>
            {showCommunities && (
              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <View><Text style={styles.eyebrow}>GATHER AROUND</Text><Text style={styles.sectionTitle}>Circles to join</Text></View>
                  <Text style={styles.sectionHint}>Made for sharing</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.communityList}>
                  {filteredCommunities.map((community) => (
                    <Pressable key={community.id} onPress={() => openCommunity(community)} style={({ pressed }) => [styles.communityCard, pressed && styles.pressed]}>
                      {community.image_url ? <Image source={{ uri: community.image_url }} style={styles.communityImage} contentFit="cover" /> : null}
                      <View style={styles.imageShade} />
                      <View style={styles.communityBadge}><Text style={styles.communityBadgeText}>✦  COMMUNITY</Text></View>
                      <View style={styles.communityInfo}>
                        <Text numberOfLines={1} style={styles.communityName}>{community.name}</Text>
                        <Text numberOfLines={2} style={styles.communityDetail}>{community.description}</Text>
                        <Text style={styles.memberCount}>{community.member_count ?? 0} members · {memberships.has(community.id) ? 'Joined' : 'Open to join'}</Text>
                      </View>
                    </Pressable>
                  ))}
                  {!filteredCommunities.length && <Text style={styles.emptyText}>No circles match that search yet.</Text>}
                </ScrollView>
              </View>
            )}

            {showPeople && (
              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <View><Text style={styles.eyebrow}>GOOD PEOPLE, GOOD ENERGY</Text><Text style={styles.sectionTitle}>People you might like</Text></View>
                </View>
                {!!myInterests.length && <Text style={styles.recommendationNote}>Suggested using your shared interests: {myInterests.slice(0, 3).join(', ')}</Text>}
                <View style={styles.peopleCard}>
                  {filteredPeople.map((person, index) => {
                    const profile = person.profile;
                    const friendshipLabel = person.friendship === 'accepted' ? 'Friends' : person.friendship === 'outgoing' ? 'Requested' : person.friendship === 'incoming' ? 'Accept' : 'Add friend';
                    return (
                      <Animated.View entering={FadeInDown.duration(300).delay(Math.min(index * 35, 210))} key={profile.id} style={[styles.personRow, index === filteredPeople.length - 1 && styles.lastRow]}>
                        {profile.avatar_url ? <Image source={{ uri: profile.avatar_url }} style={styles.personAvatar} contentFit="cover" /> : <View style={[styles.personAvatar, styles.avatarFallback]}><Text style={styles.avatarInitial}>{profile.display_name.slice(0, 1).toUpperCase()}</Text></View>}
                        <View style={styles.personCopy}>
                          <Text numberOfLines={1} style={styles.personName}>{profile.display_name}</Text>
                          <Text numberOfLines={1} style={styles.personDetail}>@{profile.handle}{profile.bio ? ` · ${profile.bio}` : ''}</Text>
                          {profile.interests.length > 0 && <Text numberOfLines={1} style={styles.personInterests}>{profile.interests.slice(0, 3).join(' · ')}</Text>}
                        </View>
                        <Pressable accessibilityLabel={savedProfileIds.has(profile.id) ? 'Unsave profile' : 'Save profile'} onPress={() => void updateProfileSave(person)} style={styles.saveMini}>
                          <Text style={[styles.saveMiniText, savedProfileIds.has(profile.id) && styles.activeSave]}>{savedProfileIds.has(profile.id) ? '▣' : '▢'}</Text>
                        </Pressable>
                        <Pressable onPress={() => void updateFriend(person)} style={[styles.followButton, person.friendship === 'accepted' && styles.followingButton, person.friendship === 'incoming' && styles.followButtonIncoming]}>
                          <Text numberOfLines={1} style={[styles.followText, person.friendship === 'accepted' && styles.followingText]}>{friendshipLabel}</Text>
                        </Pressable>
                      </Animated.View>
                    );
                  })}
                  {!filteredPeople.length && <Text style={styles.emptyText}>No people match this search yet.</Text>}
                </View>
              </View>
            )}

            {showShorts && (
              <View style={styles.section}>
                <View style={styles.sectionHeading}>
                  <View><Text style={styles.eyebrow}>A QUICK LITTLE PAUSE</Text><Text style={styles.sectionTitle}>Shorts</Text></View>
                  <Text style={styles.sectionHint}>Short videos from your people</Text>
                </View>
                <View style={styles.shortsList}>
                  {filteredShorts.map((short) => (
                    <Animated.View entering={FadeInDown.duration(300)} key={short.id} style={styles.shortCard}>
                      <Pressable onPress={() => setSelectedShort(short)} style={styles.shortPreview}>
                        <Text style={styles.shortPlay}>▶</Text>
                      </Pressable>
                      <View style={styles.shortCopy}>
                        <Text style={styles.shortAuthor}>{short.author.display_name}</Text>
                        <Text numberOfLines={2} style={styles.shortBody}>{short.body}</Text>
                        <Pressable onPress={() => setSelectedShort(short)}><Text style={styles.watchText}>Watch short  ↗</Text></Pressable>
                      </View>
                    </Animated.View>
                  ))}
                  {!filteredShorts.length && <Text style={styles.emptyText}>No shorts yet. Share a video from Home to start the loop.</Text>}
                </View>
              </View>
            )}
          </>
        )}
        <View style={styles.bottomNote}><Text style={styles.bottomNoteIcon}>✦</Text><Text style={styles.bottomNoteText}>The best connections start with something in common.</Text></View>
      </ScrollView>

      <CommunitySheet
        community={selectedCommunity}
        isMember={selectedCommunity ? memberships.has(selectedCommunity.id) : false}
        isSaved={selectedCommunity ? savedCommunityIds.has(selectedCommunity.id) : false}
        onClose={() => setSelectedCommunity(null)}
        onMembership={() => selectedCommunity && void updateMembership(selectedCommunity)}
        onSave={() => selectedCommunity && void updateCommunitySave(selectedCommunity)}
        posts={communityPosts}
        postsLoading={communityPostsLoading}
        visible={selectedCommunity !== null}
      />
      {selectedShort && <ShortPlayer post={selectedShort} onClose={() => setSelectedShort(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
  content: { width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: Platform.OS === 'web' ? 100 : 35 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 19 },
  eyebrow: { color: muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: ink, fontSize: 29, fontWeight: '700', letterSpacing: -1, marginTop: 6 },
  sparkle: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA' },
  sparkleText: { color: accent, fontSize: 22 },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEFEA', borderRadius: 15 },
  searchIcon: { color: muted, fontSize: 25, lineHeight: 28 },
  searchInput: { flex: 1, color: ink, paddingVertical: 0, fontSize: 14 },
  clearSearch: { color: muted, fontSize: 23, paddingHorizontal: 2 },
  categories: { gap: 8, paddingTop: 13, paddingBottom: 25 },
  categoryChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#ECECE7' },
  categoryChipActive: { backgroundColor: ink },
  categoryText: { color: '#727679', fontSize: 12, fontWeight: '600' },
  categoryTextActive: { color: '#FFFFFF' },
  section: { marginBottom: 23 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  sectionTitle: { color: ink, fontSize: 19, fontWeight: '700', letterSpacing: -0.4, marginTop: 4 },
  sectionHint: { color: muted, fontSize: 10, paddingBottom: 2 },
  communityList: { gap: 12, paddingBottom: 4 },
  communityCard: { width: 270, height: 210, borderRadius: 19, overflow: 'hidden', backgroundColor: '#E1E2DD' },
  communityImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%' },
  imageShade: { ...StyleSheet.absoluteFill, backgroundColor: '#141A1959' },
  communityBadge: { alignSelf: 'flex-start', margin: 12, backgroundColor: '#FFFFFFE8', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6 },
  communityBadgeText: { color: '#51467E', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  communityInfo: { position: 'absolute', left: 13, right: 12, bottom: 12 },
  communityName: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  communityDetail: { color: '#FFFFFFE0', fontSize: 11, lineHeight: 15, marginTop: 4 },
  memberCount: { color: '#FFFFFFE0', fontSize: 10, marginTop: 9 },
  peopleCard: { backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1, borderColor: '#EFEFEB', paddingHorizontal: 11 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F1EE' },
  lastRow: { borderBottomWidth: 0 },
  personAvatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#E7E3F8' },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: accent, fontWeight: '800' },
  personCopy: { flex: 1, minWidth: 50, gap: 3 },
  personName: { color: ink, fontSize: 12, fontWeight: '700' },
  personDetail: { color: muted, fontSize: 9 },
  personInterests: { color: accent, fontSize: 9, fontWeight: '600' },
  followButton: { minWidth: 68, paddingHorizontal: 9, paddingVertical: 8, alignItems: 'center', borderRadius: 10, backgroundColor: accent },
  followButtonIncoming: { backgroundColor: '#34275F' },
  followingButton: { backgroundColor: '#F0EEF9' },
  followText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  followingText: { color: accent },
  saveMini: { paddingHorizontal: 3, paddingVertical: 7 },
  saveMiniText: { color: '#747874', fontSize: 18 },
  activeSave: { color: accent },
  recommendationNote: { color: muted, fontSize: 10, marginTop: -5, marginBottom: 10 },
  shortsList: { gap: 10 },
  shortCard: { minHeight: 112, flexDirection: 'row', borderRadius: 17, padding: 10, backgroundColor: '#EAE5FA' },
  shortPreview: { width: 91, minHeight: 94, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#51467E' },
  shortPlay: { color: '#FFFFFF', fontSize: 18 },
  shortCopy: { flex: 1, justifyContent: 'center', paddingHorizontal: 12 },
  shortAuthor: { color: ink, fontSize: 11, fontWeight: '700' },
  shortBody: { color: '#666A68', fontSize: 11, lineHeight: 15, marginTop: 4 },
  watchText: { color: accent, fontSize: 10, fontWeight: '700', marginTop: 7 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  emptyText: { color: muted, fontSize: 11, lineHeight: 17, textAlign: 'center', padding: 15 },
  loader: { padding: 30 },
  errorBanner: { backgroundColor: '#FFF0F1', padding: 10, borderRadius: 9, marginBottom: 12 },
  errorText: { color: '#A33B48', fontSize: 11, lineHeight: 16 },
  bottomNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingTop: 8 },
  bottomNoteIcon: { color: accent, fontSize: 12 },
  bottomNoteText: { color: '#989A96', fontSize: 10 },
  sheet: { flex: 1, backgroundColor: paper },
  sheetContent: { padding: 17, paddingBottom: 30 },
  sheetClose: { alignSelf: 'flex-end', width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA', marginBottom: 12 },
  sheetCloseText: { color: accent, fontSize: 23 },
  detailImage: { width: '100%', height: 190, borderRadius: 19, marginBottom: 19 },
  detailTitle: { color: ink, fontSize: 25, fontWeight: '700', letterSpacing: -0.7, marginTop: 6 },
  detailDescription: { color: '#626762', fontSize: 13, lineHeight: 20, marginTop: 9 },
  detailActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  joinButton: { flex: 1, minHeight: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: accent },
  joinText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  saveCircle: { width: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA' },
  saveIcon: { color: '#666A68', fontSize: 19 },
  communityNote: { padding: 15, borderRadius: 14, backgroundColor: '#FFFFFF', marginTop: 21, borderWidth: 1, borderColor: '#EFEFEB' },
  communityNoteTitle: { color: ink, fontSize: 13, fontWeight: '700' },
  communityNoteText: { color: muted, fontSize: 11, lineHeight: 17, marginTop: 5 },
  communityPosts: { marginTop: 22 },
  postsLoader: { padding: 16 },
  communityPost: { padding: 12, marginTop: 8, borderRadius: 12, borderWidth: 1, borderColor: '#EFEFEB', backgroundColor: '#FFFFFF' },
  communityPostAuthor: { color: ink, fontSize: 11, fontWeight: '700' },
  communityPostBody: { color: '#555A56', fontSize: 11, lineHeight: 16, marginTop: 5 },
});
