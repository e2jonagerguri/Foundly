import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from './supabase';
import { t } from './i18n';
import { friendly } from './errors';

export const MAX_PHOTOS = 3;
const BUCKET = 'item-photos';
const MAX_SIDE = 2048; // px, longest side after resizing

/** A photo in the form. `path` is set for one already stored with the post (editing). */
export type LocalPhoto = { uri: string; width: number; height: number; path?: string; redacted?: boolean };

/** The stored photos of a post, ready for the photo picker. */
export const storedPhotos = (paths: string[]): LocalPhoto[] => paths.map((p) => ({ uri: photoUrl(p), width: 0, height: 0, path: p }));

/** Opens the photo library (several at once) or, on phones, the camera. Returns at most `room` photos. */
export async function pickPhotos(room: number, source: 'library' | 'camera' = 'library'): Promise<LocalPhoto[]> {
  if (room <= 0) return [];
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error(t('Lejo kamerën te cilësimet e telefonit, pastaj provo sërish.'));
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsMultipleSelection: source === 'library' && room > 1,
    selectionLimit: room,
    quality: 1,
    exif: false,
  };
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled) return [];
  return res.assets.slice(0, room).map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
}

/** Smaller JPEG for upload: longest side 2048px, ~85% quality (text on the photo stays readable). Strips location data from the photo. */
async function shrink(p: LocalPhoto): Promise<string> {
  const ctx = ImageManipulator.manipulate(p.uri);
  if (Math.max(p.width, p.height) > MAX_SIDE) {
    ctx.resize(p.width >= p.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  return out.uri;
}

const randomName = () => `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

/**
 * Uploads the photos to Supabase Storage under <userId>/ and returns their paths for items.photos.
 * Demo mode keeps the local addresses instead.
 */
export async function uploadPhotos(userId: string, photos: LocalPhoto[]): Promise<string[]> {
  const done: string[] = [];
  try {
    for (const p of photos) {
      if (p.path) {
        done.push(p.path); // already stored: keep it as it is
        continue;
      }
      const uri = await shrink(p);
      if (!supabase) {
        done.push(uri);
        continue;
      }
      const body = await (await fetch(uri)).arrayBuffer();
      const path = `${userId}/${randomName()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: 'image/jpeg', upsert: false });
      if (error) throw new Error(`${t('Fotoja nuk u ngarkua.')} ${friendly(error.message)}`);
      done.push(path);
    }
    return done;
  } catch (e) {
    await removePhotos(done.filter((d) => !photos.some((p) => p.path === d))); // don't leave half an upload behind
    throw e;
  }
}

export async function removePhotos(paths: string[]): Promise<void> {
  const stored = paths.filter((p) => !isLocal(p));
  if (!supabase || stored.length === 0) return;
  await supabase.storage.from(BUCKET).remove(stored);
}

const isLocal = (p: string) => /^(blob:|data:|file:|https?:)/.test(p);

/** The address to show a stored photo. */
export function photoUrl(path: string): string {
  if (isLocal(path) || !supabase) return path;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
