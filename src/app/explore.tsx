import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, type ImageStyle, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


const ink = '#202326';
const muted = '#898D91';
const paper = '#F7F7F3';
const accent = '#7158D9';

const imageStyles: Record<string, ImageStyle> = {
  communityImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  memberAvatar: { width: 19, height: 19, borderRadius: 10, borderWidth: 1.5, borderColor: '#FFFFFF' },
  memberAvatarOverlap: { marginLeft: -6 },
  shortImage: { width: '100%', height: '100%' },
  creatorImage: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#E7E3F8' },
};

const interests = ['For you', 'People', 'Communities', 'Shorts'];

const communities = [
  {
    name: 'Slow mornings club',
    detail: 'Coffee, calm & tiny rituals',
    members: '2.4k members',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&h=560&fit=crop',
    tint: '#F3E9DD',
  },
  {
    name: 'Outside, together',
    detail: 'Find your next little adventure',
    members: '8.1k members',
    image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=800&h=560&fit=crop',
    tint: '#E4EFE8',
  },
];

const creators = [
  {
    name: 'Nina Park',
    handle: '@ninamakes',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=180&h=180&fit=crop&crop=faces',
    note: 'Ceramics & slow living',
  },
  {
    name: 'Theo Rivera',
    handle: '@theorivera',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=180&h=180&fit=crop&crop=faces',
    note: 'Weekend trail finder',
  },
];

