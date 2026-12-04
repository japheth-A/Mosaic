import { Image } from 'expo-image';
import { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ink = '#202326';
const muted = '#898D91';
const paper = '#F7F7F3';
const accent = '#7158D9';

const menuItems = [
  { icon: '♡', title: 'Saved posts', detail: 'Your favorite moments' },
  { icon: '◯', title: 'Privacy', detail: 'Control who sees your activity' },
  { icon: '↗', title: 'Invite friends', detail: 'Grow your little world' },
  { icon: '⚙', title: 'App settings', detail: 'Account and preferences' },
];

export default function ProfileScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const [notifications, setNotifications] = useState(true);
  const [privateProfile, setPrivateProfile] = useState(false);

  const openMenuItem = (title: string) => {
    Alert.alert(title, 'This profile menu option is ready to connect.');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.page}
        contentContainerStyle={[styles.content, isWide && styles.contentWide]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>YOUR SPACE</Text>
            <Text style={styles.title}>Profile</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile settings"
            onPress={() => openMenuItem('Profile settings')}
            style={styles.settingsButton}>
            <Text style={styles.settingsIcon}>⚙</Text>
          </Pressable>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatarRing}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=260&h=260&fit=crop&crop=faces' }}
              style={styles.avatar}
              contentFit="cover"
            />
          </View>
          <Text style={styles.profileName}>Maya Chen</Text>
          <Text style={styles.profileHandle}>@mayamakes · Portland, OR</Text>
          <Text style={styles.profileBio}>Finding good light, good coffee, and good people.</Text>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>248</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>1.8k</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>64</Text>
              <Text style={styles.statLabel}>Circles</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => openMenuItem('Edit profile')}
            style={styles.editButton}>
            <Text style={styles.editButtonText}>Edit profile</Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Quick menu</Text>
        </View>
        <View style={styles.menuCard}>
          {menuItems.map((item, index) => (
            <Pressable
              key={item.title}
              accessibilityRole="button"
              onPress={() => openMenuItem(item.title)}
              style={[
                styles.menuRow,
                index === menuItems.length - 1 && styles.menuRowLast,
              ]}>
              <View style={styles.menuIconWrap}>
                <Text style={styles.menuIcon}>{item.icon}</Text>
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuDetail}>{item.detail}</Text>
              </View>
              <Text style={styles.menuArrow}>›</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Preferences</Text>
        </View>
        <View style={styles.preferenceCard}>
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>Notifications</Text>
              <Text style={styles.preferenceDetail}>Messages and new activity</Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#D8D8D3', true: '#A99AE7' }}
              thumbColor={notifications ? accent : '#F7F7F3'}
            />
          </View>
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>Private profile</Text>
              <Text style={styles.preferenceDetail}>Approve new friend requests</Text>
            </View>
            <Switch
              value={privateProfile}
              onValueChange={setPrivateProfile}
              trackColor={{ false: '#D8D8D3', true: '#A99AE7' }}
              thumbColor={privateProfile ? accent : '#F7F7F3'}
            />
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => Alert.alert('Sign out', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign out', style: 'destructive' },
          ])}
          style={styles.signOutButton}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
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
  settingsButton: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ECE8FA' },
  settingsIcon: { color: accent, fontSize: 17 },
  profileCard: { alignItems: 'center', borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB', paddingVertical: 22, paddingHorizontal: 16, marginBottom: 25 },
  avatarRing: { width: 82, height: 82, borderRadius: 41, padding: 4, backgroundColor: '#ECE8FA' },
  avatar: { width: 74, height: 74, borderRadius: 37 },
  profileName: { color: ink, fontSize: 21, fontWeight: '700', marginTop: 12 },
  profileHandle: { color: muted, fontSize: 12, marginTop: 4 },
  profileBio: { color: '#666A68', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, maxWidth: 330 },
  stats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: 18 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: ink, fontSize: 16, fontWeight: '700' },
  statLabel: { color: muted, fontSize: 10, marginTop: 3 },
  statDivider: { width: 1, height: 28, backgroundColor: '#ECECE7' },
  editButton: { marginTop: 18, backgroundColor: accent, borderRadius: 11, paddingHorizontal: 18, paddingVertical: 9 },
  editButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sectionHeading: { marginBottom: 12 },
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
});
