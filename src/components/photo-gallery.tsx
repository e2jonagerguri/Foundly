import { Image } from 'expo-image';
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent, type PressableStateCallbackType, type ViewStyle } from 'react-native';

import { photoUrl } from '@/lib/photos';
import { colors } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/**
 * The post's photos: a large one, small ones underneath to switch, and a full-screen view.
 * The whole photo is always shown (never cropped); a blurred copy fills the empty sides.
 */
export function PhotoGallery({ photos, style, title }: { photos: string[]; style?: ViewStyle; title: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const urls = photos.map(photoUrl);
  const n = urls.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <View style={{ gap: 10 }}>
      <View className="h-[300px] rounded-[24px] overflow-hidden bg-sunken" style={style}>
        <Pressable role="button" aria-label={`${t('Shiko foton e madhe')}: ${title}`} onPress={() => setFull(true)} style={StyleSheet.absoluteFill}>
          <Image source={{ uri: urls[i] }} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} contentFit="cover" blurRadius={28} />
          <Image source={{ uri: urls[i] }} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} accessibilityLabel={`${title}, ${t('foto {i} nga {n}', { i: i + 1, n })}`} />
        </Pressable>
        <Pressable
          role="button"
          aria-label={t('Hape në ekran të plotë')}
          onPress={() => setFull(true)}
          style={(s: Hover) => [styles.round, { top: 12, right: 12, backgroundColor: 'rgba(255,255,255,0.92)' }, s.hovered && { backgroundColor: '#FFFFFF', transform: [{ scale: 1.06 }] }]}>
          <Expand size={17} color="#1F2328" />
        </Pressable>
        {n > 1 && (
          <>
            <Pressable role="button" aria-label={t('Foto e mëparshme')} onPress={() => go(-1)} style={(s: Hover) => [styles.round, styles.sideL, s.hovered && styles.sideHover]}>
              <ChevronLeft size={20} color="#1F2328" />
            </Pressable>
            <Pressable role="button" aria-label={t('Foto tjetër')} onPress={() => go(1)} style={(s: Hover) => [styles.round, styles.sideR, s.hovered && styles.sideHover]}>
              <ChevronRight size={20} color="#1F2328" />
            </Pressable>
            <View pointerEvents="none" className="absolute bottom-3 right-3 px-2.5 py-1 rounded-[99px] bg-ink-70">
              <Text className="text-[13px] font-strong text-[#FFFFFF]">
                {i + 1} / {n}
              </Text>
            </View>
          </>
        )}
      </View>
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

      {full && <Viewer urls={urls} index={i} onIndex={setI} title={title} onClose={() => setFull(false)} />}
    </View>
  );
}

