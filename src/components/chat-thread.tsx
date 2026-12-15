import { router } from 'expo-router';
import { ArrowUp, ShieldCheck, Smile } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableStateCallbackType,
  type ScrollViewInstance,
  type TextInputInstance,
  type TextInputKeyPressEvent,
} from 'react-native';

import { Avatar } from '@/components/avatar';
import { ClaimPanel } from '@/components/claim-panel';
import { EmojiPanel } from '@/components/emoji-panel';
import { TICK_COLORS, Ticks, tickLabel } from '@/components/ticks';
import { TypingDots } from '@/components/typing-dots';
import { BackButton } from '@/components/screen';
import { KindTag } from '@/components/tag';
import { useQuery } from '@/hooks/use-query';
import { getConversation, listMessages, markRead, sendMessage, tickState, typingChannel, watchConversation, watchMessages } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cleanText, hasRudeWords } from '@/lib/clean-text';
import { clock, dayLabel } from '@/lib/format';
import type { Message } from '@/lib/types';
import { colors, font, ink, panel, tint } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** One chat: who it is with and which post, the messages by day, and the box to write in. */
export function ChatThread({ conversationId, showBack = true }: { conversationId: number; showBack?: boolean }) {
  const { profile } = useAuth();
  const me = profile?.id ?? '';
  const convo = useQuery(`convo|${conversationId}|${me}`, () => getConversation(conversationId, me));
  const msgs = useQuery(`msgs|${conversationId}`, () => listMessages(conversationId));
  const [live, setLive] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const input = useRef<TextInputInstance>(null);
  const [emojis, setEmojis] = useState(false);
  const [myReadAt, setMyReadAt] = useState<string | null>(null); // when I last read this chat here
  const [otherTyping, setOtherTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingRef = useRef<{ typing: () => void; stop: () => void } | null>(null);
  const reloadConvo = useRef(convo.reload);
  useEffect(() => {
    reloadConvo.current = convo.reload;
  });

  // "po shkruan…": show for 4 s after each signal from the other person
  useEffect(() => {
    const ch = typingChannel(conversationId, me, () => {
      setOtherTyping(true);
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setOtherTyping(false), 4000);
    });
    typingRef.current = ch;
    return () => {
      ch.stop();
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, [conversationId, me]);

  // the other person read the chat -> refresh "Lexuar"
  useEffect(() => watchConversation(conversationId, () => reloadConvo.current()), [conversationId]);

  // Messages that arrive while the chat is open (Supabase realtime); the demo store re-renders by itself.
  useEffect(() => {
    return watchMessages((m) => {
      setLive((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      if (m.sender_id !== me) setOtherTyping(false);
    }, conversationId);
  }, [conversationId, me]);

  const all = mergeById(msgs.data ?? [], live.filter((m) => m.conversation_id === conversationId));
  const count = all.length;

  const lastFromOther = [...all].reverse().find((m) => m.sender_id !== me)?.id;
  // Read only when the chat is actually on screen (not in a background tab).
  useEffect(() => {
    if (!me || !count) return;
    const read = () => {
      if (Platform.OS === 'web' && typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      markRead(conversationId, me)
        .then(() => setMyReadAt(new Date().toISOString()))
        .catch(() => {});
    };
    read();
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [conversationId, me, count]);

  // a new message from them ends "po shkruan…" (adjusting state while rendering, React's pattern for this)
  const [seenLast, setSeenLast] = useState(lastFromOther);
  if (lastFromOther !== seenLast) {
    setSeenLast(lastFromOther);
    if (otherTyping) setOtherTyping(false);
  }

  async function send() {
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const m = await sendMessage(conversationId, me, text);
      setLive((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      setText('');
      setEmojis(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  // Enter sends on a computer; Shift+Enter starts a new line.
  function onKeyPress(e: TextInputKeyPressEvent) {
    const shift = (e.nativeEvent as { shiftKey?: boolean }).shiftKey;
    if (Platform.OS === 'web' && e.nativeEvent.key === 'Enter' && !shift) {
      e.preventDefault();
      send();
    }
  }

  const c = convo.data;
  const lastMineId = [...all].reverse().find((m) => m.sender_id === me)?.id;
  if (convo.loading || msgs.loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;
  if (!c) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingTitle}>{t('Biseda nuk u gjet')}</Text>
        <Text style={styles.body}>{t('Mund të jetë fshirë bashkë me postimin.')}</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={8}>
      <View style={styles.head}>
        {showBack && <BackButton />}
        <Avatar name={c.other_name} size={40} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={styles.name} numberOfLines={1}>
            {c.other_name}
          </Text>
          <Pressable role="link" onPress={() => router.push(`/item/${c.item_id}`)} style={styles.itemLink}>
            {c.item_kind && <KindTag kind={c.item_kind} />}
            <Text style={styles.itemTitle} numberOfLines={1}>
              {c.item_title}
            </Text>
          </Pressable>
        </View>
      </View>
      <ClaimPanel c={c} me={me} />

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled">
        <View style={styles.safety}>
          <ShieldCheck size={18} color={colors.primary} />
          <Text style={styles.safetyText}>
            {c.i_am_owner && c.item_kind === 'found'
              ? t('Mos kërko shpërblim. Jepe sendin vetëm pasi ta konfirmosh pronarin, në një vend publik.')
              : c.i_am_owner
                ? t('Pyete gjetësin për një detaj që e di vetëm ti. Mos paguaj para paraprakisht.')
                : t('Mos kërko dhe mos dërgo para. Takohuni në një vend publik ose te policia.')}
          </Text>
        </View>
        {all.length === 0 && <Text style={styles.empty}>Shkruaj mesazhin e parë për “{c.item_title}”.</Text>}
        {all.map((m, i) => {
          const mine = m.sender_id === me;
          const prev = all[i - 1];
          const newDay = !prev || dayLabel(prev.created_at) !== dayLabel(m.created_at);
          const grouped = !newDay && prev?.sender_id === m.sender_id;
          return (
            <View key={m.id}>
              {newDay && <Text style={styles.day}>{dayLabel(m.created_at)}</Text>}
              <View style={[styles.row, mine && styles.rowMine, grouped && { marginTop: -6 }]}>
                <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.body, mine && styles.bodyMine, onlyEmoji(m.body) && styles.bigEmoji]}>{cleanText(m.body)}</Text>
                  <View style={styles.meta}>
                    <Text style={[styles.time, mine && styles.timeMine]}>{clock(m.created_at)}</Text>
                    {/* both sides: mine show where they are for the other person; theirs were received and read by me here */}
                    <Ticks state={mine ? tickState(m.created_at, c) : 'read'} size={mine ? 16 : 15} />
                  </View>
                </View>
              </View>
              {!mine && m.id === lastFromOther && myReadAt && myReadAt >= m.created_at && (
                <Text style={[styles.status, styles.statusTheirs, { color: TICK_COLORS.read }]}>Lexuar nga ti {clock(myReadAt)}</Text>
              )}
              {mine && m.id === lastMineId && (
                <Text style={[styles.status, { color: TICK_COLORS[tickState(m.created_at, c)] }]}>
                  {tickState(m.created_at, c) === 'read' ? `Lexuar ${clock(c.other_read_at)}` : tickLabel(tickState(m.created_at, c))}
                </Text>
              )}
            </View>
          );
        })}
        {otherTyping && (
          <View style={styles.row} aria-live="polite">
            <View style={[styles.bubble, styles.bubbleTheirs, styles.typingBubble]}>
              <TypingDots />
              <Text style={styles.typingText}>{c.other_name.split(' ')[0]} po shkruan…</Text>
            </View>
          </View>
        )}
        {!all.some((m) => m.sender_id === me) && (
          <View style={styles.starters}>
            <Text style={styles.startersLabel}>{t('Fillo me një pyetje')}</Text>
            <View style={styles.startersRow}>
              {starterQuestions(c.i_am_owner, c.item_kind).map((q) => (
                <Pressable
                  key={q}
                  role="button"
                  onPress={() => {
                    setText(q);
                    input.current?.focus();
                  }}
                  style={(st: Hover) => [styles.starter, st.hovered && styles.starterHover, st.pressed && { transform: [{ scale: 0.97 }] }]}>
                  <Text style={styles.starterText}>{q}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.composer}>
        {emojis && (
          <EmojiPanel
            onPick={(e) => {
              setText((t) => t + e);
              typingRef.current?.typing();
            }}
            onClose={() => {
              setEmojis(false);
              input.current?.focus();
            }}
          />
        )}
        {hasRudeWords(text) && <Text style={styles.rude}>{t('Disa fjalë do të fshihen me yje. Le ta mbajmë bisedën me respekt 🙏')}</Text>}
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.inputRow}>
          <Pressable
            role="button"
            aria-label={emojis ? t('Mbyll emoji-t') : t('Shto emoji')}
            aria-expanded={emojis}
            onPress={() => setEmojis((v) => !v)}
            style={(s: Hover) => [styles.emojiBtn, (emojis || s.hovered) && { backgroundColor: colors.primaryLight }]}>
            <Smile size={22} color={emojis ? colors.primary : colors.muted} />
          </Pressable>
          <Text nativeID={`chat-label-${conversationId}`} style={styles.srOnly}>
            {t('Mesazhi për {name}', { name: c.other_name })}
          </Text>
          <TextInput
            ref={input}
            value={text}
            onChangeText={(t) => {
              setText(t);
              if (t) typingRef.current?.typing();
            }}
            onKeyPress={onKeyPress}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={t('Shkruaj një mesazh…')}
            placeholderTextColor={colors.muted}
            multiline
            maxLength={2000}
            aria-labelledby={`chat-label-${conversationId}`}
            style={[styles.input, focused && styles.inputFocus]}
          />
          <Pressable
            role="button"
            aria-label={t('Dërgo mesazhin')}
            disabled={!text.trim() || sending}
            onPress={send}
            style={(s: Hover) => [styles.send, (!text.trim() || sending) && styles.sendOff, s.hovered && text.trim() ? { transform: [{ translateY: -1 }] } : null, s.pressed && { transform: [{ scale: 0.95 }] }]}>
            {sending ? <ActivityIndicator color={colors.onPrimary} /> : <ArrowUp size={20} color={colors.onPrimary} />}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Ready questions to open a chat, by who is writing and whether the post is a lost or a found item. */
export function starterQuestions(iAmOwner: boolean, kind: 'lost' | 'found' | null): string[] {
  if (!iAmOwner && kind === 'found') {
    // I lost something and write to the person who found it
    return [
      t('Përshëndetje! Mendoj se ky send është i imi.'),
      t('Mund të të them një detaj që e di vetëm pronari.'),
      t('A është ende te ti, apo e ke dorëzuar diku?'),
      t('Kur dhe ku mund të takohemi për ta marrë?'),
    ];
  }
  if (!iAmOwner && kind === 'lost') {
    // I found something and write to the person who lost it
    return [
      t('Përshëndetje! Mendoj se e kam gjetur sendin tënd.'),
      t('Mund ta përshkruash pak që të sigurohem që është i yti?'),
      t('Ku e humbe saktësisht, dhe kur?'),
      t('Ku të takohemi? Mund ta lë edhe te policia.'),
    ];
  }
  if (iAmOwner && kind === 'found') {
    // I found it and someone says it is theirs
    return [
      t('Më trego një detaj që e di vetëm pronari.'),
      t('Ku dhe kur e humbe?'),
      t('Mund të takohemi në një vend publik, p.sh. në qendër.'),
    ];
  }
  // I lost it and someone says they found it
  return [t('Faleminderit shumë që më shkrove!'), t('Ku e gjete saktësisht?'), t('Kur dhe ku mund të takohemi?')];
}

/** 1–3 emojis and nothing else: shown large, like WhatsApp. */
function onlyEmoji(text: string) {
  const t = text.replace(/\s/g, '');
  if (!t || t.length > 24) return false;
  try {
    return /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\u200d|\ufe0f)+$/u.test(t) && [...t.replace(/[\u200d\ufe0f]/g, '')].length <= 6;
  } catch {
    return false;
  }
}

function mergeById(a: Message[], b: Message[]): Message[] {
  const seen = new Set(a.map((m) => m.id));
  return [...a, ...b.filter((m) => !seen.has(m.id))].sort((x, y) => x.created_at.localeCompare(y.created_at));
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: ink(0.08), backgroundColor: colors.glassCard },
  name: { fontSize: 17, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  itemLink: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', maxWidth: '100%' },
  itemTitle: { flexShrink: 1, fontSize: 14, fontFamily: font.regular, color: colors.text, textDecorationLine: 'underline', textDecorationColor: ink(0.25) },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  safety: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.primaryLight, marginBottom: 6 },
  safetyText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  empty: { textAlign: 'center', fontSize: 15, fontFamily: font.regular, color: colors.text, marginTop: 24 },
  day: { alignSelf: 'center', fontSize: 13, fontFamily: font.medium, color: colors.muted, marginVertical: 6 },
  row: { flexDirection: 'row', justifyContent: 'flex-start' },
  rowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingTop: 9, paddingBottom: 7, borderRadius: 18, gap: 2 },
  bubbleTheirs: { ...panel, borderRadius: 18, borderBottomLeftRadius: 6 },
  bubbleMine: { backgroundColor: colors.bubbleMine, borderBottomRightRadius: 6, borderWidth: 1, borderColor: tint(0.12) },
  body: { fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: colors.text },
  bodyMine: { color: colors.text },
  bigEmoji: { fontSize: 36, lineHeight: 44 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  statusTheirs: { alignSelf: 'flex-start', marginLeft: 4, marginRight: 0 },
  status: { alignSelf: 'flex-end', marginTop: 4, marginRight: 4, fontSize: 12, fontFamily: font.medium, color: colors.muted },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  typingText: { fontSize: 14, fontFamily: font.regular, color: colors.muted },
  emojiBtn: { width: 44, height: 48, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  rude: { fontSize: 13, fontFamily: font.medium, color: colors.lost },
  time: { alignSelf: 'flex-end', fontSize: 12, fontFamily: font.regular, color: colors.muted },
  timeMine: { color: colors.textSoft },
  composer: { padding: 12, paddingBottom: 16, gap: 6, borderTopWidth: 1, borderTopColor: ink(0.08), backgroundColor: colors.glassCard },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 140,
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 13,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: ink(0.14),
    backgroundColor: colors.card,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.text,
    outlineStyle: 'none',
  } as object,
  inputFocus: { borderColor: colors.primary, boxShadow: `0 0 0 3px ${tint(0.18)}` } as object,
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendOff: { backgroundColor: colors.disabled },
  starters: { gap: 8, marginTop: 8 },
  startersLabel: { fontSize: 13, fontFamily: font.medium, color: colors.muted },
  startersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  starter: { minHeight: 44, maxWidth: '100%', paddingVertical: 8, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: tint(0.35), backgroundColor: colors.primaryLight },
  starterHover: { borderColor: colors.primary },
  starterText: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 14 },
  srOnly: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 24 },
  missingTitle: { fontSize: 19, fontFamily: font.medium, color: colors.text },
});
