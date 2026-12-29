import { router } from 'expo-router';
import { ArrowUp, Flag, ShieldCheck, Smile } from 'lucide-react-native';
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
import { ClaimBar, ClaimSteps, LockedComposer, useClaimState } from '@/components/claim-panel';
import { EmojiPanel } from '@/components/emoji-panel';
import { ReportDialog } from '@/components/report-dialog';
import { Ticks } from '@/components/ticks';
import { TypingDots } from '@/components/typing-dots';
import { BackButton } from '@/components/screen';
import { KindTag, StatusTag } from '@/components/tag';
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
  const [reporting, setReporting] = useState(false);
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

  const claim = useClaimState(convo.data ?? null);
  const all = mergeById(msgs.data ?? [], live.filter((m) => m.conversation_id === conversationId));
  const count = all.length;

  const lastFromOther = [...all].reverse().find((m) => m.sender_id !== me)?.id;
  // Read only when the chat is actually on screen (not in a background tab).
  const claimKey = claim.claims.map((x) => `${x.id}${x.status}`).join();
  useEffect(() => {
    if (!me) return;
    const read = () => {
      if (Platform.OS === 'web' && typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      markRead(conversationId, me).catch(() => {});
    };
    read();
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [conversationId, me, count, claimKey]);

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
  if (convo.loading || msgs.loading || !claim.ready) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;
  if (!c) {
    return (
      <View className="flex-1 items-center justify-center gap-1.5 p-6">
        <Text className="text-[19px] font-strong text-text">{t('Biseda nuk u gjet')}</Text>
        <Text className="text-[16px] leading-[22px] font-body text-text">{t('Mund të jetë fshirë bashkë me postimin.')}</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={8}>
      <View className="flex-row items-center gap-3 py-3 px-4 border-b border-b-ink-8 bg-glass-card">
        {showBack && <BackButton />}
        <Avatar name={c.other_name} size={40} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text className="text-[17px] font-strong tracking-[-0.3px] text-text" numberOfLines={1}>
            {c.other_name}
          </Text>
          <Pressable role="link" onPress={() => router.push(`/item/${c.item_id}`)} className="flex-row items-center gap-1.5 self-start max-w-full">
            {c.item_kind && <KindTag kind={c.item_kind} />}
            {claim.item && claim.item.status !== 'approved' && <StatusTag status={claim.item.status} />}
            <Text className="shrink text-[14px] font-body text-text underline" style={styles.itemTitle} numberOfLines={1}>
              {c.item_title}
            </Text>
          </Pressable>
        </View>
        <Pressable
          role="button"
          aria-label={t('Raporto {name}', { name: c.other_name.split(' ')[0] })}
          onPress={() => setReporting(true)}
          hitSlop={6}
          style={(st: PressableStateCallbackType & { hovered?: boolean }) => [styles.reportBtn, st.hovered && { backgroundColor: colors.lostBg }, st.pressed && { transform: [{ scale: 0.94 }] }]}>
          <Flag size={17} color={colors.textSoft} />
        </Pressable>
      </View>
      {reporting && <ReportDialog itemId={c.item_id} reporterId={me} chatId={c.id} person={{ id: c.other_id, name: c.other_name }} onClose={() => setReporting(false)} />}
      <ClaimBar c={c} s={claim} />

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled">
        <View className="flex-row items-center gap-2.5 p-3 rounded-[14px] bg-primary-light mb-1.5">
          <ShieldCheck size={18} color={colors.primary} />
          <Text className="flex-1 text-[14px] leading-[20px] font-body text-text">
            {c.i_am_owner && c.item_kind === 'found'
              ? t('Mos kërko shpërblim. Jepe sendin vetëm pasi ta konfirmosh pronarin, në një vend publik.')
              : c.i_am_owner
                ? t('Takohuni në një vend publik, gjatë ditës. Mos paguaj para paraprakisht.')
                : t('Mos kërko dhe mos dërgo para. Takohuni në një vend publik ose te policia.')}
          </Text>
        </View>
        {all.length === 0 && !claim.locked && <Text className="text-center text-[15px] font-body text-text mt-6">{t('Shkruaj mesazhin e parë për “{title}”.', { title: c.item_title })}</Text>}
        {all.map((m, i) => {
          const mine = m.sender_id === me;
          const prev = all[i - 1];
          const newDay = !prev || dayLabel(prev.created_at) !== dayLabel(m.created_at);
          const grouped = !newDay && prev?.sender_id === m.sender_id;
          return (
            <View key={m.id}>
              {newDay && <Text className="self-center text-[13px] font-strong text-muted my-1.5">{dayLabel(m.created_at)}</Text>}
              <View style={[styles.row, mine && styles.rowMine, grouped && { marginTop: -6 }]}>
                <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.body, mine && styles.bodyMine, onlyEmoji(m.body) && styles.bigEmoji]}>{cleanText(m.body)}</Text>
                  <View className="flex-row items-center justify-end gap-1">
                    <Text style={[styles.time, mine && styles.timeMine]}>{clock(m.created_at)}</Text>
                    {/* both sides: mine show where they are for the other person; theirs were received and read by me here */}
                    <Ticks state={mine ? tickState(m.created_at, c) : 'read'} size={mine ? 16 : 15} />
                  </View>
                </View>
              </View>
            </View>
          );
        })}
        {otherTyping && (
          <View className="flex-row justify-start" aria-live="polite">
            <View style={[styles.bubble, styles.bubbleTheirs, styles.typingBubble]}>
              <TypingDots />
              <Text className="text-[14px] font-body text-muted">{t('{name} po shkruan…', { name: c.other_name.split(' ')[0] })}</Text>
            </View>
          </View>
        )}
        {claim.locked && <ClaimSteps c={c} me={me} s={claim} />}
        {!claim.locked && all.length === 0 && (
          <View className="gap-2 mt-2">
            <Text className="text-[13px] font-strong text-muted">{t('Fillo me një pyetje')}</Text>
            <View className="flex-row flex-wrap gap-2">
              {starterQuestions(c.i_am_owner, c.item_kind).map((q) => (
                <Pressable
                  key={q}
                  role="button"
                  onPress={() => {
                    setText(q);
                    input.current?.focus();
                  }}
                  style={(st: Hover) => [styles.starter, st.hovered && styles.starterHover, st.pressed && { transform: [{ scale: 0.97 }] }]}>
                  <Text className="text-[14px] font-strong text-primary">{q}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {claim.locked ? (
        <View className="p-3 pb-4 gap-1.5 border-t border-t-ink-8 bg-glass-card">
          <LockedComposer c={c} s={claim} />
        </View>
      ) : (
      <View className="p-3 pb-4 gap-1.5 border-t border-t-ink-8 bg-glass-card">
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
        {hasRudeWords(text) && <Text className="text-[13px] font-strong text-lost">{t('Disa fjalë do të fshihen me yje. Le ta mbajmë bisedën me respekt 🙏')}</Text>}
        {error && <Text className="text-lost font-body text-[14px]">{error}</Text>}
        <View className="flex-row items-end gap-2.5">
          <Pressable
            role="button"
            aria-label={emojis ? t('Mbyll emoji-t') : t('Shto emoji')}
            aria-expanded={emojis}
            onPress={() => setEmojis((v) => !v)}
            style={(s: Hover) => [styles.emojiBtn, (emojis || s.hovered) && { backgroundColor: colors.primaryLight }]}>
            <Smile size={22} color={emojis ? colors.primary : colors.muted} />
          </Pressable>
          <Text nativeID={`chat-label-${conversationId}`} className="absolute w-px h-px overflow-hidden opacity-[0]">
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
      )}
    </KeyboardAvoidingView>
  );
}

/** Ready questions to open a chat, by who is writing and whether the post is a lost or a found item. */
export function starterQuestions(iAmOwner: boolean, kind: 'lost' | 'found' | null): string[] {
  // The answers are already confirmed when the chat opens, so these are about meeting.
  const gettingItBack = (kind === 'found' && !iAmOwner) || (kind === 'lost' && iAmOwner);
  return [
    gettingItBack ? t('Faleminderit shumë! Kur mund të takohemi?') : t('Përshëndetje! Kur të përshtatet ta marrësh?'),
    t('Takohemi në një vend publik në qendër?'),
    t('Mund ta lëmë edhe te stacioni i policisë.'),
  ];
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
  reportBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { textDecorationColor: ink(0.25) },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  row: { flexDirection: 'row', justifyContent: 'flex-start' },
  rowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingTop: 9, paddingBottom: 7, borderRadius: 18, gap: 2 },
  bubbleTheirs: { ...panel, borderRadius: 18, borderBottomLeftRadius: 6 },
  bubbleMine: { backgroundColor: colors.bubbleMine, borderBottomRightRadius: 6, borderWidth: 1, borderColor: tint(0.12) },
  body: { fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: colors.text },
  bodyMine: { color: colors.text },
  bigEmoji: { fontSize: 36, lineHeight: 44 },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  emojiBtn: { width: 44, height: 48, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  time: { alignSelf: 'flex-end', fontSize: 12, fontFamily: font.regular, color: colors.muted },
  timeMine: { color: colors.textSoft },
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
  starter: { minHeight: 44, maxWidth: '100%', paddingVertical: 8, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: tint(0.35), backgroundColor: colors.primaryLight },
  starterHover: { borderColor: colors.primary },
});