/** Full-screen photo: arrows, swipe, keyboard (← → Esc), and zoom (button, double tap, or pinch on phones). */
function Viewer({ urls, index, onIndex, title, onClose }: { urls: string[]; index: number; onIndex: (i: number) => void; title: string; onClose: () => void }) {
  const win = useWindowDimensions();
  const [zoom, setZoom] = useState(1);
  const n = urls.length;
  const go = (d: number) => {
    setZoom(1);
    onIndex((index + d + n) % n);
  };
  const swipe = useRef<{ x: number; t: number } | null>(null);
  const lastTap = useRef(0);

  // keyboard on web
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && n > 1) go(1);
      else if (e.key === 'ArrowLeft' && n > 1) go(-1);
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(4, z * 1.5));
      else if (e.key === '-') setZoom((z) => Math.max(1, z / 1.5));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const imgH = win.height - (n > 1 ? 170 : 110);
  const imgW = win.width - (win.width > 700 ? 140 : 0);

  function onRelease(e: GestureResponderEvent) {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.nativeEvent.pageX - s.x;
    if (zoom === 1 && n > 1 && Math.abs(dx) > 50 && Date.now() - s.t < 600) return go(dx < 0 ? 1 : -1);
    if (Math.abs(dx) < 8) {
      // double tap toggles zoom
      const now = Date.now();
      if (now - lastTap.current < 300) setZoom((z) => (z > 1 ? 1 : 2.5));
      lastTap.current = now;
    }
  }

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(12,14,17,0.985)' }}>
        <View className="flex-row items-center gap-2 px-4" style={{ height: 64 }}>
          <Text numberOfLines={1} className="flex-1 text-[15px] font-strong text-[#FFFFFF]">
            {title}
            {n > 1 ? `  ·  ${index + 1} / ${n}` : ''}
          </Text>
          <Pressable
            role="button"
            aria-label={t('Zvogëlo')}
            disabled={zoom <= 1}
            onPress={() => setZoom((z) => Math.max(1, z / 1.5))}
            style={(s: Hover) => [styles.dark, zoom <= 1 && { opacity: 0.35 }, s.hovered && styles.darkHover]}>
            <ZoomOut size={20} color="#FFFFFF" />
          </Pressable>
          <Pressable
            role="button"
            aria-label={t('Zmadho')}
            disabled={zoom >= 4}
            onPress={() => setZoom((z) => Math.min(4, z * 1.5))}
            style={(s: Hover) => [styles.dark, zoom >= 4 && { opacity: 0.35 }, s.hovered && styles.darkHover]}>
            <ZoomIn size={20} color="#FFFFFF" />
          </Pressable>
          <Pressable role="button" aria-label={t('Mbyll')} onPress={onClose} style={(s: Hover) => [styles.dark, s.hovered && styles.darkHover]}>
            <X size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ScrollView
            key={`${index}-${zoom > 1}`}
            style={{ width: imgW, height: imgH, flexGrow: 0 }}
            contentContainerStyle={{ width: imgW * zoom, height: imgH * zoom }}
            horizontal={false}
            maximumZoomScale={4}
            minimumZoomScale={1}
            bouncesZoom
            centerContent
            showsVerticalScrollIndicator={zoom > 1}
            showsHorizontalScrollIndicator={zoom > 1}>
            <ScrollView horizontal scrollEnabled={zoom > 1} showsHorizontalScrollIndicator={zoom > 1} contentContainerStyle={{ width: imgW * zoom, height: imgH * zoom }}>
              <View
                style={{ width: imgW * zoom, height: imgH * zoom }}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(e) => {
                  swipe.current = { x: e.nativeEvent.pageX, t: Date.now() };
                }}
                onResponderRelease={onRelease}>
                <Image source={{ uri: urls[index] }} style={{ width: imgW * zoom, height: imgH * zoom }} contentFit="contain" transition={120} accessibilityLabel={`${title}, foto ${index + 1}`} />
              </View>
            </ScrollView>
          </ScrollView>

          {n > 1 && (
            <>
              <Pressable role="button" aria-label={t('Foto e mëparshme')} onPress={() => go(-1)} style={(s: Hover) => [styles.dark, styles.navL, s.hovered && styles.darkHover]}>
                <ChevronLeft size={26} color="#FFFFFF" />
              </Pressable>
              <Pressable role="button" aria-label={t('Foto tjetër')} onPress={() => go(1)} style={(s: Hover) => [styles.dark, styles.navR, s.hovered && styles.darkHover]}>
                <ChevronRight size={26} color="#FFFFFF" />
              </Pressable>
            </>
          )}
        </View>

        {n > 1 && (
          <View className="flex-row justify-center gap-2" style={{ height: 90, paddingTop: 12 }}>
            {urls.map((u, k) => (
              <Pressable
                key={u}
                role="button"
                aria-label={`Foto ${k + 1}`}
                aria-current={k === index ? 'true' : undefined}
                onPress={() => {
                  setZoom(1);
                  onIndex(k);
                }}
                style={(s: Hover) => [styles.thumb, { borderColor: k === index ? '#FFFFFF' : 'transparent', opacity: k === index ? 1 : s.hovered ? 0.9 : 0.6 }]}>
                <Image source={{ uri: u }} style={StyleSheet.absoluteFill} contentFit="cover" />
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </Modal>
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
  round: { position: 'absolute', width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  sideL: { left: 12, top: '50%', marginTop: -19, backgroundColor: 'rgba(255,255,255,0.85)' },
  sideR: { right: 12, top: '50%', marginTop: -19, backgroundColor: 'rgba(255,255,255,0.85)' },
  sideHover: { backgroundColor: '#FFFFFF' },
  dark: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  darkHover: { backgroundColor: 'rgba(255,255,255,0.24)' },
  navL: { position: 'absolute', left: 16, top: '50%', marginTop: -22 },
  navR: { position: 'absolute', right: 16, top: '50%', marginTop: -22 },
});
