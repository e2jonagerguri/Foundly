import Constants from 'expo-constants';
import { MapPin } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, type MapPressEvent } from 'react-native-maps';

import type { LatLng } from '@/lib/geo';
import { t } from '@/lib/i18n';
import { colors, font, ink } from '@/theme';

// Android's map needs a Google Maps key in the build (app.config.js reads GOOGLE_MAPS_API_KEY).
// Without one the map would crash, so the app shows a simple card that opens the phone's map app instead.
const ANDROID_NO_KEY = Platform.OS === 'android' && !(Constants.expoConfig?.android?.config?.googleMaps?.apiKey ?? '');

export type MapPickerProps = {
  /** where the map looks */
  center: LatLng & { zoom: number };
  /** the saved point, if any */
  marker: LatLng | null;
  onPick: (p: LatLng) => void;
  height?: number;
};

const zoomToDelta = (zoom: number) => 360 / 2 ** zoom;

/** Phones: Apple Maps on iPhone, Google Maps on Android (react-native-maps). Tap to drop the pin. */
export function MapPicker(props: MapPickerProps) {
  return ANDROID_NO_KEY ? <NoMap {...props} /> : <NativeMap {...props} />;
}

function NoMap({ center, marker, height = 240 }: MapPickerProps) {
  const p = marker ?? center;
  return (
    <Pressable role="link" onPress={() => Linking.openURL(`geo:${p.lat},${p.lng}?q=${p.lat},${p.lng}`)} style={[styles.box, styles.noMap, { height: Math.min(height, 140) }]}>
      <MapPin size={22} color={colors.primary} />
      <Text style={styles.noMapText}>{marker ? t('Hape vendin në aplikacionin e hartës') : t('Harta nuk është e disponueshme këtu. Shkruaj vendin ose përdor vendndodhjen tënde.')}</Text>
    </Pressable>
  );
}

function NativeMap({ center, marker, onPick, height = 240 }: MapPickerProps) {
  const map = useRef<MapView>(null);

  useEffect(() => {
    const d = zoomToDelta(center.zoom);
    map.current?.animateToRegion({ latitude: center.lat, longitude: center.lng, latitudeDelta: d, longitudeDelta: d }, 400);
  }, [center.lat, center.lng, center.zoom]);

  const d = zoomToDelta(center.zoom);
  return (
    <View style={[styles.box, { height }]}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: d, longitudeDelta: d }}
        onPress={(e: MapPressEvent) => onPick({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}
        showsUserLocation
        toolbarEnabled={false}>
        {marker && <Marker coordinate={{ latitude: marker.lat, longitude: marker.lng }} pinColor={colors.primary} />}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: ink(0.12) },
  noMap: { alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, backgroundColor: colors.card },
  noMapText: { fontSize: 14, lineHeight: 20, fontFamily: font.medium, color: colors.text, textAlign: 'center' },
});
