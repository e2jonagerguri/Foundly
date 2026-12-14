import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type LatLng = { lat: number; lng: number };

/** Whole of Kosovo, for the map's first view. */
export const KOSOVO: LatLng & { zoom: number } = { lat: 42.58, lng: 20.9, zoom: 8 };

/** City centres, so the map opens on the city picked in the form. */
export const CITY_CENTERS: Record<string, LatLng> = {
  Prishtinë: { lat: 42.6629, lng: 21.1655 },
  Prizren: { lat: 42.2139, lng: 20.7397 },
  Pejë: { lat: 42.6593, lng: 20.2887 },
  Gjakovë: { lat: 42.3803, lng: 20.4308 },
  Ferizaj: { lat: 42.3702, lng: 21.1553 },
  Gjilan: { lat: 42.4635, lng: 21.4694 },
  Mitrovicë: { lat: 42.8914, lng: 20.866 },
};

// OpenStreetMap's free search (Nominatim). Fair use: one request at a time, only when the user asks.
const NOMINATIM = 'https://nominatim.openstreetmap.org';
const headers: Record<string, string> = { 'Accept-Language': 'sq,en' };
if (Platform.OS !== 'web') headers['User-Agent'] = 'Foundly/1.0 (lost and found, Kosovo)';

/** Finds a place by name, preferring Kosovo (and the chosen city when given). */
export async function searchPlace(query: string, city?: string | null): Promise<(LatLng & { label: string }) | null> {
  const q = city && !query.toLowerCase().includes(city.toLowerCase()) ? `${query}, ${city}` : query;
  const url = `${NOMINATIM}/search?format=jsonv2&limit=1&countrycodes=xk&q=${encodeURIComponent(q)}`;
  let res = await fetch(url, { headers });
  let data = (await res.json()) as { lat: string; lon: string; display_name: string }[];
  if (!data.length && q !== query) {
    // try without the city added
    res = await fetch(`${NOMINATIM}/search?format=jsonv2&limit=1&countrycodes=xk&q=${encodeURIComponent(query)}`, { headers });
    data = await res.json();
  }
  const hit = data[0];
  return hit ? { lat: Number(hit.lat), lng: Number(hit.lon), label: shortLabel(hit.display_name) } : null;
}

/** A short street-level name for a point, e.g. "Rruga Nëna Terezë, Prishtinë". */
export async function placeName(p: LatLng): Promise<string | null> {
  try {
    const res = await fetch(`${NOMINATIM}/reverse?format=jsonv2&zoom=17&lat=${p.lat}&lon=${p.lng}`, { headers });
    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const a = data.address ?? {};
    const street = a.road ?? a.pedestrian ?? a.square ?? a.park ?? a.amenity ?? a.neighbourhood ?? a.suburb;
    const town = a.city ?? a.town ?? a.village ?? a.municipality;
    const parts = [street, town].filter(Boolean);
    return parts.length ? parts.join(', ') : data.display_name ? shortLabel(data.display_name) : null;
  } catch {
    return null;
  }
}

function shortLabel(name: string) {
  return name.split(',').slice(0, 2).map((s) => s.trim()).join(', ');
}

/** The device's position, after asking permission. Throws a message the user can read. */
export async function myPosition(): Promise<LatLng> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') throw new Error('Lejo vendndodhjen në shfletues ose në telefon, pastaj provo sërish.');
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { lat: pos.coords.latitude, lng: pos.coords.longitude };
}

/** Nearest city in the form's list, to keep the city chips in step with the map. */
export function nearestCity(p: LatLng): string | null {
  let best: string | null = null;
  let bestD = Infinity;
  for (const [name, c] of Object.entries(CITY_CENTERS)) {
    const d = (c.lat - p.lat) ** 2 + (c.lng - p.lng) ** 2;
    if (d < bestD) {
      bestD = d;
      best = name;
    }
  }
  return bestD < 0.03 ? best : null; // ~15 km
}
