import { Eye, EyeOff, RefreshCw, ShieldCheck, UserRound, X } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Modal, Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { Tabs } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { CityPicker } from '@/components/city-picker';
import { Field } from '@/components/form';
import type { AdminUser, AdminUserInput, Role } from '@/lib/types';
import { colors } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };
export type UserFormResult = AdminUserInput & { email?: string; password?: string };

/** A readable password: no look-alike letters (l/1, O/0). */
function makePassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(12);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

/**
 * Add or edit an account. Creating asks for email and a starting password (generated, can be changed);
 * editing changes name, city and role. `self` locks the role, so an admin cannot demote themselves.
 */
export function UserForm({
  user,
  self,
  onSubmit,
  onClose,
}: {
  user?: AdminUser;
  self?: boolean;
  onSubmit: (v: UserFormResult) => Promise<void>;
  onClose: () => void;
}) {
  const creating = !user;
  const [name, setName] = useState(user?.full_name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(() => (creating ? makePassword() : ''));
  const [show, setShow] = useState(true);
  const [city, setCity] = useState<string | null>(user?.city ?? null);
  const [role, setRole] = useState<Role>(user?.role ?? 'user');
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errs = {
    name: name.trim().length < 2 ? t('Shkruaj emrin dhe mbiemrin.') : null,
    email: creating && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? t('Shkruaj një email të saktë.') : null,
    password: creating && password.length < 8 ? t('Të paktën 8 shenja.') : null,
  };
  const ok = !errs.name && !errs.email && !errs.password;

  async function submit() {
    setTried(true);
    if (!ok) return;
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ full_name: name.trim(), city, role, ...(creating ? { email: email.trim(), password } : {}) });
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-ink-42 items-center justify-center p-4" style={styles.backdrop}>
        <View role="dialog" aria-modal aria-labelledby="user-form-title" className="w-full max-w-[520px] max-h-[92%] rounded-[24px] bg-card overflow-hidden" style={styles.card}>
          <View className="flex-row items-center gap-3 px-5 pt-5 pb-3.5">
            <View className="w-10 h-10 rounded-[20px] bg-primary-light items-center justify-center">
              <UserRound size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text nativeID="user-form-title" className="text-[19px] font-strong tracking-[-0.3px] text-text">
                {creating ? t('Shto përdorues') : t('Ndrysho përdoruesin')}
              </Text>
              {!creating && !!user.email && <Text className="text-[13px] font-body text-muted">{user.email}</Text>}
            </View>
            <Pressable onPress={onClose} aria-label={t('Mbyll')} style={(s: Hover) => [styles.close, s.hovered && { backgroundColor: colors.bg }]}>
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View className="gap-1.5">
              <Field label={t('Emri dhe mbiemri')} value={name} onChangeText={setName} placeholder={t('p.sh. Arta Krasniqi')} autoFocus={creating} />
              {tried && errs.name && <Text className="text-[13px] font-body text-lost">{errs.name}</Text>}
            </View>

            {creating && (
              <>
                <View className="gap-1.5">
                  <Field label={t('Email')} value={email} onChangeText={setEmail} placeholder="emri@shembull.com" keyboardType="email-address" autoCapitalize="none" autoComplete="off" />
                  {tried && errs.email && <Text className="text-[13px] font-body text-lost">{errs.email}</Text>}
                </View>
                <View className="gap-1.5">
                  <Field label={t('Fjalëkalimi i parë')} hint={t('Jepja personit. Mund ta ndryshojë pasi të hyjë.')} value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" autoComplete="off" />
                  <View className="flex-row gap-1">
                    <Pressable onPress={() => setShow((v) => !v)} style={(s: Hover) => [styles.tool, s.hovered && styles.toolHover]}>
                      {show ? <EyeOff size={15} color={colors.primary} /> : <Eye size={15} color={colors.primary} />}
                      <Text className="text-[13px] font-strong text-primary">{show ? t('Fshihe') : t('Shfaqe')}</Text>
                    </Pressable>
                    <Pressable onPress={() => setPassword(makePassword())} style={(s: Hover) => [styles.tool, s.hovered && styles.toolHover]}>
                      <RefreshCw size={15} color={colors.primary} />
                      <Text className="text-[13px] font-strong text-primary">{t('Krijo një tjetër')}</Text>
                    </Pressable>
                  </View>
                  {tried && errs.password && <Text className="text-[13px] font-body text-lost">{errs.password}</Text>}
                </View>
              </>
            )}

            <CityPicker value={city} onChange={setCity} />

            <View className="gap-1.5">
              <Text className="text-[14px] font-strong text-text">{t('Roli')}</Text>
              {self ? (
                <View className="flex-row items-center gap-2 p-3 rounded-[12px] bg-primary-light">
                  <ShieldCheck size={16} color={colors.primary} />
                  <Text className="flex-1 text-[14px] font-body text-primary">{t('Admin. Nuk mund ta heqësh veten nga adminët.')}</Text>
                </View>
              ) : (
                <>
                  <Tabs
                    label={t('Roli')}
                    value={role}
                    onChange={setRole}
                    tabs={[
                      { key: 'user', label: t('Përdorues|roli') },
                      { key: 'admin', label: t('Admin') },
                    ]}
                  />
                  {role === 'admin' && <Text className="text-[13px] leading-[18px] font-body text-muted">{t('Adminët miratojnë postime, shohin raportimet dhe menaxhojnë përdoruesit.')}</Text>}
                </>
              )}
            </View>

            {!!error && (
              <View className="p-3 rounded-[12px] bg-lost-bg" role="alert">
                <Text className="text-[14px] leading-[20px] font-body text-lost">{error}</Text>
              </View>
            )}
          </ScrollView>

          <View className="flex-row gap-2.5 p-5 pt-3.5 border-t border-t-ink-6">
            <Button label={t('Anulo')} variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label={creating ? t('Krijo llogarinë') : t('Ruaj ndryshimet')} loading={saving} onPress={submit} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)' } as object) : null) },
  card: { boxShadow: '0 2px 4px rgba(43,47,54,0.06), 0 30px 60px -20px rgba(43,47,54,0.45)' } as object,
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  body: { gap: 18, paddingHorizontal: 20, paddingBottom: 8 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10, borderRadius: 99 },
  toolHover: { backgroundColor: colors.primaryLight },
});
