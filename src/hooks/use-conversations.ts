import { useEffect, useRef } from 'react';

import { useQuery } from '@/hooks/use-query';
import { listConversations, markDelivered, onChatChange, watchClaims, watchMessages } from '@/lib/api';
import { useAuth } from '@/lib/auth';

/** The signed-in user's chats, refreshed when a new message or answers arrive, plus the total unread count. */
export function useConversations() {
  const { profile } = useAuth();
  const me = profile?.id ?? null;
  const q = useQuery(`convs|${me}`, () => (me ? listConversations(me) : Promise.resolve([])));
  const reload = useRef(q.reload);
  useEffect(() => {
    reload.current = q.reload;
  });

  useEffect(() => {
    if (!me) return;
    const stopLive = watchMessages(() => reload.current());
    const stopLocal = onChatChange(() => reload.current());
    // answers sent or decided also change the list (row-level security limits it to my chats)
    const stopClaims = watchClaims(null, () => reload.current());
    return () => {
      stopLive();
      stopClaims();
      stopLocal();
    };
  }, [me]);

  // The app has these chats now: tell senders their messages arrived (✓✓).
  const newest = (q.data ?? []).reduce((t, c) => (c.last_at > t ? c.last_at : t), '');
  useEffect(() => {
    if (me && newest) markDelivered(me).catch(() => {});
  }, [me, newest]);

  const unread = (q.data ?? []).reduce((n, c) => n + c.unread, 0);
  return { ...q, unread, me };
}
