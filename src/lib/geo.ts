import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type LatLng = { lat: number; lng: number };

/** Whole of Kosovo, for the map's first view. */
export const KOSOVO: LatLng & { zoom: number } = { lat: 42.58, lng: 20.9, zoom: 8 };

/** Centres of Kosovo's municipalities, so the map can fly to the city picked in the form. */
export const CITY_CENTERS: Record<string, LatLng> = {
  Prishtinë: { lat: 42.6629, lng: 21.1655 },
  Prizren: { lat: 42.2139, lng: 20.7397 },
  Pejë: { lat: 42.6593, lng: 20.2887 },
  Gjakovë: { lat: 42.3803, lng: 20.4308 },
  Ferizaj: { lat: 42.3702, lng: 21.1553 },
  Gjilan: { lat: 42.4635, lng: 21.4694 },
  Mitrovicë: { lat: 42.8914, lng: 20.866 },
  Podujevë: { lat: 42.9106, lng: 21.1931 },
  Vushtrri: { lat: 42.8231, lng: 20.9675 },
  Suharekë: { lat: 42.3586, lng: 20.825 },
  Rahovec: { lat: 42.3994, lng: 20.6547 },
  Drenas: { lat: 42.6261, lng: 20.8939 },
  Lipjan: { lat: 42.5217, lng: 21.1258 },
  Malishevë: { lat: 42.4831, lng: 20.7458 },
  Kamenicë: { lat: 42.5781, lng: 21.5803 },
  Viti: { lat: 42.3214, lng: 21.3581 },
  Deçan: { lat: 42.5402, lng: 20.2878 },
  Istog: { lat: 42.7808, lng: 20.4875 },
  Klinë: { lat: 42.6203, lng: 20.5778 },
  Skënderaj: { lat: 42.7381, lng: 20.7889 },
  Dragash: { lat: 42.0625, lng: 20.6533 },
  'Fushë Kosovë': { lat: 42.6381, lng: 21.0961 },
  Kaçanik: { lat: 42.2317, lng: 21.2589 },
  Shtime: { lat: 42.4331, lng: 21.0397 },
  Obiliq: { lat: 42.6869, lng: 21.0703 },
  Novobërdë: { lat: 42.6164, lng: 21.4339 },
  Graçanicë: { lat: 42.5986, lng: 21.1936 },
  'Han i Elezit': { lat: 42.1503, lng: 21.2964 },
  Junik: { lat: 42.4761, lng: 20.2775 },
  Mamushë: { lat: 42.3253, lng: 20.7244 },
  Shtërpcë: { lat: 42.2394, lng: 21.0272 },
  Kllokot: { lat: 42.37, lng: 21.3753 },
  Partesh: { lat: 42.4019, lng: 21.4336 },
  Ranillug: { lat: 42.4919, lng: 21.5986 },
  'Zubin Potok': { lat: 42.9144, lng: 20.6897 },
  Zveçan: { lat: 42.9075, lng: 20.8403 },
  Leposaviq: { lat: 43.1036, lng: 20.8028 },
  'Mitrovicë e Veriut': { lat: 42.895, lng: 20.865 },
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
  return bestD < 0.012 ? best : null; // within ~10 km of a municipality centre
}
