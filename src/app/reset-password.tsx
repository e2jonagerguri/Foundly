import { Link, router } from 'expo-router';
import { Check, CircleCheck, Eye, EyeOff, LinkIcon, Minus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Field } from '@/components/form';
import { hasRecoverySession, setNewPassword } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { colors, font } from '@/theme';

type Stage = 'checking' | 'ready' | 'invalid' | 'done';

/** What the email link says went wrong, if anything (expired or already used). */
function linkError(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const all = `${window.location.hash} ${window.location.search}`;
  return /error=|error_code=/.test(all);
}

/** Opened from the reset email: choose a new password. */
export default function ResetPassword() {
  const t = useT();
  const { profile } = useAuth();
  const [stage, setStage] = useState<Stage>(() => (linkError() ? 'invalid' : 'checking'));
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The link signs the person in for this one purpose; wait a moment for that to finish.
  useEffect(() => {
    if (stage !== 'checking') return;
    let alive = true;
    let tries = 0;
    const check = async () => {
      const ok = await hasRecoverySession();
      if (!alive) return;
      if (ok) return setStage('ready');
      if (++tries >= 8) return setStage('invalid');
      setTimeout(check, 500);
    };
    check();
    return () => {
      alive = false;
    };
  }, [stage]);

  const rules = [
    { ok: pw.length >= 8, text: t('Të paktën 8 shenja'), required: true },
    { ok: /\d/.test(pw), text: t('Një numër') },
    { ok: /[a-zëç]/.test(pw) && /[A-ZËÇ]/.test(pw), text: t('Shkronja të mëdha dhe të vogla') },
  ];
  const strength = rules.filter((r) => r.ok).length;
  const mismatch = again.length > 0 && again !== pw;

  async function save() {
    setTried(true);
    if (pw.length < 8 || pw !== again) return;
    setBusy(true);
    setError(null);
    try {
      await setNewPassword(pw);
      setStage('done');
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname); // drop the one-time token from the address bar
      }
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  if (stage === 'checking') {
    return (
      <AuthShell keepForm title={t('Fjalëkalim i ri')} subtitle={t('Po e kontrollojmë lidhjen…')}>
        <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start' }} />
      </AuthShell>
    );
  }

  if (stage === 'invalid') {
    return (
      <AuthShell keepForm title={t('Lidhja nuk vlen më')} subtitle={t('Lidhja ka skaduar ose është përdorur tashmë. Kërko një të re, merr vetëm pak sekonda.')}>
        <View style={styles.notice}>
          <LinkIcon size={20} color={colors.lost} />
          <Text style={styles.noticeText}>{t('Për siguri, çdo lidhje funksionon vetëm një herë dhe për pak kohë.')}</Text>
        </View>
        <Button label={t('Kërko një lidhje të re')} onPress={() => router.replace('/forgot-password')} />
        <Link href="/login" style={styles.link}>
          {t('Kthehu te hyrja')}
        </Link>
      </AuthShell>
    );
  }

  if (stage === 'done') {
    return (
      <AuthShell keepForm title={t('Fjalëkalimi u ndryshua')} subtitle={t('Tani je i kyçur me fjalëkalimin e ri.')}>
        <View style={styles.done} role="status">
          <CircleCheck size={40} color={colors.found} />
          <Text style={styles.doneText}>{t('Herën tjetër hyr me fjalëkalimin e ri. Nëse nuk e ndryshove ti, na shkruaj menjëherë te “Siguria dhe ndihma”.')}</Text>
        </View>
        <Button label={profile ? t('Vazhdo te Foundly') : t('Hyr')} onPress={() => router.replace(profile ? '/home' : '/login')} />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      keepForm
      title={t('Zgjidh një fjalëkalim të ri')}
      subtitle={profile ? t('Për llogarinë e {name}.', { name: profile.full_name }) : t('Për llogarinë tënde në Foundly.')}>
      <View style={{ gap: 8 }}>
        <Field label={t('Fjalëkalimi i ri')} value={pw} onChangeText={setPw} secureTextEntry={!show} autoCapitalize="none" autoComplete="new-password" autoFocus />
        <View style={styles.meter} aria-hidden>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.meterBar, i < strength && { backgroundColor: strength === 3 ? colors.found : strength === 2 ? colors.primary : colors.lost }]} />
          ))}
        </View>
        <View style={{ gap: 4 }}>
          {rules.map((r) => (
            <View key={r.text} style={styles.rule}>
              {r.ok ? <Check size={14} color={colors.found} strokeWidth={2.6} /> : <Minus size={14} color={colors.muted} />}
              <Text style={[styles.ruleText, r.ok && { color: colors.found }, tried && r.required && !r.ok && { color: colors.lost }]}>
                {r.text}
                {!r.required ? ` · ${t('këshillohet')}` : ''}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Field label={t('Përsërite fjalëkalimin e ri')} value={again} onChangeText={setAgain} secureTextEntry={!show} autoCapitalize="none" autoComplete="new-password" onSubmitEditing={save} />
        {(mismatch || (tried && again !== pw)) && <Text style={styles.error}>{t('Fjalëkalimet nuk përputhen.')}</Text>}
      </View>
      <Pressable onPress={() => setShow((v) => !v)} style={styles.show} accessibilityRole="button">
        {show ? <EyeOff size={16} color={colors.primary} /> : <Eye size={16} color={colors.primary} />}
        <Text style={styles.showText}>{show ? t('Fshihi fjalëkalimet') : t('Shfaqi fjalëkalimet')}</Text>
      </Pressable>
      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={t('Ruaj fjalëkalimin e ri')} onPress={save} loading={busy} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  meter: { flexDirection: 'row', gap: 4 },
  meterBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.track },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ruleText: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  show: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 36 },
  showText: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  error: { color: colors.lost, fontSize: 15, fontFamily: font.regular },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.lostBg },
  noticeText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  link: { fontSize: 15, fontFamily: font.medium, color: colors.primary, minHeight: 44, display: 'inline-flex', alignItems: 'center' } as object,
  done: { alignItems: 'center', gap: 12, padding: 20, borderRadius: 20, backgroundColor: colors.foundBg },
  doneText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text, textAlign: 'center', maxWidth: 380 },
});
