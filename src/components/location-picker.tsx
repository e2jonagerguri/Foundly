import { Check, LocateFixed, MapPin, Search } from 'lucide-react-native';
import { useImperativeHandle, useState, type Ref } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { Field } from '@/components/form';
import { MapPicker } from '@/components/map-picker';
import { CITY_CENTERS, KOSOVO, myPosition, nearestCity, placeName, searchPlace, type LatLng } from '@/lib/geo';
import { colors, font, tint } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

export type PlaceValue = { text: string; point: LatLng | null };

/** Lets the form move the map when the person picks a city. */
export type LocationPickerHandle = { focusCity: (city: string) => void };

/**
 * "Where": a text field that stays, plus a small map that opens on click.
 * Type a place and press Enter to move the map there, use the device's location,
 * then click (tap) the exact spot to save it. Clicking also fills in the street name.
 */
export function LocationPicker({
  label,
  placeholder,
  city,
  value,
  onChange,
  onCity,
  ref,
}: {
  ref?: Ref<LocationPickerHandle>;
  label: string;
  placeholder: string;
  city: string | null;
  value: PlaceValue;
  onChange: (v: PlaceValue) => void;
  /** called when the saved point is clearly in another city from the list */
  onCity?: (city: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<LatLng & { zoom: number }>(() =>
    value.point ? { ...value.point, zoom: 16 } : city && CITY_CENTERS[city] ? { ...CITY_CENTERS[city], zoom: 13 } : KOSOVO,
  );
  const [busy, setBusy] = useState<'search' | 'locate' | 'name' | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // Picking a city in the form opens the map on that city (called by the form, not on every render).
  useImperativeHandle(ref, () => ({
    focusCity(c: string) {
      const center = CITY_CENTERS[c];
      if (!center) return;
      setView({ ...center, zoom: 13 });
      setOpen(true);
      if (value.point && nearestCity(value.point) !== c) {
        onChange({ text: value.text, point: null });
        setNote(t('Harta kaloi në {city}. Kliko vendin e saktë atje.', { city: c }));
      } else setNote(null);
    },
  }));

  async function save(p: LatLng, fillName: boolean) {
    onChange({ text: value.text, point: p });
    setNote(null);
    const near = nearestCity(p);
    if (near && near !== city) onCity?.(near); // the pin is in another city: update the city, keep the map on the pin
    if (!fillName) return;
    setBusy('name');
    const name = await placeName(p);
    setBusy(null);
    if (name) onChange({ text: name, point: p });
  }

  async function find() {
    const q = value.text.trim();
    if (q.length < 3) return setNote(t('Shkruaj emrin e rrugës ose të vendit, pastaj shtyp Enter.'));
    setOpen(true);
    setBusy('search');
    setNote(null);
    try {
      const hit = await searchPlace(q, city);
      if (!hit) return setNote(t('Nuk e gjeta këtë vend. Lëviz hartën dhe kliko vetë vendin.'));
      setView({ lat: hit.lat, lng: hit.lng, zoom: 17 });
      setNote(t('Harta u zhvendos. Kliko vendin e saktë për ta ruajtur.'));
    } catch {
      setNote(t('Kërkimi nuk funksionoi tani. Kliko vendin në hartë.'));
    } finally {
      setBusy(null);
    }
  }

  async function locate() {
    setOpen(true);
    setBusy('locate');
    setNote(null);
    try {
      const p = await myPosition();
      setView({ ...p, zoom: 17 });
      await save(p, true);
    } catch (e) {
      setNote((e as Error).message || t('Nuk u gjet vendndodhja.'));
    } finally {
      setBusy((b) => (b === 'locate' ? null : b));
    }
  }

  return (
    <View style={styles.wrap}>
      <View>
        <Field
          label={label}
          placeholder={placeholder}
          value={value.text}
          onChangeText={(text) => onChange({ text, point: value.point })}
          onFocus={() => setOpen(true)}
          onSubmitEditing={find}
          returnKeyType="search"
          style={{ paddingRight: 52 }}
        />
        <Pressable role="button" aria-label={t('Kërko në hartë')} onPress={find} style={(s: Hover) => [styles.searchBtn, s.hovered && styles.searchBtnHover]}>
          {busy === 'search' ? <ActivityIndicator size="small" color={colors.primary} /> : <Search size={18} color={colors.primary} />}
        </Pressable>
      </View>

      {!open ? (
        <Pressable role="button" onPress={() => setOpen(true)} style={(s: Hover) => [styles.openBtn, s.hovered && styles.openBtnHover]}>
          <MapPin size={18} color={colors.primary} />
          <Text style={styles.openText}>{value.point ? t('Vendi është shënuar në hartë. Ndrysho') : t('Shëno vendin në hartë')}</Text>
        </Pressable>
      ) : (
        <View style={styles.mapArea}>
          <View style={styles.tools}>
            <Pressable role="button" onPress={locate} style={(s: Hover) => [styles.tool, s.hovered && styles.toolHover]}>
              {busy === 'locate' ? <ActivityIndicator size="small" color={colors.primary} /> : <LocateFixed size={18} color={colors.primary} />}
              <Text style={styles.toolText}>{t('Përdor vendndodhjen time')}</Text>
            </Pressable>
            <Text style={styles.help}>{t('ose kliko vendin në hartë')}</Text>
          </View>
          <MapPicker center={view} marker={value.point} onPick={(p) => save(p, true)} />
          <View style={styles.status} aria-live="polite">
            {value.point ? (
              <>
                <Check size={16} color={colors.found} />
                <Text style={styles.statusText}>
                  {busy === 'name' ? t('Vendi u ruajt. Po gjej emrin e rrugës…') : t('Vendi u ruajt në hartë. Mund ta ndryshosh duke klikuar diku tjetër.')}
                </Text>
              </>
            ) : (
              <Text style={styles.statusText}>{t('Ende pa vend në hartë. Është opsionale, por ndihmon shumë.')}</Text>
            )}
          </View>
          {note && <Text style={styles.note}>{note}</Text>}
          {value.point && (
            <Pressable role="button" onPress={() => onChange({ text: value.text, point: null })} style={styles.clear}>
              <Text style={styles.clearText}>{t('Hiqe pikën nga harta')}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  searchBtn: { position: 'absolute', right: 4, bottom: 4, width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  searchBtnHover: { backgroundColor: colors.primaryLight },
  openBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: tint(0.45), backgroundColor: colors.primaryLight },
  openBtnHover: { borderColor: colors.primary },
  openText: { fontSize: 15, fontFamily: font.medium, color: colors.primary },
  mapArea: { gap: 10 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.primaryLight },
  toolHover: { backgroundColor: colors.primaryTint },
  toolText: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  help: { fontSize: 14, fontFamily: font.regular, color: colors.text },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusText: { flex: 1, fontSize: 14, fontFamily: font.regular, color: colors.text },
  note: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  clear: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  clearText: { fontSize: 14, fontFamily: font.medium, color: colors.lost, textDecorationLine: 'underline' },
});
