import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LatLng } from '@/lib/geo';
import { colors, ink } from '@/theme';
import { t } from '@/lib/i18n';

export type MapPickerProps = {
  center: LatLng & { zoom: number };
  marker: LatLng | null;
  onPick: (p: LatLng) => void;
  height?: number;
};

// A pin drawn in CSS, so no image files are needed.
const pin = L.divIcon({
  className: 'foundly-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:${colors.primary};transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.25)"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

/** Computers and phone browsers: OpenStreetMap with Leaflet. Click to drop the pin. */
export function MapPicker({ center, marker, onPick, height = 240 }: MapPickerProps) {
  const host = useRef<HTMLElement | null>(null);
  const map = useRef<L.Map | null>(null);
  const dot = useRef<L.Marker | null>(null);
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });

  // create the map once
  useEffect(() => {
    const el = host.current;
    if (!el || map.current) return;
    const m = L.map(el, { zoomControl: true, attributionControl: true }).setView([center.lat, center.lng], center.zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => pick.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    // the box may have been hidden while laying out
    setTimeout(() => m.invalidateSize(), 50);
    return () => {
      m.remove();
      map.current = null;
      dot.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // move the view
  useEffect(() => {
    map.current?.flyTo([center.lat, center.lng], center.zoom, { duration: 0.6 });
  }, [center.lat, center.lng, center.zoom]);

  // show the saved point
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!marker) {
      dot.current?.remove();
      dot.current = null;
      return;
    }
    if (dot.current) dot.current.setLatLng([marker.lat, marker.lng]);
    else dot.current = L.marker([marker.lat, marker.lng], { icon: pin, keyboard: false }).addTo(m);
  }, [marker]);

  return (
    <View
      ref={(n) => {
        host.current = n as unknown as HTMLElement | null;
      }}
      style={[styles.box, { height }]}
      aria-label={t('Harta: kliko vendin')}
    />
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: ink(0.12), zIndex: 0 },
});
