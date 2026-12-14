import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type MapPressEvent } from 'react-native-maps';

import type { LatLng } from '@/lib/geo';
import { colors } from '@/theme';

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
export function MapPicker({ center, marker, onPick, height = 240 }: MapPickerProps) {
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
  box: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(43,47,54,0.12)' },
});
