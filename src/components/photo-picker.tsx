import { Image } from "expo-image";
import { Camera, EyeOff, ImagePlus, Star, X } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableStateCallbackType,
} from "react-native";

import { RedactEditor } from "@/components/redact-editor";
import { MAX_PHOTOS, pickPhotos, type LocalPhoto } from "@/lib/photos";
import { colors, ink, tint } from "@/theme";
import { t } from "@/lib/i18n";

type Hover = PressableStateCallbackType & { hovered?: boolean };

/**
 * Up to 3 photos: add from the library (or the camera on phones), remove, and make one the main photo.
 * The first photo is the one shown on cards.
 */
export function PhotoPicker({
  value,
  onChange,
  warning,
  redact,
}: {
  value: LocalPhoto[];
  onChange: (v: LocalPhoto[]) => void;
  warning?: string | null;
  redact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // documents: each new photo opens the cover editor first; `queue` holds the ones still to cover
  const [queue, setQueue] = useState<LocalPhoto[]>([]);
  const [fixing, setFixing] = useState<number | null>(null); // an already added photo being covered
  const room = MAX_PHOTOS - value.length;

  async function add(source: "library" | "camera") {
    setBusy(true);
    setError(null);
    try {
      const picked = await pickPhotos(room, source);
      if (picked.length) {
        if (redact) setQueue(picked.slice(0, room));
        else onChange([...value, ...picked].slice(0, MAX_PHOTOS));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const remove = (i: number) => onChange(value.filter((_, j) => j !== i));
  const makeMain = (i: number) =>
    onChange([value[i]!, ...value.filter((_, j) => j !== i)]);

  return (
    <View className="gap-2.5">
      <View className="flex-row items-baseline justify-between">
        <Text
          className="text-[14px] font-strong text-text"
          nativeID="photos-label"
        >
          {t("Foto")}
        </Text>
        <Text className="text-[13px] font-body text-muted">
          {t("{n} nga {max}", { n: value.length, max: MAX_PHOTOS })}
        </Text>
      </View>

      <View
        className="flex-row gap-2.5"
        role="list"
        aria-labelledby="photos-label"
      >
        {value.map((p, i) => (
          <View
            key={p.uri}
            className="flex-1 aspect-[1] max-w-[160px] rounded-[16px] overflow-hidden bg-sunken"
            role="listitem"
          >
            <Image
              source={{ uri: p.uri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              accessibilityLabel={`Foto ${i + 1}`}
            />
            {i === 0 ? (
              <View className="absolute left-2 bottom-2 flex-row items-center gap-1 px-2 py-1 rounded-[99px] bg-primary">
                <Star
                  size={12}
                  color={colors.onPrimary}
                  fill={colors.onPrimary}
                />
                <Text className="text-[12px] font-strong text-on-primary">
                  {t("Kryesore")}
                </Text>
              </View>
            ) : (
              <Pressable
                role="button"
                aria-label={t("Bëje foton {n} kryesore", { n: i + 1 })}
                onPress={() => makeMain(i)}
                style={(s: Hover) => [
                  styles.makeMain,
                  s.hovered && { opacity: 1 },
                ]}
              >
                <Text className="text-[12px] font-strong text-text">
                  {t("Bëje kryesore")}
                </Text>
              </Pressable>
            )}
            {!p.path &&
              (p.redacted ? (
                <Pressable
                  role="button"
                  aria-label={t("Mbulo edhe diçka")}
                  onPress={() => setFixing(i)}
                  className="absolute left-2 top-2 flex-row items-center gap-1 px-2 py-1 rounded-[99px] bg-found"
                >
                  <EyeOff size={12} color="#FFFFFF" />
                  <Text className="text-[12px] font-strong text-[#FFFFFF]">
                    {t("E mbuluar")}
                  </Text>
                </Pressable>
              ) : redact ? (
                <Pressable
                  role="button"
                  onPress={() => setFixing(i)}
                  style={(s: Hover) => [
                    styles.cover,
                    s.hovered && { opacity: 0.9 },
                  ]}
                >
                  <EyeOff size={14} color="#FFFFFF" />
                  <Text className="text-[13px] font-strong text-[#FFFFFF]">
                    {t("Mbulo të dhënat")}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  role="button"
                  aria-label={t("Mbulo një pjesë të fotos {n}", { n: i + 1 })}
                  onPress={() => setFixing(i)}
                  style={(s: Hover) => [
                    styles.coverOpt,
                    s.hovered && { backgroundColor: colors.card },
                  ]}
                >
                  <EyeOff size={13} color={colors.text} />
                  <Text className="text-[12px] font-strong text-text">
                    {t("Mbulo")}
                  </Text>
                </Pressable>
              ))}
            <Pressable
              role="button"
              aria-label={`Hiq foton ${i + 1}`}
              onPress={() => remove(i)}
              style={(s: Hover) => [
                styles.remove,
                s.hovered && { backgroundColor: ink(0.85) },
              ]}
            >
              <X size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        ))}

        {room > 0 && (
          <Pressable
            role="button"
            aria-label={t("Shto foto")}
            disabled={busy}
            onPress={() => add("library")}
            style={(s: Hover) => [
              styles.tile,
              styles.add,
              s.hovered && styles.addHover,
              s.pressed && { transform: [{ scale: 0.98 }] },
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <ImagePlus size={24} color={colors.primary} />
                <Text className="text-[14px] font-strong text-primary">
                  {value.length ? t("Shto edhe") : t("Shto foto")}
                </Text>
              </>
            )}
          </Pressable>
        )}
      </View>

      {room > 0 && Platform.OS !== "web" && (
        <Pressable
          role="button"
          onPress={() => add("camera")}
          style={(s: Hover) => [styles.camera, s.hovered && styles.addHover]}
        >
          <Camera size={18} color={colors.primary} />
          <Text className="text-[14px] font-strong text-primary">
            {t("Bëj foto me kamerë")}
          </Text>
        </Pressable>
      )}

      {warning && (
        <Text className="text-[14px] leading-[20px] font-strong text-text p-3 rounded-[12px] bg-sunken">
          {warning}
        </Text>
      )}
      {error && (
        <Text className="text-[14px] font-body text-lost">{error}</Text>
      )}

      {queue.length > 0 && (
        <RedactEditor
          key={queue[0]!.uri}
          photo={queue[0]!}
          title={t("Mbulo emrin, foton dhe numrat")}
          onDone={(covered) => {
            onChange([...value, covered].slice(0, MAX_PHOTOS));
            setQueue((q) => q.slice(1));
          }}
          onCancel={() => setQueue((q) => q.slice(1))} // not covered: not added
        />
      )}
      {fixing !== null && value[fixing] && (
        <RedactEditor
          photo={value[fixing]!}
          title={
            redact
              ? t("Mbulo emrin, foton dhe numrat")
              : t("Mbulo atë që s’do të shihet")
          }
          onDone={(covered) => {
            onChange(value.map((p, j) => (j === fixing ? covered : p)));
            setFixing(null);
          }}
          onCancel={() => setFixing(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  coverOpt: {
    position: "absolute",
    left: 8,
    top: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    minHeight: 30,
    borderRadius: 99,
    backgroundColor: colors.glassCard,
  },
  cover: {
    position: "absolute",
    left: 8,
    right: 8,
    top: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.lost,
  },
  tile: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 160,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: colors.sunken,
  },
  add: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: tint(0.45),
    backgroundColor: colors.primaryLight,
  },
  addHover: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  makeMain: {
    position: "absolute",
    left: 6,
    right: 6,
    bottom: 6,
    minHeight: 32,
    borderRadius: 99,
    backgroundColor: colors.glassCard,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.95,
  },
  remove: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ink(0.6),
    alignItems: "center",
    justifyContent: "center",
  },
  camera: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.primaryLight,
  },
});
