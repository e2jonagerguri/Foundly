import { Image } from 'expo-image';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, type PressableStateCallbackType, type ViewStyle } from 'react-native';

import { photoUrl } from '@/lib/photos';
import { colors } from '@/theme';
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
      <Pressable role="button" aria-label={`Shiko foton e madhe: ${title}`} onPress={() => setFull(true)} className="h-[300px] rounded-[24px] overflow-hidden bg-sunken" style={style}>
        <Image source={{ uri: urls[i] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityLabel={`${title}, ${t('foto {i} nga {n}', { i: i + 1, n })}`} />
        <View className="absolute top-3 right-3 w-9 h-9 rounded-[18px] bg-[rgba(255,255,255,0.9)] items-center justify-center">
          <Expand size={16} color={colors.text} />
        </View>
        {n > 1 && (
          <View className="absolute bottom-3 right-3 px-2.5 py-1 rounded-[99px] bg-ink-70">
            <Text className="text-[13px] font-strong text-[#FFFFFF]">
              {i + 1} / {n}
            </Text>
          </View>
        )}
      </Pressable>
      {n > 1 && (
        <View className="flex-row gap-2">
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
          <View className="flex-1 bg-[rgba(20,22,26,0.94)] items-center justify-center">
            <Image source={{ uri: urls[i] }} className="w-full h-[86%]" contentFit="contain" accessibilityLabel={`${title}, foto ${i + 1}`} />
            <Pressable role="button" aria-label={t('Mbyll')} onPress={() => setFull(false)} className="absolute w-12 h-12 rounded-[24px] bg-[rgba(255,255,255,0.14)] items-center justify-center top-5 right-5">
              <X size={22} color="#FFFFFF" />
            </Pressable>
            {n > 1 && (
              <>
                <Pressable role="button" aria-label={t('Foto e mëparshme')} onPress={() => go(-1)} className="absolute w-12 h-12 rounded-[24px] bg-[rgba(255,255,255,0.14)] items-center justify-center left-4 top-[50%]">
                  <ChevronLeft size={24} color="#FFFFFF" />
                </Pressable>
                <Pressable role="button" aria-label={t('Foto tjetër')} onPress={() => go(1)} className="absolute w-12 h-12 rounded-[24px] bg-[rgba(255,255,255,0.14)] items-center justify-center right-4 top-[50%]">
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
  thumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.sunken },
  thumbOn: { borderColor: colors.primary },
});
