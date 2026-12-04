import { Image } from 'expo-image';
import { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  type ImageStyle,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ink = '#202326';
const muted = '#898D91';
const paper = '#F7F7F3';
const accent = '#7158D9';

const imageStyles: Record<string, ImageStyle> = {
  storyImage: { width: '100%', height: '100%', borderRadius: 26, borderWidth: 2, borderColor: paper },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#E7E3F8' },
  greetingAvatar: { position: 'absolute', width: 54, height: 54, borderRadius: 19, borderWidth: 3, borderColor: '#F3F0FF' },
  postImage: { width: '100%', height: 250, backgroundColor: '#D8DED3' },
  reactionAvatar: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#FFFFFF' },
  reactionAvatarOverlap: { marginLeft: -6 },
  messageAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E7E3F8' },
  composerAvatar: { width: 36, height: 36, borderRadius: 18 },
  storyModalImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
};

const stories = [
  { name: 'Your story', image: '', fresh: false },
  {
    name: 'Maya',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces',
    fresh: true,
  },
  {
    name: 'Jordan',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=faces',
    fresh: true,
  },
  {
    name: 'Amara',
    image: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&h=160&fit=crop&crop=faces',
    fresh: true,
  },
  {
    name: 'Leo',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&h=160&fit=crop&crop=faces',
    fresh: true,
  },
  {
    name: 'Sofia',
    image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=160&h=160&fit=crop&crop=faces',
    fresh: true,
  },
];

const messages = [
  {
    name: 'Maya Chen',
    text: 'Saturday market? I found the cutest little place ✨',
    time: 'now',
    image: stories[1].image,
    unread: true,
  },
  {
    name: 'Weekend hikers',
    text: 'Jordan: trail looks amazing this morning',
    time: '8m',
    image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=160&h=160&fit=crop&crop=faces',
    unread: true,
  },
  {
    name: 'Amara Okafor',
    text: 'Sent you a voice note',
    time: '1h',
    image: stories[3].image,
    unread: false,
  },
];

type Story = (typeof stories)[number];

function RoundButton({
  label,
  onPress,
  badge,
}: {
  label: string;
  onPress: () => void;
  badge?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}>
      <Text style={styles.roundButtonIcon}>✉</Text>
      {badge && <View style={styles.badge} />}
    </Pressable>
  );
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const [liked, setLiked] = useState(false);
  const [likedSecond, setLikedSecond] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savedSecond, setSavedSecond] = useState(false);
  const [feed, setFeed] = useState<'For you' | 'Following'>('For you');
  const [inboxOpen, setInboxOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [posted, setPosted] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const today = new Date()
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    .toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.page}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            isWide ? styles.scrollContentWide : { maxWidth: width, paddingHorizontal: 12 },
          ]}>
          <View style={styles.header}>
            <View style={styles.brandLockup}>
              <View style={styles.brandMark}>
                <View style={styles.brandDotOne} />
                <View style={styles.brandDotTwo} />
                <View style={styles.brandDotThree} />
              </View>
              <Text style={styles.brand}>mosaic</Text>
            </View>
            <RoundButton label="Open messages" onPress={() => setInboxOpen(true)} badge />
          </View>

          <View style={styles.greetingCard}>
            <View style={styles.greetingCopy}>
              <Text style={styles.greetingEyebrow}>{today}</Text>
              <Text style={styles.headline}>
                Your world,{'\n'}<Text style={styles.headlineAccent}>together.</Text>
              </Text>
              <Text style={styles.subheadline}>A little bit of everything. A lot more of your people.</Text>
            </View>
            <View style={styles.greetingArt} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Image source={{ uri: stories[1].image }} style={[imageStyles.greetingAvatar, styles.greetingAvatarOne]} contentFit="cover" />
              <Image source={{ uri: stories[2].image }} style={[imageStyles.greetingAvatar, styles.greetingAvatarTwo]} contentFit="cover" />
              <View style={styles.greetingSparkle}>
                <Text style={styles.greetingSparkleText}>✦</Text>
              </View>
              <View style={styles.greetingOrb} />
            </View>
          </View>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Your circle</Text>
            <Pressable onPress={() => setComposeOpen(true)} style={styles.seeAllButton}>
              <Text style={styles.seeAll}>Add a story</Text>
              <Text style={styles.seeAllArrow}>＋</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stories}>
            {stories.map((story, index) => (
              <Pressable
                key={story.name}
                accessibilityRole="button"
                accessibilityLabel={story.name === 'Your story' ? 'Add to your story' : `View ${story.name}'s story`}
                onPress={() => (index === 0 ? setComposeOpen(true) : setSelectedStory(story))}
                style={styles.storyItem}>
                <View style={[styles.storyRing, story.fresh && styles.storyRingFresh]}>
                  {story.image ? (
                    <Image source={{ uri: story.image }} style={imageStyles.storyImage} contentFit="cover" />
                  ) : (
                    <View style={styles.storyPlaceholder}>
                      <Text style={styles.storyPlus}>＋</Text>
                    </View>
                  )}
                  {story.fresh && <View style={styles.storyOnline} />}
                </View>
                <Text numberOfLines={1} style={styles.storyName}>
                  {story.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.feedHeading}>
            <View>
              <Text style={styles.eyebrow}>THE GOOD STUFF</Text>
              <Text style={styles.sectionTitle}>Your feed</Text>
            </View>
            <View style={styles.feedSwitch}>
              {(['For you', 'Following'] as const).map((option) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: feed === option }}
                  key={option}
                  onPress={() => setFeed(option)}
                  style={[styles.feedOption, feed === option && styles.feedOptionSelected]}>
                  <Text style={[styles.feedOptionText, feed === option && styles.feedOptionTextSelected]}>
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {posted && (
            <View style={styles.postedNote}>
              <Text style={styles.postedNoteText}>Your update is in the mix ✨</Text>
              <Pressable onPress={() => setPosted(false)} accessibilityLabel="Dismiss update">
                <Text style={styles.postedDismiss}>×</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.postCard}>
            <View style={styles.postHeader}>
              <Image
                source={{ uri: stories[1].image }}
                style={imageStyles.avatar}
                contentFit="cover"
                transition={150}
              />
              <View style={styles.postByline}>
                <View style={styles.nameLine}>
                  <Text style={styles.postName}>Maya Chen</Text>
                  <Text style={styles.verified}>✦</Text>
                </View>
                <Text style={styles.postMeta}>Portland, OR · 12 min ago</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="More post options" style={styles.moreButton}>
                <Text style={styles.moreIcon}>•••</Text>
              </Pressable>
            </View>

            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1000&h=820&fit=crop',
              }}
              style={[imageStyles.postImage, isWide && styles.postImageWide]}
              contentFit="cover"
              transition={250}
              accessibilityLabel="Sunrise over a misty mountain landscape"
            />
            <View style={styles.postContent}>
              <View style={styles.postActions}>
                <View style={styles.actionGroup}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={liked ? 'Unlike post' : 'Like post'}
                    accessibilityState={{ selected: liked }}
                    onPress={() => setLiked(!liked)}
                    style={styles.actionButton}>
                    <Text style={[styles.actionIcon, liked && styles.likedIcon]}>{liked ? '♥' : '♡'}</Text>
                    <Text style={styles.actionCount}>{liked ? '249' : '248'}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="View 18 comments" style={styles.actionButton}>
                    <Text style={styles.actionIcon}>◯</Text>
                    <Text style={styles.actionCount}>18</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Share post" style={styles.actionButton}>
                    <Text style={styles.shareIcon}>↗</Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={saved ? 'Remove bookmark' : 'Bookmark post'}
                  accessibilityState={{ selected: saved }}
                  onPress={() => setSaved(!saved)}>
                  <Text style={[styles.bookmarkIcon, saved && styles.savedIcon]}>{saved ? '▣' : '▢'}</Text>
                </Pressable>
              </View>
              <Text style={styles.caption}>
                <Text style={styles.captionName}>Maya Chen </Text>
                Took the long way home. Always take the long way home. 🌿
              </Text>
              <View style={styles.postFooter}>
                <View style={styles.reactionFaces}>
                  <Image source={{ uri: stories[2].image }} style={imageStyles.reactionAvatar} contentFit="cover" />
                  <Image source={{ uri: stories[3].image }} style={[imageStyles.reactionAvatar, imageStyles.reactionAvatarOverlap]} contentFit="cover" />
                  <View style={[imageStyles.reactionAvatar, styles.reactionMore]}>
                    <Text style={styles.reactionMoreText}>+4</Text>
                  </View>
                </View>
                <Text style={styles.reactionCopy}>Your people loved this</Text>
              </View>
            </View>
          </View>

          <View style={styles.secondPostCard}>
            <View style={styles.postHeader}>
              <Image
                source={{ uri: stories[3].image }}
                style={imageStyles.avatar}
                contentFit="cover"
                transition={150}
              />
              <View style={styles.postByline}>
                <View style={styles.nameLine}>
                  <Text style={styles.postName}>Amara Okafor</Text>
                  <Text style={styles.verified}>✦</Text>
                </View>
                <Text style={styles.postMeta}>Brooklyn, NY · 38 min ago</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="More post options" style={styles.moreButton}>
                <Text style={styles.moreIcon}>•••</Text>
              </Pressable>
            </View>

            <View style={styles.weekendCard}>
              <Image
                source={{ uri: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1000&h=820&fit=crop' }}
                style={styles.weekendImage}
                contentFit="cover"
              />
              <View style={styles.weekendShade} />
              <View style={styles.weekendCopy}>
                <Text style={styles.weekendEyebrow}>SATURDAY PLANS</Text>
                <Text style={styles.weekendTitle}>The neighborhood table</Text>
                <Text style={styles.weekendText}>Good food, no agenda, everyone welcome.</Text>
                <View style={styles.rsvpRow}>
                  <View style={styles.rsvpFaces}>
                    <Image source={{ uri: stories[1].image }} style={imageStyles.reactionAvatar} contentFit="cover" />
                    <Image source={{ uri: stories[2].image }} style={styles.overlapAvatar} contentFit="cover" />
                    <Image source={{ uri: stories[4].image }} style={styles.overlapAvatar} contentFit="cover" />
                  </View>
                  <Text style={styles.rsvpCount}>12 friends are going</Text>
                </View>
              </View>
              <Pressable style={styles.rsvpButton} accessibilityRole="button">
                <Text style={styles.rsvpText}>I’m going</Text>
              </Pressable>
            </View>

            <View style={styles.postContent}>
              <View style={styles.postActions}>
                <View style={styles.actionGroup}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={likedSecond ? 'Unlike post' : 'Like post'}
                    accessibilityState={{ selected: likedSecond }}
                    onPress={() => setLikedSecond(!likedSecond)}
                    style={styles.actionButton}>
                    <Text style={[styles.actionIcon, likedSecond && styles.likedIcon]}>{likedSecond ? '♥' : '♡'}</Text>
                    <Text style={styles.actionCount}>{likedSecond ? '87' : '86'}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="View 7 comments" style={styles.actionButton}>
                    <Text style={styles.actionIcon}>◯</Text>
                    <Text style={styles.actionCount}>7</Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={savedSecond ? 'Remove bookmark' : 'Bookmark post'}
                  accessibilityState={{ selected: savedSecond }}
                  onPress={() => setSavedSecond(!savedSecond)}>
                  <Text style={[styles.bookmarkIcon, savedSecond && styles.savedIcon]}>{savedSecond ? '▣' : '▢'}</Text>
                </Pressable>
              </View>
              <Text style={styles.caption}>
                <Text style={styles.captionName}>Amara Okafor </Text>
                Bringing the whole circle together. Tell me your favorite thing to share.
              </Text>
            </View>
          </View>

          <Pressable style={styles.createCard} onPress={() => setComposeOpen(true)}>
            <View style={styles.createIconWrap}>
              <Text style={styles.createIcon}>＋</Text>
            </View>
            <View style={styles.createCopy}>
              <Text style={styles.createTitle}>Add to the conversation</Text>
              <Text style={styles.createSubtext}>A thought, a photo, a little moment.</Text>
            </View>
            <Text style={styles.createArrow}>↗</Text>
          </Pressable>

          <Text style={styles.footerTagline}>ONE PLACE. ALL YOUR PEOPLE.</Text>
        </ScrollView>
      </View>

      <Modal visible={inboxOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setInboxOpen(false)}>
        <SafeAreaView style={styles.modalSafe} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.eyebrow}>STAY CLOSE</Text>
              <Text style={styles.modalTitle}>Messages</Text>
            </View>
            <Pressable onPress={() => setInboxOpen(false)} style={styles.modalClose} accessibilityLabel="Close messages">
              <Text style={styles.modalCloseText}>×</Text>
            </Pressable>
          </View>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput placeholder="Search conversations" placeholderTextColor={muted} style={styles.searchInput} />
          </View>
          <ScrollView contentContainerStyle={styles.messageList}>
            {messages.map((message) => (
              <Pressable key={message.name} style={styles.messageRow}>
                <Image source={{ uri: message.image }} style={imageStyles.messageAvatar} contentFit="cover" />
                <View style={styles.messageCopy}>
                  <View style={styles.messageTopline}>
                    <Text style={styles.messageName}>{message.name}</Text>
                    <Text style={styles.messageTime}>{message.time}</Text>
                  </View>
                  <Text numberOfLines={1} style={styles.messagePreview}>{message.text}</Text>
                </View>
                {message.unread && <View style={styles.unreadDot} />}
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.inboxFooter}>
            <Text style={styles.inboxFooterText}>Good conversations make a good day.</Text>
          </View>
        </SafeAreaView>
      </Modal>

      <Modal visible={composeOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setComposeOpen(false)}>
        <SafeAreaView style={styles.modalSafe} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.eyebrow}>MAKE IT A MOMENT</Text>
              <Text style={styles.modalTitle}>Share something</Text>
            </View>
            <Pressable onPress={() => setComposeOpen(false)} style={styles.modalClose} accessibilityLabel="Close composer">
              <Text style={styles.modalCloseText}>×</Text>
            </Pressable>
          </View>
          <View style={styles.composerBox}>
            <Image source={{ uri: stories[0].image || stories[1].image }} style={imageStyles.composerAvatar} contentFit="cover" />
            <TextInput
              accessibilityLabel="Write a post"
              multiline
              placeholder="What’s on your mind?"
              placeholderTextColor={muted}
              value={draft}
              onChangeText={setDraft}
              style={styles.composerInput}
              textAlignVertical="top"
            />
          </View>
          <View style={styles.composerTools}>
            <Text style={styles.composerTool}>▧  Photo</Text>
            <Text style={styles.composerTool}>◉  Feeling</Text>
            <Text style={styles.composerTool}>⌖  Place</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={!draft.trim()}
            onPress={() => {
              setPosted(true);
              setDraft('');
              setComposeOpen(false);
            }}
            style={[styles.publishButton, !draft.trim() && styles.publishButtonDisabled]}>
            <Text style={styles.publishText}>Share with your circle</Text>
            <Text style={styles.publishArrow}>↗</Text>
          </Pressable>
        </SafeAreaView>
      </Modal>

      <Modal visible={!!selectedStory} animationType="fade" transparent onRequestClose={() => setSelectedStory(null)}>
        <View style={styles.storyModal}>
          {selectedStory?.image ? (
            <Image source={{ uri: selectedStory.image }} style={imageStyles.storyModalImage} contentFit="cover" />
          ) : null}
          <View style={styles.storyModalShade} />
          <SafeAreaView style={styles.storyModalContent} edges={['top', 'bottom']}>
            <View style={styles.storyModalHeader}>
              <Text style={styles.storyModalName}>{selectedStory?.name}’s story</Text>
              <Pressable onPress={() => setSelectedStory(null)} accessibilityLabel="Close story">
                <Text style={styles.storyModalClose}>×</Text>
              </Pressable>
            </View>
            <View style={styles.storyModalCenter}>
              <Text style={styles.storyModalEmoji}>✦</Text>
              <Text style={styles.storyModalPrompt}>Little moments, shared with your circle.</Text>
            </View>
            <View style={styles.storyReply}>
              <TextInput placeholder="Send a reply..." placeholderTextColor="#FFFFFFB0" style={styles.storyReplyInput} />
              <Text style={styles.storyReplySend}>↗</Text>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
  page: { flex: 1, alignItems: 'center', backgroundColor: paper },
  scrollContent: { width: '100%', maxWidth: 620, paddingHorizontal: 22, paddingBottom: Platform.OS === 'web' ? 100 : 34 },
  scrollContentWide: { maxWidth: 1120, paddingHorizontal: 48 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 22 },
  brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 30, height: 30, borderRadius: 11, backgroundColor: accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 2 },
  brandDotOne: { width: 5, height: 13, borderRadius: 5, backgroundColor: '#FFFFFF' },
  brandDotTwo: { width: 5, height: 18, borderRadius: 5, backgroundColor: '#D6CEFF' },
  brandDotThree: { width: 5, height: 10, borderRadius: 5, backgroundColor: '#A99AFF' },
  brand: { color: ink, fontSize: 22, fontWeight: '800', letterSpacing: -1.1 },
  roundButton: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB' },
  roundButtonIcon: { color: ink, fontSize: 21, fontWeight: '500', transform: [{ rotate: '-45deg' }] },
  badge: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF7C69', borderWidth: 1, borderColor: '#FFFFFF' },
  greetingCard: {
    minHeight: 150,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: 23,
    paddingLeft: 18,
    paddingRight: 10,
    paddingVertical: 16,
    marginBottom: 24,
    backgroundColor: '#EFECFC',
  },
  greetingCopy: { flex: 1, zIndex: 1 },
  greetingEyebrow: { color: '#7466B5', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  greetingArt: { width: 100, height: 112, position: 'relative' },
  greetingAvatarOne: { top: 8, left: 3, transform: [{ rotate: '-9deg' }] },
  greetingAvatarTwo: { top: 40, left: 39, transform: [{ rotate: '9deg' }] },
  greetingSparkle: { position: 'absolute', top: 0, right: 4, width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  greetingSparkleText: { color: accent, fontSize: 15 },
  greetingOrb: { position: 'absolute', left: 6, bottom: 1, width: 13, height: 13, borderRadius: 7, backgroundColor: '#F7A58C', borderWidth: 2, borderColor: '#EFECFC' },
  eyebrow: { color: muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  headline: { color: ink, fontSize: 28, lineHeight: 31, fontWeight: '700', letterSpacing: -1.2, marginTop: 8 },
  headlineAccent: { color: accent },
  subheadline: { maxWidth: 225, color: '#77717F', fontSize: 11, lineHeight: 16, marginTop: 7, letterSpacing: 0.05 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { color: ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.45 },
  seeAllButton: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  seeAll: { color: accent, fontSize: 12, fontWeight: '700' },
  seeAllArrow: { color: accent, fontSize: 18, fontWeight: '400' },
  stories: { gap: 14, paddingBottom: 25 },
  storyItem: { width: 58, alignItems: 'center', gap: 6 },
  storyRing: { width: 58, height: 58, borderRadius: 29, padding: 3, backgroundColor: '#E8E8E3', position: 'relative' },
  storyRingFresh: { backgroundColor: accent },
  storyPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 26, backgroundColor: '#ECEBF5' },
  storyPlus: { fontSize: 22, color: accent, fontWeight: '400', marginTop: -2 },
  storyOnline: { position: 'absolute', right: 1, bottom: 1, width: 11, height: 11, borderRadius: 6, backgroundColor: '#66C89A', borderWidth: 2, borderColor: paper },
  storyName: { width: 64, color: '#666A6C', fontSize: 11, textAlign: 'center' },
  feedHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 13 },
  feedSwitch: { flexDirection: 'row', backgroundColor: '#ECECE7', borderRadius: 12, padding: 3 },
  feedOption: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 9 },
  feedOptionSelected: { backgroundColor: '#FFFFFF', shadowColor: '#000000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  feedOptionText: { color: '#85888A', fontSize: 10, fontWeight: '600' },
  feedOptionTextSelected: { color: ink },
  postedNote: { backgroundColor: '#ECE8FF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  postedNoteText: { color: '#5B48B0', fontSize: 12, fontWeight: '600' },
  postedDismiss: { color: '#5B48B0', fontSize: 16, marginTop: -4 },
  postCard: { backgroundColor: '#FFFFFF', borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#EFEFEB' },
  secondPostCard: { backgroundColor: '#FFFFFF', borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#EFEFEB', marginTop: 14 },
  weekendCard: { height: 260, marginHorizontal: 12, borderRadius: 17, overflow: 'hidden', backgroundColor: '#DDD8CF' },
  weekendImage: { position: 'absolute', width: '100%', height: '100%' },
  weekendShade: { position: 'absolute', width: '100%', height: '100%', backgroundColor: '#1E1D254F' },
  weekendCopy: { position: 'absolute', left: 18, right: 18, bottom: 16 },
  weekendEyebrow: { color: '#FFFFFFD9', fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  weekendTitle: { color: '#FFFFFF', fontSize: 23, lineHeight: 27, fontWeight: '800', letterSpacing: -0.7, marginTop: 5 },
  weekendText: { color: '#FFFFFFE0', fontSize: 11, marginTop: 5 },
  rsvpRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  rsvpFaces: { flexDirection: 'row', alignItems: 'center' },
  overlapAvatar: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#FFFFFF', marginLeft: -6 },
  rsvpCount: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', marginLeft: 7 },
  rsvpButton: { position: 'absolute', top: 12, right: 12, backgroundColor: '#FFFFFF', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 8 },
  rsvpText: { color: accent, fontSize: 10, fontWeight: '800' },
  postImageWide: { height: 520 },
  postHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  postByline: { flex: 1, marginLeft: 10, gap: 3 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  postName: { color: ink, fontSize: 12, fontWeight: '700' },
  verified: { color: accent, fontSize: 11 },
  postMeta: { color: muted, fontSize: 11 },
  moreButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  moreIcon: { color: '#818587', fontSize: 14, letterSpacing: 1 },
  postContent: { paddingHorizontal: 15, paddingBottom: 13 },
  postActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 11, paddingBottom: 8 },
  actionGroup: { flexDirection: 'row', alignItems: 'center', gap: 17 },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionIcon: { color: ink, fontSize: 22 },
  likedIcon: { color: '#EE6F71' },
  actionCount: { color: '#626669', fontSize: 11, fontWeight: '600' },
  shareIcon: { color: ink, fontSize: 19, transform: [{ rotate: '-45deg' }] },
  bookmarkIcon: { color: '#55595C', fontSize: 22 },
  savedIcon: { color: accent },
  caption: { color: '#4D5153', fontSize: 13, lineHeight: 19, paddingBottom: 9 },
  captionName: { color: ink, fontWeight: '700' },
  postFooter: { borderTopWidth: 1, borderTopColor: '#F1F1EE', paddingTop: 9, flexDirection: 'row', alignItems: 'center' },
  reactionFaces: { flexDirection: 'row', alignItems: 'center' },
  reactionMore: { backgroundColor: '#EEEAFB', alignItems: 'center', justifyContent: 'center', marginLeft: -6 },
  reactionMoreText: { color: accent, fontSize: 8, fontWeight: '800' },
  reactionCopy: { color: muted, fontSize: 11, marginLeft: 7 },
  createCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: '#F0EEF9', borderRadius: 18, marginTop: 14 },
  createIconWrap: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  createIcon: { color: accent, fontSize: 22 },
  createCopy: { flex: 1 },
  createTitle: { color: ink, fontSize: 12, fontWeight: '700' },
  createSubtext: { color: '#77717F', fontSize: 10, marginTop: 3 },
  createArrow: { color: accent, fontSize: 17 },
  footerTagline: { color: '#A5A6A1', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, textAlign: 'center', marginTop: 25 },
  pressed: { opacity: 0.75 },
  modalSafe: { flex: 1, backgroundColor: paper, paddingHorizontal: 22 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 18 },
  modalTitle: { color: ink, fontSize: 26, fontWeight: '700', letterSpacing: -0.8, marginTop: 4 },
  modalClose: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#ECECE7', alignItems: 'center', justifyContent: 'center' },
  modalCloseText: { color: ink, fontSize: 24, lineHeight: 27 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 13, borderRadius: 13, backgroundColor: '#ECECE7', marginBottom: 12 },
  searchIcon: { color: muted, fontSize: 23, lineHeight: 24 },
  searchInput: { flex: 1, color: ink, fontSize: 13, paddingVertical: 0 },
  messageList: { paddingTop: 5 },
  messageRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#EBEBE6' },
  messageCopy: { flex: 1, marginLeft: 12, gap: 5 },
  messageTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  messageName: { color: ink, fontSize: 13, fontWeight: '700' },
  messageTime: { color: muted, fontSize: 10 },
  messagePreview: { color: '#74787A', fontSize: 11 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: accent, marginLeft: 8 },
  inboxFooter: { paddingVertical: 17 },
  inboxFooterText: { color: muted, fontSize: 11, textAlign: 'center' },
  composerBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: '#FFFFFF', minHeight: 180, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: '#EFEFEB' },
  composerInput: { flex: 1, color: ink, fontSize: 15, minHeight: 130, padding: 0 },
  composerTools: { flexDirection: 'row', gap: 17, paddingTop: 17, paddingBottom: 22 },
  composerTool: { color: '#696D70', fontSize: 11, fontWeight: '600' },
  publishButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: accent, borderRadius: 14, paddingVertical: 14 },
  publishButtonDisabled: { opacity: 0.45 },
  publishText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  publishArrow: { color: '#FFFFFF', fontSize: 16 },
  storyModal: { flex: 1, backgroundColor: '#1C1D22' },
  storyModalShade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#10101470' },
  storyModalContent: { flex: 1, paddingHorizontal: 20, justifyContent: 'space-between' },
  storyModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  storyModalName: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  storyModalClose: { color: '#FFFFFF', fontSize: 30 },
  storyModalCenter: { alignItems: 'center', gap: 10 },
  storyModalEmoji: { color: '#FFFFFF', fontSize: 32 },
  storyModalPrompt: { color: '#FFFFFF', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  storyReply: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#FFFFFF90', borderRadius: 24, paddingHorizontal: 15, marginBottom: 14 },
  storyReplyInput: { flex: 1, height: 44, color: '#FFFFFF', fontSize: 13 },
  storyReplySend: { color: '#FFFFFF', fontSize: 20 },
});
