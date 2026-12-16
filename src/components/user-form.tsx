import { Eye, EyeOff, RefreshCw, ShieldCheck, UserRound, X } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Modal, Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { Tabs } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { CityPicker } from '@/components/city-picker';
import { Field } from '@/components/form';
import type { AdminUser, AdminUserInput, Role } from '@/lib/types';
import { colors, font, ink } from '@/theme';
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
      <View style={styles.backdrop}>
        <View role="dialog" aria-modal aria-labelledby="user-form-title" style={styles.card}>
          <View style={styles.head}>
            <View style={styles.headIcon}>
              <UserRound size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text nativeID="user-form-title" style={styles.title}>
                {creating ? t('Shto përdorues') : t('Ndrysho përdoruesin')}
              </Text>
              {!creating && !!user.email && <Text style={styles.sub}>{user.email}</Text>}
            </View>
            <Pressable onPress={onClose} aria-label={t('Mbyll')} style={(s: Hover) => [styles.close, s.hovered && { backgroundColor: colors.bg }]}>
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.field}>
              <Field label={t('Emri dhe mbiemri')} value={name} onChangeText={setName} placeholder={t('p.sh. Arta Krasniqi')} autoFocus={creating} />
              {tried && errs.name && <Text style={styles.err}>{errs.name}</Text>}
            </View>

            {creating && (
              <>
                <View style={styles.field}>
                  <Field label={t('Email')} value={email} onChangeText={setEmail} placeholder="emri@shembull.com" keyboardType="email-address" autoCapitalize="none" autoComplete="off" />
                  {tried && errs.email && <Text style={styles.err}>{errs.email}</Text>}
                </View>
                <View style={styles.field}>
                  <Field label={t('Fjalëkalimi i parë')} hint={t('Jepja personit. Mund ta ndryshojë pasi të hyjë.')} value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" autoComplete="off" />
                  <View style={styles.pwTools}>
                    <Pressable onPress={() => setShow((v) => !v)} style={(s: Hover) => [styles.tool, s.hovered && styles.toolHover]}>
                      {show ? <EyeOff size={15} color={colors.primary} /> : <Eye size={15} color={colors.primary} />}
                      <Text style={styles.toolText}>{show ? t('Fshihe') : t('Shfaqe')}</Text>
                    </Pressable>
                    <Pressable onPress={() => setPassword(makePassword())} style={(s: Hover) => [styles.tool, s.hovered && styles.toolHover]}>
                      <RefreshCw size={15} color={colors.primary} />
                      <Text style={styles.toolText}>{t('Krijo një tjetër')}</Text>
                    </Pressable>
                  </View>
                  {tried && errs.password && <Text style={styles.err}>{errs.password}</Text>}
                </View>
              </>
            )}

            <CityPicker value={city} onChange={setCity} />

            <View style={styles.field}>
              <Text style={styles.label}>{t('Roli')}</Text>
              {self ? (
                <View style={styles.locked}>
                  <ShieldCheck size={16} color={colors.primary} />
                  <Text style={styles.lockedText}>{t('Admin. Nuk mund ta heqësh veten nga adminët.')}</Text>
                </View>
              ) : (
                <>
                  <Tabs
                    label={t('Roli')}
                    value={role}
                    onChange={setRole}
                    tabs={[
                      { key: 'user', label: t('Përdorues') },
                      { key: 'admin', label: t('Admin') },
                    ]}
                  />
                  {role === 'admin' && <Text style={styles.hint}>{t('Adminët miratojnë postime, shohin raportimet dhe menaxhojnë përdoruesit.')}</Text>}
                </>
              )}
            </View>

            {!!error && (
              <View style={styles.errorBox} role="alert">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.actions}>
            <Button label={t('Anulo')} variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label={creating ? t('Krijo llogarinë') : t('Ruaj ndryshimet')} loading={saving} onPress={submit} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: ink(0.42), alignItems: 'center', justifyContent: 'center', padding: 16, ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)' } as object) : null) },
  card: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '92%',
    borderRadius: 24,
    backgroundColor: colors.card,
    overflow: 'hidden',
    boxShadow: '0 2px 4px rgba(43,47,54,0.06), 0 30px 60px -20px rgba(43,47,54,0.45)',
  } as object,
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14 },
  headIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  sub: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  body: { gap: 18, paddingHorizontal: 20, paddingBottom: 8 },
  field: { gap: 6 },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  hint: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  err: { fontSize: 13, fontFamily: font.regular, color: colors.lost },
  pwTools: { flexDirection: 'row', gap: 4 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10, borderRadius: 99 },
  toolHover: { backgroundColor: colors.primaryLight },
  toolText: { fontSize: 13, fontFamily: font.medium, color: colors.primary },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, backgroundColor: colors.primaryLight },
  lockedText: { flex: 1, fontSize: 14, fontFamily: font.regular, color: colors.primary },
  errorBox: { padding: 12, borderRadius: 12, backgroundColor: colors.lostBg },
  errorText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.lost },
  actions: { flexDirection: 'row', gap: 10, padding: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: ink(0.06) },
});
