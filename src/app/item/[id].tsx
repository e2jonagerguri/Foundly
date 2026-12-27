import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, Check, Clock, EyeOff, Flag, KeyRound, MapPin, Package, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Ground } from '@/components/brand';
import { Button } from '@/components/button';
import { MapPicker } from '@/components/map-picker';
import { PhotoGallery } from '@/components/photo-gallery';
import { UserTopNav } from '@/components/top-nav';
import { BackButton } from '@/components/screen';
import { KindTag, StatusTag } from '@/components/tag';
import { describeWhen } from '@/components/when-picker';
import { useQuery } from '@/hooks/use-query';
import { closeReportsForItem, deleteItem, getItem, reportItem, setItemStatus, startConversation } from '@/lib/api';
import { OwnerActions } from '@/components/owner-actions';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import { colors, font, panel, type } from '@/theme';
import { t } from '@/lib/i18n';

const HOLDER_TEXT = { finder: t('Sendi është te personi që e gjeti'), police: t('Sendi është dorëzuar në Polici'), business: t('Sendi është te një biznes') };

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const { data: item, loading, reload } = useQuery(`item|${id}`, () => getItem(Number(id)));
  const { wide, tablet, pad } = useLayout();
  const [opening, setOpening] = useState(false);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;
  if (!item) {
    return (
      <SafeAreaView style={styles.safe}>
        <View className="flex-1 w-full" style={{ padding: 20, gap: 16, justifyContent: 'center' }}>
          <Text style={type.title}>{t('Postimi nuk u gjet')}</Text>
          <Text className="text-[16px] leading-[23px] font-body text-text">{t('Mund të jetë fshirë, ose pret ende miratimin e adminit.')}</Text>
          <Button label={t('Kthehu te postimet')} variant="secondary" onPress={() => router.replace('/home')} />
        </View>
      </SafeAreaView>
    );
  }

  const lost = item.kind === 'lost';
  const mine = profile?.id === item.owner_id;
  const ownerName = item.owner?.full_name ?? t('Përdorues');
  const admin = profile?.role === 'admin';

  const adminDo = async (action: () => Promise<void>, done: string) => {
    try {
      await action();
      notify(done, undefined, 'success');
      reload();
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {wide && profile && <UserTopNav />}
      <View className="flex-1 w-full">
        <ScrollView contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 32 }}>
          <View className="pt-3 pb-3 items-start">
            <BackButton />
          </View>
          <View style={wide ? styles.split : undefined}>
            {item.photos.length > 0 ? (
              <View style={wide ? { flex: 1 } : undefined}>
                <PhotoGallery photos={item.photos} title={item.title} style={wide ? { height: 460 } : tablet ? { height: 360 } : { height: 280 }} />
              </View>
            ) : (
              <Ground tone={lost ? 'lost' : 'found'} style={wide ? { ...styles.hero, ...styles.heroWide } : tablet ? { ...styles.hero, height: 300 } : styles.hero}>
                <View className="flex-1 items-center justify-center">
                  <Package size={56} color={lost ? colors.lost : colors.found} strokeWidth={1.6} />
                </View>
              </Ground>
            )}

            <View style={[styles.body, wide && styles.bodyWide]}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <KindTag kind={item.kind} />
                {(mine || admin) && <StatusTag status={item.status} />}
              </View>
              <Text style={type.title} accessibilityRole="header">
                {item.title}
              </Text>

              {mine && <OwnerActions item={item} onChanged={reload} onDeleted={() => router.replace('/profile')} />}

              {admin && (
                <View className="flex-row flex-wrap items-center gap-2 p-2.5 pl-3.5 rounded-[16px] bg-primary-light" aria-label={t('Veprimet e adminit')}>
                  <Text className="text-[13px] font-strong text-primary mr-auto">{t('Admin')}</Text>
                  {item.status === 'pending' && (
                    <>
                      <Button small icon={<Check size={15} color={colors.onPrimary} />} label={t('Mirato')} onPress={() => adminDo(() => setItemStatus(item.id, 'approved'), 'Postimi u miratua')} />
                      <Button small variant="secondary" label={t('Refuzo')} onPress={() => adminDo(() => setItemStatus(item.id, 'rejected'), 'Postimi u refuzua')} />
                    </>
                  )}
                  {item.status === 'approved' && (
                    <Button
                      small
                      variant="secondary"
                      icon={<EyeOff size={15} color={colors.text} />}
                      label={t('Hiq nga publiku')}
                      onPress={() =>
                        confirm(t('Hiq postimin nga publiku?'), t('Nuk do të duket më te postimet. Mund ta rikthesh kur të duash.'), () =>
                          adminDo(async () => {
                            await setItemStatus(item.id, 'rejected');
                            await closeReportsForItem(item.id);
                          }, t('Postimi u hoq nga publiku')), t('Hiq nga publiku'))
                      }
                    />
                  )}
                  {item.status === 'rejected' && (
                    <Button small variant="secondary" icon={<RotateCcw size={15} color={colors.text} />} label={t('Rikthe')} onPress={() => adminDo(() => setItemStatus(item.id, 'approved'), t('Postimi u rikthye'))} />
                  )}
                  <Button
                    small
                    variant="dangerOutline"
                    icon={<Trash2 size={15} color={colors.lost} />}
                    label={t('Fshi')}
                    onPress={() =>
                      confirm(t('Fshi postimin përgjithmonë?'), t('Fshihet bashkë me fotot, bisedat dhe raportimet. Kjo nuk kthehet mbrapsht.'), async () => {
                        try {
                          await deleteItem(item.id);
                          notify(t('Postimi u fshi'), undefined, 'success');
                          router.replace('/admin/posts');
                        } catch (e) {
                          notify(t('Veprimi dështoi'), (e as Error).message, 'error');
                        }
                      }, t('Fshi përgjithmonë'))
                    }
                  />
                </View>
              )}

              <View className="p-3.5 gap-2.5" style={styles.card}>
                <Meta icon={<MapPin size={18} color={colors.text} />} text={[item.location_text, item.city].filter(Boolean).join(', ')} />
                {item.happened_at && <Meta icon={<Clock size={18} color={colors.text} />} text={`${lost ? t('Humbur') : t('Gjetur')}: ${describeWhen(item.happened_at)}`} />}
                <Meta icon={<CalendarDays size={18} color={colors.text} />} text={t('Postuar {date}', { date: formatDate(item.created_at) })} />
                {item.current_holder && <Meta icon={<Package size={18} color={colors.text} />} text={HOLDER_TEXT[item.current_holder]} />}
              </View>
              {item.lat != null && item.lng != null && (
                <View style={{ gap: 8 }}>
                  <MapPicker center={{ lat: item.lat, lng: item.lng, zoom: 16 }} marker={{ lat: item.lat, lng: item.lng }} onPick={() => {}} height={wide ? 260 : 200} />
                  <Pressable role="link" onPress={() => Linking.openURL(`https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=17/${item.lat}/${item.lng}`)} className="self-start min-h-11 justify-center">
                    <Text className="text-[14px] font-strong text-primary underline">{t('Hape në hartë të madhe')}</Text>
                  </Pressable>
                </View>
              )}
              <View className="flex-row gap-3 pt-1.5">
                <Button
                  label={t('Shpërndaj')}
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => Share.share({ message: t('{kind}: {title} – {city}. Shiko në GjejSendin.', { kind: lost ? t('Humbur') : t('Gjetur'), title: item.title, city: item.city }) })}
                />
                {mine ? null : (
                  <Button
                    label={!profile ? t('Hyr për të shkruar') : lost ? t('E kam gjetur, kontakto') : t('Është i imi, kërko sendin')}
                    style={{ flex: 1 }}
                    loading={opening}
                    onPress={async () => {
                      if (!profile) return router.push('/login');
                      setOpening(true);
                      try {
                        const cid = await startConversation(item.id, profile.id);
                        router.push(wide ? `/messages?c=${cid}` : `/chat/${cid}`);
                      } catch (e) {
                        notify(t('Biseda nuk u hap'), (e as Error).message);
                      } finally {
                        setOpening(false);
                      }
                    }}
                  />
                )}
              </View>

              {!!item.description && (
                <View style={{ gap: 6 }}>
                  <Text className="text-[15px] font-strong text-text">{t('Përshkrimi')}</Text>
                  <Text className="text-[16px] leading-[23px] font-body text-text">{item.description}</Text>
                </View>
              )}

              {!mine && (
                <View className="flex-row items-center gap-2.5 p-3.5 rounded-[14px] bg-sunken">
                  <KeyRound size={20} color={colors.text} />
                  <Text className="flex-1 text-[14px] leading-[20px] font-strong text-text">
                    {lost
                      ? t('Para se të hapet biseda, tregon ku dhe kur e gjete dhe një detaj të sendit. Pronari i konfirmon.')
                      : t('Para se të hapet biseda, u përgjigjesh 3 pyetjeve që dëshmojnë që sendi është i yti.')}
                  </Text>
                </View>
              )}

              <View style={[styles.card, styles.owner]}>
                <Avatar name={ownerName} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text className="text-[15px] font-strong text-text">{mine ? t('Ti') : ownerName}</Text>
                  <Text className="font-body text-[14px] text-muted">{lost ? t('E ka humbur') : t('E ka gjetur')}</Text>
                </View>
              </View>

              <View style={[styles.note, styles.safety]}>
                <ShieldCheck size={20} color={colors.primary} />
                <Text style={[styles.noteText, { color: colors.primary }]}>{t('Mos dërgo para paraprakisht. Takohuni në një vend publik.')}</Text>
              </View>

              {!mine && !admin && profile && (
                <Pressable
                  className="flex-row items-center gap-1.5 self-center p-2"
                  accessibilityRole="button"
                  onPress={() =>
                    confirm(
                      t('Raporto postimin'),
                      t('Do ta raportosh këtë postim te ekipi i GjejSendin?'),
                      async () => {
                        try {
                          await reportItem(item.id, profile.id, 'Raportuar nga përdoruesi');
                          notify(t('Faleminderit'), t('Ekipi do ta shqyrtojë raportimin.'));
                        } catch (e) {
                          notify(t('Nuk u dërgua'), (e as Error).message);
                        }
                      },
                      t('Raporto'),
                    )
                  }>
                  <Flag size={16} color={colors.muted} />
                  <Text className="font-body text-[14px] text-muted">{t('Raporto postimin')}</Text>
                </Pressable>
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function Meta({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <View className="flex-row items-center gap-2.5">
      {icon}
      <Text className="flex-1 text-[15px] font-body text-text">{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  hero: { height: 220, borderRadius: 24 },
  heroWide: { flex: 1, height: 460 },
  split: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 24 },
  body: { paddingTop: 20, gap: 14 },
  bodyWide: { flex: 1, paddingTop: 0 },
  card: { ...panel, padding: 14, gap: 10 },
  owner: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.sunken },
  safety: { backgroundColor: colors.primaryLight },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.medium, color: colors.text },
});
