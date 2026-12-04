import { useVideoPlayer, VideoView } from 'expo-video';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Post } from '@/lib/types';

export default function ShortPlayer({ post, onClose }: { post: Post; onClose: () => void }) {
  const player = useVideoPlayer(post.media_url ?? '', (videoPlayer) => {
    videoPlayer.loop = true;
    videoPlayer.play();
  });

  return (
    <Modal animationType="fade" onRequestClose={onClose} statusBarTranslucent visible>
      <View style={styles.screen}>
        <VideoView
          contentFit="cover"
          nativeControls
          player={player}
          style={styles.player}
          fullscreenOptions={{ enable: true }}
        />
        <Pressable accessibilityLabel="Close video" onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>×</Text>
        </Pressable>
        <View style={styles.caption}>
          <Text style={styles.author}>{post.author.display_name}</Text>
          <Text style={styles.body}>{post.body}</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#101014', justifyContent: 'center' },
  player: { width: '100%', height: '78%' },
  close: { position: 'absolute', top: 55, right: 18, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00000080' },
  closeText: { color: '#FFFFFF', fontSize: 26 },
  caption: { paddingHorizontal: 22, paddingVertical: 14 },
  author: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  body: { color: '#FFFFFFD9', fontSize: 12, marginTop: 5 },
});
