import { Image } from 'expo-image';
import { Camera, ImagePlus, Star, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { MAX_PHOTOS, pickPhotos, type LocalPhoto } from '@/lib/photos';
import { colors, font, ink, tint } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/**
 * Up to 3 photos: add from the library (or the camera on phones), remove, and make one the main photo.
 * The first photo is the one shown on cards.
 */
export function PhotoPicker({ value, onChange, warning }: { value: LocalPhoto[]; onChange: (v: LocalPhoto[]) => void; warning?: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const room = MAX_PHOTOS - value.length;

  async function add(source: 'library' | 'camera') {
    setBusy(true);
    setError(null);
    try {
      const picked = await pickPhotos(room, source);
      if (picked.length) onChange([...value, ...picked].slice(0, MAX_PHOTOS));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const remove = (i: number) => onChange(value.filter((_, j) => j !== i));
  const makeMain = (i: number) => onChange([value[i]!, ...value.filter((_, j) => j !== i)]);

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.label} nativeID="photos-label">
          {t('Foto')}
        </Text>
        <Text style={styles.count}>
          {t('{n} nga {max}', { n: value.length, max: MAX_PHOTOS })}
        </Text>
      </View>

      <View style={styles.grid} role="list" aria-labelledby="photos-label">
        {value.map((p, i) => (
          <View key={p.uri} style={styles.tile} role="listitem">
            <Image source={{ uri: p.uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`Foto ${i + 1}`} />
            {i === 0 ? (
              <View style={styles.mainTag}>
                <Star size={12} color={colors.onPrimary} fill={colors.onPrimary} />
                <Text style={styles.mainTagText}>{t('Kryesore')}</Text>
              </View>
            ) : (
              <Pressable role="button" aria-label={t('Bëje foton {n} kryesore', { n: i + 1 })} onPress={() => makeMain(i)} style={(s: Hover) => [styles.makeMain, s.hovered && { opacity: 1 }]}>
                <Text style={styles.makeMainText}>{t('Bëje kryesore')}</Text>
              </Pressable>
            )}
            <Pressable role="button" aria-label={`Hiq foton ${i + 1}`} onPress={() => remove(i)} style={(s: Hover) => [styles.remove, s.hovered && { backgroundColor: ink(0.85) }]}>
              <X size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        ))}

        {room > 0 && (
          <Pressable
            role="button"
            aria-label={t('Shto foto')}
            disabled={busy}
            onPress={() => add('library')}
            style={(s: Hover) => [styles.tile, styles.add, s.hovered && styles.addHover, s.pressed && { transform: [{ scale: 0.98 }] }]}>
            {busy ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <ImagePlus size={24} color={colors.primary} />
                <Text style={styles.addText}>{value.length ? t('Shto edhe') : t('Shto foto')}</Text>
              </>
            )}
          </Pressable>
        )}
      </View>

      {room > 0 && Platform.OS !== 'web' && (
        <Pressable role="button" onPress={() => add('camera')} style={(s: Hover) => [styles.camera, s.hovered && styles.addHover]}>
          <Camera size={18} color={colors.primary} />
          <Text style={styles.addText}>{t('Bëj foto me kamerë')}</Text>
        </Pressable>
      )}

      <Text style={styles.hint}>{t('Një foto e qartë e ndihmon pronarin ta njohë sendin menjëherë. Fotot zvogëlohen para se të ngarkohen.')}</Text>
      {warning && <Text style={styles.warning}>{warning}</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  count: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  grid: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, aspectRatio: 1, maxWidth: 160, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.sunken },
  add: { alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: tint(0.45), backgroundColor: colors.primaryLight },
  addHover: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  addText: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  mainTag: { position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, backgroundColor: colors.primary },
  mainTagText: { fontSize: 12, fontFamily: font.medium, color: colors.onPrimary },
  makeMain: { position: 'absolute', left: 6, right: 6, bottom: 6, minHeight: 32, borderRadius: 99, backgroundColor: colors.glassCard, alignItems: 'center', justifyContent: 'center', opacity: 0.95 },
  makeMainText: { fontSize: 12, fontFamily: font.medium, color: colors.text },
  remove: { position: 'absolute', top: 6, right: 6, width: 36, height: 36, borderRadius: 18, backgroundColor: ink(0.6), alignItems: 'center', justifyContent: 'center' },
  camera: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.primaryLight },
  hint: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  warning: { fontSize: 14, lineHeight: 20, fontFamily: font.medium, color: colors.text, padding: 12, borderRadius: 12, backgroundColor: colors.sunken },
  error: { fontSize: 14, fontFamily: font.regular, color: colors.lost },
});
