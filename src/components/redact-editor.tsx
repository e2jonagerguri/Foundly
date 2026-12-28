import { Image } from "expo-image";
import { Eraser, Undo2, X } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type PressableStateCallbackType,
  type ViewInstance,
} from "react-native";
import { captureRef } from "react-native-view-shot";

import { Button } from "@/components/button";
import { useT } from "@/lib/i18n";
import type { LocalPhoto } from "@/lib/photos";

type Hover = PressableStateCallbackType & { hovered?: boolean };
/** A box in the photo, as fractions of its width and height (0–1), so it fits any size. */
type Box = { x: number; y: number; w: number; h: number };

/**
 * Cover parts of a photo with solid black boxes: required for documents (name, photo, numbers), optional for anything else.
 * The boxes are burnt into a new image: what gets uploaded never contains the covered parts.
 * Solid black, not blur, because blur can sometimes be undone.
 */
export function RedactEditor({
  photo,
  title,
  onDone,
  onCancel,
}: {
  photo: LocalPhoto;
  title: string;
  onDone: (p: LocalPhoto) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const win = useWindowDimensions();
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [draft, setDraft] = useState<Box | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const shot = useRef<ViewInstance>(null);

  // the photo fitted into the space left for it
  const ratio =
    photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 4 / 3;
  const maxW = Math.min(win.width - 32, 900);
  const maxH = Math.max(220, win.height - 230);
  const w = Math.round(Math.min(maxW, maxH * ratio));
  const h = Math.round(w / ratio);

  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const at = (e: GestureResponderEvent) => ({
    x: clamp(e.nativeEvent.locationX / w),
    y: clamp(e.nativeEvent.locationY / h),
  });
  const boxFrom = (
    a: { x: number; y: number },
    b: { x: number; y: number },
  ): Box => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  });

  async function save() {
    setBusy(true);
    setError(null);
    try {
      onDone(await burnIn(photo, boxes, shot.current));
    } catch {
      setError(t("Fotoja nuk u ruajt. Provo sërish."));
    } finally {
      setBusy(false);
    }
  }

  const all = draft ? [...boxes, draft] : boxes;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View
        className="flex-1 items-center justify-center px-4 py-6"
        style={{ backgroundColor: "rgba(10,12,14,0.92)" }}
      >
        <View className="w-full max-w-[900px] flex-row items-center justify-between pb-3">
          <Text className="flex-1 text-[17px] font-strong text-[#FFFFFF]">
            {title}
          </Text>
          <Pressable
            role="button"
            aria-label={t("Mbyll")}
            onPress={onCancel}
            style={(s: Hover) => [
              {
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: "center",
                justifyContent: "center",
              },
              s.hovered && { backgroundColor: "rgba(255,255,255,0.12)" },
            ]}
          >
            <X size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* the photo with its boxes; drag to draw a box */}
        <View
          ref={shot}
          collapsable={false}
          style={{
            width: w,
            height: h,
            borderRadius: 4,
            overflow: "hidden",
            backgroundColor: "#000",
          }}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={(e) => {
            start.current = at(e);
            setDraft(null);
          }}
          onResponderMove={(e) =>
            start.current && setDraft(boxFrom(start.current, at(e)))
          }
          onResponderRelease={(e) => {
            if (start.current) {
              const b = boxFrom(start.current, at(e));
              if (b.w * w > 6 && b.h * h > 6) setBoxes((bs) => [...bs, b]);
            }
            start.current = null;
            setDraft(null);
          }}
          aria-label={t("Tërhiq mbi foto për të mbuluar një pjesë")}
        >
          <Image
            source={{ uri: photo.uri }}
            style={{ width: w, height: h }}
            contentFit="fill"
            pointerEvents="none"
          />
          {all.map((b, i) => (
            <View
              key={i}
              pointerEvents="none"
              style={{
                position: "absolute",
                left: b.x * w,
                top: b.y * h,
                width: b.w * w,
                height: b.h * h,
                backgroundColor: "#000",
              }}
            />
          ))}
        </View>

        <View className="w-full max-w-[900px] flex-row flex-wrap items-center gap-2 pt-4">
          <Pressable
            role="button"
            disabled={!boxes.length}
            onPress={() => setBoxes((bs) => bs.slice(0, -1))}
            style={(s: Hover) => [
              toolStyle,
              !boxes.length && { opacity: 0.4 },
              s.hovered && { backgroundColor: "rgba(255,255,255,0.18)" },
            ]}
          >
            <Undo2 size={16} color="#FFFFFF" />
            <Text className="text-[14px] font-strong text-[#FFFFFF]">
              {t("Zhbëj")}
            </Text>
          </Pressable>
          <Pressable
            role="button"
            disabled={!boxes.length}
            onPress={() => setBoxes([])}
            style={(s: Hover) => [
              toolStyle,
              !boxes.length && { opacity: 0.4 },
              s.hovered && { backgroundColor: "rgba(255,255,255,0.18)" },
            ]}
          >
            <Eraser size={16} color="#FFFFFF" />
            <Text className="text-[14px] font-strong text-[#FFFFFF]">
              {t("Pastro")}
            </Text>
          </Pressable>
          <View className="flex-1" />
          {error && (
            <Text className="text-[14px] font-body text-[#FFB4B4]">
              {error}
            </Text>
          )}
          <Button
            label={t("Ruaj foton")}
            loading={busy}
            disabled={!boxes.length}
            onPress={save}
          />
        </View>
      </View>
    </Modal>
  );
}

const toolStyle = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 6,
  height: 40,
  paddingHorizontal: 14,
  borderRadius: 999,
  backgroundColor: "rgba(255,255,255,0.1)",
  borderWidth: 1,
  borderColor: "rgba(255,255,255,0.18)",
};

/** Makes the new image with the boxes as part of it. */
async function burnIn(
  photo: LocalPhoto,
  boxes: Box[],
  view: ViewInstance | null,
): Promise<LocalPhoto> {
  if (Platform.OS === "web") {
    // web: draw the full-size photo and the boxes on a canvas
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new window.Image();
      i.crossOrigin = "anonymous";
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = photo.uri;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0);
    ctx.fillStyle = "#000";
    for (const b of boxes)
      ctx.fillRect(
        Math.floor(b.x * canvas.width) - 1,
        Math.floor(b.y * canvas.height) - 1,
        Math.ceil(b.w * canvas.width) + 2,
        Math.ceil(b.h * canvas.height) + 2,
      );
    return {
      uri: canvas.toDataURL("image/jpeg", 0.92),
      width: canvas.width,
      height: canvas.height,
      redacted: true,
    };
  }
  // phones: capture the edited view (the photo and its boxes) as a new picture
  if (!view) throw new Error("view");
  const scale = Math.min(
    1,
    1600 / Math.max(photo.width || 1600, photo.height || 1600),
  );
  const width = Math.round((photo.width || 1600) * scale);
  const height = Math.round((photo.height || 1200) * scale);
  const uri = await captureRef(
    view as unknown as Parameters<typeof captureRef>[0],
    { format: "jpg", quality: 0.92, result: "tmpfile", width, height },
  );
  return { uri, width, height, redacted: true };
}
