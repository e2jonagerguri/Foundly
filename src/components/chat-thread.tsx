import { router } from 'expo-router';
import { ArrowUp, ShieldCheck } from 'lucide-react-native';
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
import { BackButton } from '@/components/screen';
import { KindTag } from '@/components/tag';
import { useQuery } from '@/hooks/use-query';
import { getConversation, listMessages, markRead, sendMessage, watchMessages } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { clock, dayLabel } from '@/lib/format';
import type { Message } from '@/lib/types';
import { colors, font, panel } from '@/theme';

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

  // Messages that arrive while the chat is open (Supabase realtime); the demo store re-renders by itself.
  useEffect(() => {
    return watchMessages((m) => setLive((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m])), conversationId);
  }, [conversationId]);

  const all = mergeById(msgs.data ?? [], live.filter((m) => m.conversation_id === conversationId));
  const count = all.length;

  useEffect(() => {
    if (me && count) markRead(conversationId, me).catch(() => {});
  }, [conversationId, me, count]);

  async function send() {
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const m = await sendMessage(conversationId, me, text);
      setLive((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      setText('');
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
  if (convo.loading || msgs.loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;
  if (!c) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingTitle}>Biseda nuk u gjet</Text>
        <Text style={styles.body}>Mund të jetë fshirë bashkë me postimin.</Text>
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

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled">
        <View style={styles.safety}>
          <ShieldCheck size={18} color={colors.primary} />
          <Text style={styles.safetyText}>
            {c.i_am_owner
              ? 'Pyete gjetësin për një detaj që e di vetëm ti. Mos paguaj para paraprakisht.'
              : 'Mos kërko dhe mos dërgo para. Takohuni në një vend publik ose te policia.'}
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
                  <Text style={[styles.body, mine && styles.bodyMine]}>{m.body}</Text>
                  <Text style={[styles.time, mine && styles.timeMine]}>{clock(m.created_at)}</Text>
                </View>
              </View>
            </View>
          );
        })}
        {!all.some((m) => m.sender_id === me) && (
          <View style={styles.starters}>
            <Text style={styles.startersLabel}>Fillo me një pyetje</Text>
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
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.inputRow}>
          <Text nativeID={`chat-label-${conversationId}`} style={styles.srOnly}>
            Mesazhi për {c.other_name}
          </Text>
          <TextInput
            ref={input}
            value={text}
            onChangeText={setText}
            onKeyPress={onKeyPress}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Shkruaj një mesazh…"
            placeholderTextColor={colors.muted}
            multiline
            maxLength={2000}
            aria-labelledby={`chat-label-${conversationId}`}
            style={[styles.input, focused && styles.inputFocus]}
          />
          <Pressable
            role="button"
            aria-label="Dërgo mesazhin"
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
      'Përshëndetje! Mendoj se ky send është i imi.',
      'Mund të të them një detaj që e di vetëm pronari.',
      'A është ende te ti, apo e ke dorëzuar diku?',
      'Kur dhe ku mund të takohemi për ta marrë?',
    ];
  }
  if (!iAmOwner && kind === 'lost') {
    // I found something and write to the person who lost it
    return [
      'Përshëndetje! Mendoj se e kam gjetur sendin tënd.',
      'Mund ta përshkruash pak që të sigurohem që është i yti?',
      'Ku e humbe saktësisht, dhe kur?',
      'Ku të takohemi? Mund ta lë edhe te policia.',
    ];
  }
  if (iAmOwner && kind === 'found') {
    // I found it and someone says it is theirs
    return [
      'Më trego një detaj që e di vetëm pronari.',
      'Ku dhe kur e humbe?',
      'Mund të takohemi në një vend publik, p.sh. në qendër.',
    ];
  }
  // I lost it and someone says they found it
  return ['Faleminderit shumë që më shkrove!', 'Ku e gjete saktësisht?', 'Kur dhe ku mund të takohemi?'];
}

function mergeById(a: Message[], b: Message[]): Message[] {
  const seen = new Set(a.map((m) => m.id));
  return [...a, ...b.filter((m) => !seen.has(m.id))].sort((x, y) => x.created_at.localeCompare(y.created_at));
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(43,47,54,0.08)', backgroundColor: 'rgba(255,255,255,0.7)' },
  name: { fontSize: 17, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  itemLink: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', maxWidth: '100%' },
  itemTitle: { flexShrink: 1, fontSize: 14, fontFamily: font.regular, color: colors.text, textDecorationLine: 'underline', textDecorationColor: 'rgba(43,47,54,0.25)' },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  safety: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.primaryLight, marginBottom: 6 },
  safetyText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  empty: { textAlign: 'center', fontSize: 15, fontFamily: font.regular, color: colors.text, marginTop: 24 },
  day: { alignSelf: 'center', fontSize: 13, fontFamily: font.medium, color: colors.muted, marginVertical: 6 },
  row: { flexDirection: 'row', justifyContent: 'flex-start' },
  rowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingTop: 9, paddingBottom: 7, borderRadius: 18, gap: 2 },
  bubbleTheirs: { ...panel, borderRadius: 18, borderBottomLeftRadius: 6 },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  body: { fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: colors.text },
  bodyMine: { color: colors.onPrimary },
  time: { alignSelf: 'flex-end', fontSize: 12, fontFamily: font.regular, color: colors.muted },
  timeMine: { color: 'rgba(255,255,255,0.85)' },
  composer: { padding: 12, paddingBottom: 16, gap: 6, borderTopWidth: 1, borderTopColor: 'rgba(43,47,54,0.08)', backgroundColor: 'rgba(255,255,255,0.85)' },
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
    borderColor: 'rgba(43,47,54,0.14)',
    backgroundColor: colors.card,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.text,
    outlineStyle: 'none',
  } as object,
  inputFocus: { borderColor: colors.primary, boxShadow: '0 0 0 3px rgba(40,112,106,0.18)' } as object,
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendOff: { backgroundColor: '#A9BDBA' },
  starters: { gap: 8, marginTop: 8 },
  startersLabel: { fontSize: 13, fontFamily: font.medium, color: colors.muted },
  startersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  starter: { minHeight: 44, maxWidth: '100%', paddingVertical: 8, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(40,112,106,0.35)', backgroundColor: colors.primaryLight },
  starterHover: { borderColor: colors.primary },
  starterText: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 14 },
  srOnly: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 24 },
  missingTitle: { fontSize: 19, fontFamily: font.medium, color: colors.text },
});