export default function ExploreScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const isCompact = width < 768;
  const [interest, setInterest] = useState('For you');
  const [followed, setFollowed] = useState<string[]>([]);
  const toggleFollow = (name: string) => {
    setFollowed((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.page}
        contentContainerStyle={[
          styles.content,
          isCompact && { maxWidth: width, paddingHorizontal: 12 },
          isWide && styles.contentWide,
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>A BIGGER LITTLE WORLD</Text>
            <Text style={styles.title}>Find your people.</Text>
          </View>
          <View style={styles.sparkle}>
            <Text style={styles.sparkleText}>✦</Text>
          </View>
        </View>

        <View style={styles.search}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            accessibilityLabel="Search people and communities"
            placeholder="People, places, little things..."
            placeholderTextColor={muted}
            style={styles.searchInput}
          />
          <View style={styles.searchFilter}>
            <Text style={styles.searchFilterText}>⌗</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.interests}>
          {interests.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: interest === item }}
              onPress={() => setInterest(item)}
              style={[styles.interestChip, interest === item && styles.interestChipActive]}>
              <Text style={[styles.interestText, interest === item && styles.interestTextActive]}>
                {item}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.eyebrow}>GATHER AROUND</Text>
            <Text style={styles.sectionTitle}>Circles to join</Text>
          </View>
          <Text style={styles.sectionHint}>Made for sharing</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.communityList}>
          {communities.map((community, index) => (
            <Pressable
              key={community.name}
              accessibilityRole="button"
              style={[
                styles.communityCard,
                isCompact && { width: Math.min(width - 78, 292), height: 210 },
                isWide && { width: (Math.min(width, 1120) - 108) / 2, height: 236 },
                index === communities.length - 1 && styles.lastCommunityCard,
              ]}>
              <Image source={{ uri: community.image }} style={imageStyles.communityImage} contentFit="cover" />
              <View style={styles.communityImageShade} />
              <View style={styles.communityTopline}>
                <View style={styles.communityBadge}>
                  <Text style={styles.communityBadgeText}>✦  COMMUNITY</Text>
                </View>
                <Text style={styles.communityArrow}>↗</Text>
              </View>
              <View style={styles.communityInfo}>
                <Text style={styles.communityName}>{community.name}</Text>
                <Text style={styles.communityDetail}>{community.detail}</Text>
                <View style={styles.memberLine}>
                  <View style={styles.memberAvatars}>
                    <Image source={{ uri: creators[0].image }} style={imageStyles.memberAvatar} contentFit="cover" />
                    <Image source={{ uri: creators[1].image }} style={[imageStyles.memberAvatar, imageStyles.memberAvatarOverlap]} contentFit="cover" />
                  </View>
                  <Text style={styles.memberCount}>{community.members}</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={[styles.shortCard, { backgroundColor: '#EAE5FA' }]}>
          <View style={styles.shortCopy}>
            <Text style={styles.eyebrow}>A QUICK LITTLE PAUSE</Text>
            <Text style={styles.shortTitle}>The 10-second reset</Text>
            <Text style={styles.shortText}>A tiny video break from Nina Park</Text>
            <Pressable style={styles.watchButton} accessibilityRole="button">
              <Text style={styles.watchText}>Watch short</Text>
              <Text style={styles.watchArrow}>▶</Text>
            </Pressable>
          </View>
          <View style={styles.shortImageWrap}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=400&h=560&fit=crop' }}
              style={imageStyles.shortImage}
              contentFit="cover"
            />
            <View style={styles.playButton}>
              <Text style={styles.playTriangle}>▶</Text>
            </View>
            <Text style={styles.shortDuration}>0:18</Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.eyebrow}>GOOD PEOPLE, GOOD ENERGY</Text>
            <Text style={styles.sectionTitle}>People you might like</Text>
          </View>
          <Text style={styles.seeAll}>See all  ↗</Text>
        </View>

        <View style={styles.creatorList}>
          {creators.map((creator) => {
            const isFollowed = followed.includes(creator.name);
            return (
              <View key={creator.name} style={styles.creatorRow}>
                <Image source={{ uri: creator.image }} style={imageStyles.creatorImage} contentFit="cover" />
                <View style={styles.creatorCopy}>
                  <Text style={styles.creatorName}>{creator.name}</Text>
                  <Text style={styles.creatorHandle}>{creator.handle} · {creator.note}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${isFollowed ? 'Unfollow' : 'Follow'} ${creator.name}`}
                  accessibilityState={{ selected: isFollowed }}
                  onPress={() => toggleFollow(creator.name)}
                  style={[styles.followButton, isFollowed && styles.followingButton]}>
                  <Text style={[styles.followText, isFollowed && styles.followingText]}>
                    {isFollowed ? 'Following' : 'Follow'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={styles.bottomNote}>
          <Text style={styles.bottomNoteIcon}>✦</Text>
          <Text style={styles.bottomNoteText}>The best connections start with something in common.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
  page: { flex: 1, backgroundColor: paper },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: Platform.OS === 'web' ? 100 : 35 },
  contentWide: { maxWidth: 1120, paddingHorizontal: 48 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 19 },
  eyebrow: { color: muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: ink, fontSize: 30, fontWeight: '700', letterSpacing: -1, marginTop: 6 },
  sparkle: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA' },
  sparkleText: { color: accent, fontSize: 22 },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEEFEA', borderRadius: 15 },
  searchIcon: { color: muted, fontSize: 25, lineHeight: 28 },
  searchInput: { flex: 1, color: ink, paddingVertical: 0, fontSize: 14 },
  searchFilter: { width: 29, height: 29, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F1EE' },
  searchFilterText: { color: '#666B6C', fontSize: 17 },
  interests: { gap: 8, paddingTop: 13, paddingBottom: 25 },
  interestChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#ECECE7' },
  interestChipActive: { backgroundColor: ink },
  interestText: { color: '#727679', fontSize: 12, fontWeight: '600' },
  interestTextActive: { color: '#FFFFFF' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  sectionTitle: { color: ink, fontSize: 19, fontWeight: '700', letterSpacing: -0.4, marginTop: 4 },
  sectionHint: { color: muted, fontSize: 11, paddingBottom: 2 },
  communityList: { paddingBottom: 24 },
  communityCard: { width: 250, height: 198, borderRadius: 19, overflow: 'hidden', marginRight: 12, backgroundColor: '#E3E4DF' },
  lastCommunityCard: { marginRight: 0 },
  communityImageShade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#141A1959' },
  communityTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  communityBadge: { backgroundColor: '#FFFFFFE8', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6 },
  communityBadgeText: { color: '#51467E', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  communityArrow: { color: '#FFFFFF', fontSize: 18 },
  communityInfo: { position: 'absolute', left: 13, right: 12, bottom: 12 },
  communityName: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  communityDetail: { color: '#FFFFFFE0', fontSize: 11, marginTop: 3 },
  memberLine: { flexDirection: 'row', alignItems: 'center', marginTop: 11 },
  memberAvatars: { flexDirection: 'row', alignItems: 'center' },
  memberCount: { color: '#FFFFFFE0', fontSize: 10, marginLeft: 7 },
  shortCard: { minHeight: 157, flexDirection: 'row', borderRadius: 20, padding: 12, marginBottom: 25 },
  shortCopy: { flex: 1, justifyContent: 'center', paddingLeft: 3, paddingRight: 8 },
  shortTitle: { color: ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.4, marginTop: 9 },
  shortText: { color: '#696B73', fontSize: 11, marginTop: 5 },
  watchButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, backgroundColor: '#FFFFFF', marginTop: 12 },
  watchText: { color: '#51467E', fontSize: 11, fontWeight: '700' },
  watchArrow: { color: accent, fontSize: 8 },
  shortImageWrap: { width: 94, height: 133, borderRadius: 14, overflow: 'hidden', backgroundColor: '#D5D5D0' },
  playButton: { position: 'absolute', top: '39%', left: '36%', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFE8' },
  playTriangle: { color: accent, fontSize: 9, marginLeft: 2 },
  shortDuration: { position: 'absolute', bottom: 7, right: 7, overflow: 'hidden', color: '#FFFFFF', fontSize: 8, fontWeight: '700', backgroundColor: '#15151599', paddingHorizontal: 5, paddingVertical: 3, borderRadius: 5 },
  seeAll: { color: accent, fontSize: 11, fontWeight: '700', paddingBottom: 2 },
  creatorList: { backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1, borderColor: '#EFEFEB', paddingHorizontal: 12 },
  creatorRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F1EE' },
  creatorCopy: { flex: 1, marginLeft: 10, gap: 4 },
  creatorName: { color: ink, fontSize: 14, fontWeight: '700' },
  creatorHandle: { color: muted, fontSize: 10 },
  followButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: accent },
  followingButton: { backgroundColor: '#F0EEF9' },
  followText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  followingText: { color: accent },
  bottomNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingTop: 22 },
  bottomNoteIcon: { color: accent, fontSize: 12 },
  bottomNoteText: { color: '#989A96', fontSize: 10 },
});
