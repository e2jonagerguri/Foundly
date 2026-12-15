import { Image } from 'expo-image';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, type PressableStateCallbackType, type ViewStyle } from 'react-native';

import { photoUrl } from '@/lib/photos';
import { colors, font, ink } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** The post's photos: a large one, small ones underneath to switch, and a full-screen view. */
export function PhotoGallery({ photos, style, title }: { photos: string[]; style?: ViewStyle; title: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const urls = photos.map(photoUrl);
  const n = urls.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <View style={{ gap: 10 }}>
      <Pressable role="button" aria-label={`Shiko foton e madhe: ${title}`} onPress={() => setFull(true)} style={[styles.main, style]}>
        <Image source={{ uri: urls[i] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityLabel={`${title}, ${t('foto {i} nga {n}', { i: i + 1, n })}`} />
        <View style={styles.expand}>
          <Expand size={16} color={colors.text} />
        </View>
        {n > 1 && (
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {i + 1} / {n}
            </Text>
          </View>
        )}
      </Pressable>
      {n > 1 && (
        <View style={styles.thumbs}>
          {urls.map((u, k) => (
            <Pressable
              key={u}
              role="button"
              aria-label={`Foto ${k + 1}`}
              aria-current={k === i ? 'true' : undefined}
              onPress={() => setI(k)}
              style={(s: Hover) => [styles.thumb, k === i && styles.thumbOn, s.hovered && k !== i && { opacity: 0.85 }]}>
              <Image source={{ uri: u }} style={StyleSheet.absoluteFill} contentFit="cover" />
            </Pressable>
          ))}
        </View>
      )}

      {full && (
        <Modal transparent visible animationType="fade" onRequestClose={() => setFull(false)}>
          <View style={styles.viewer}>
            <Image source={{ uri: urls[i] }} style={styles.viewerImg} contentFit="contain" accessibilityLabel={`${title}, foto ${i + 1}`} />
            <Pressable role="button" aria-label={t('Mbyll')} onPress={() => setFull(false)} style={[styles.round, styles.close]}>
              <X size={22} color="#FFFFFF" />
            </Pressable>
            {n > 1 && (
              <>
                <Pressable role="button" aria-label={t('Foto e mëparshme')} onPress={() => go(-1)} style={[styles.round, styles.prev]}>
                  <ChevronLeft size={24} color="#FFFFFF" />
                </Pressable>
                <Pressable role="button" aria-label={t('Foto tjetër')} onPress={() => go(1)} style={[styles.round, styles.next]}>
                  <ChevronRight size={24} color="#FFFFFF" />
                </Pressable>
              </>
            )}
          </View>
        </Modal>
      )}
    </View>
  );
}

/** Small square photo for lists, or nothing when the post has no photo. */
export function PhotoThumb({ path, size, radius = 12 }: { path?: string; size: number; radius?: number }) {
  if (!path) return null;
  return <Image source={{ uri: photoUrl(path) }} style={{ width: size, height: size, borderRadius: radius }} contentFit="cover" transition={120} />;
}

const styles = StyleSheet.create({
  main: { height: 300, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.sunken },
  expand: { position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  counter: { position: 'absolute', bottom: 12, right: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: ink(0.7) },
  counterText: { fontSize: 13, fontFamily: font.medium, color: '#FFFFFF' },
  thumbs: { flexDirection: 'row', gap: 8 },
  thumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.sunken },
  thumbOn: { borderColor: colors.primary },
  viewer: { flex: 1, backgroundColor: 'rgba(20,22,26,0.94)', alignItems: 'center', justifyContent: 'center' },
  viewerImg: { width: '100%', height: '86%' },
  round: { position: 'absolute', width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  close: { top: 20, right: 20 },
  prev: { left: 16, top: '50%' },
  next: { right: 16, top: '50%' },
});
