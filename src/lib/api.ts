import { DEMO_USER_ID, demo, emit } from './demo-store';
import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';
import { cleanText } from './clean-text';
import { removePhotos } from './photos';
import { cameFromRecoveryLink, supabase } from './supabase';
import type { AdminStats, AdminUser, AdminUserInput, Claim, ClaimPart, SupportRequest, SupportTopic, ConversationSummary, Item, ItemKind, ItemStatus, Message, NewItem, Profile, Report } from './types';
import { t } from './i18n';
import { friendly, setupError } from './errors';

const ITEM_SELECT = '*, owner:profiles(full_name)';

function withOwner(item: Item): Item {
  const p = demo.profiles.find((x) => x.id === item.owner_id);
  return { ...item, owner: p ? { full_name: p.full_name } : null };
}

/** After a change was saved: throws on error, else tells every open list or counter to reload (badges, admin numbers…). */
function changed(error: { message: string } | null) {
  fail(error);
  emit();
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(friendly(error.message));
}

// ---------- Public feed ----------
/** The public feed, one page at a time (newest first), with the total for the pager. Search looks in titles and descriptions. */
export async function listItems(filter: { kind?: ItemKind; city?: string; q?: string } = {}, page = 1, size = 24): Promise<{ items: Item[]; total: number }> {
  const q = filter.q?.trim().toLowerCase();
  const from = (page - 1) * size;
  if (!supabase) {
    const all = demo.items
      .filter((i) => i.status === 'approved' || i.status === 'returned')
      .filter((i) => !filter.kind || i.kind === filter.kind)
      .filter((i) => !filter.city || i.city === filter.city)
      .filter((i) => !q || i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(withOwner);
    return { items: all.slice(from, from + size), total: all.length };
  }
  let query = supabase.from('items').select(ITEM_SELECT, { count: 'exact' }).in('status', ['approved', 'returned']).order('created_at', { ascending: false }).range(from, from + size - 1);
  if (filter.kind) query = query.eq('kind', filter.kind);
  if (filter.city) query = query.eq('city', filter.city);
  if (q) {
    // characters that mean something in a search pattern or in the filter itself are dropped
    const term = q.replace(/[%_,()\\*"']/g, ' ').trim();
    if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }
  const { data, error, count } = await query;
  fail(error);
  return { items: (data ?? []) as Item[], total: count ?? 0 };
}

export async function getItem(id: number): Promise<Item | null> {
  if (!supabase) {
    const item = demo.items.find((i) => i.id === id);
    return item ? withOwner(item) : null;
  }
  const { data, error } = await supabase.from('items').select(ITEM_SELECT).eq('id', id).maybeSingle();
  fail(error);
  return data as Item | null;
}

export async function myItems(userId: string): Promise<Item[]> {
  if (!supabase) {
    return demo.items.filter((i) => i.owner_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(withOwner);
  }
  const { data, error } = await supabase.from('items').select(ITEM_SELECT).eq('owner_id', userId).order('created_at', { ascending: false });
  fail(error);
  return (data ?? []) as Item[];
}

export async function createItem(userId: string, input: NewItem): Promise<void> {
  if (!supabase) {
    demo.items.push({ ...input, id: demo.nextItemId++, owner_id: userId, status: 'pending', created_at: new Date().toISOString() });
    emit();
    return;
  }
  const { error } = await supabase.from('items').insert({ ...input, owner_id: userId });
  changed(error);
}

export async function markReturned(itemId: number): Promise<void> {
  await setItemStatus(itemId, 'returned');
}

/**
 * The owner changes their post. An approved or rejected post goes back to review (the database does
 * the same), so nothing new is public before an admin sees it. Photos taken out are removed from storage.
 */
export async function updateItem(itemId: number, input: Omit<NewItem, 'kind'>, removedPhotos: string[] = []): Promise<void> {
  if (!supabase) {
    const item = demo.items.find((i) => i.id === itemId);
    if (!item) throw new Error(t('Postimi nuk u gjet'));
    if (item.status === 'returned' || item.status === 'closed') throw new Error(t('Rihape postimin para se ta ndryshosh'));
    Object.assign(item, input, { status: 'pending' });
    emit();
    return;
  }
  const { error } = await supabase.from('items').update(input).eq('id', itemId);
  changed(error);
  if (removedPhotos.length) await removePhotos(removedPhotos).catch(() => undefined);
}

/** The owner hides a post that isn't needed any more (not deleted; can be reopened). */
export async function closeItem(itemId: number): Promise<void> {
  await setItemStatus(itemId, 'closed');
}

/** The owner puts a closed or returned post back up. */
export async function reopenItem(itemId: number): Promise<void> {
  await setItemStatus(itemId, 'approved');
}

/**
 * Reports a post, or (with `person`) the other person in a chat about it.
 * `chatId` is the reporter's own chat about the post; `share` lets admins read it as evidence.
 */
export async function reportItem(itemId: number, reporterId: string, reason: string, comment?: string, chatId?: number | null, share = false, person?: string | null): Promise<void> {
  const row = { item_id: itemId, reporter_id: reporterId, reason, comment: comment ?? null, share_chat: share && !!chatId, conversation_id: share || person ? (chatId ?? null) : null, reported_user_id: person ?? null };
  if (!supabase) {
    if (demo.reports.some((r) => r.item_id === itemId && r.reporter_id === reporterId && (r.reported_user_id ?? null) === row.reported_user_id)) throw new Error(t('Kjo ekziston tashmë.'));
    demo.reports.push({ id: demo.reports.length + 1, status: 'open', created_at: new Date().toISOString(), ...row });
    emit();
    return;
  }
  const { error } = await supabase.from('reports').insert(row);
  changed(error);
}

export type ReportChatLine = { kind: 'message' | 'answers'; sender_name: string; from_reporter: boolean; body: string; created_at: string };
/** Admins: the chat a reporter shared with their report (read-only). */
export async function adminReportChat(reportId: number): Promise<ReportChatLine[]> {
  if (!supabase) {
    const r = demo.reports.find((x) => x.id === reportId);
    if (!r?.share_chat || !r.conversation_id) throw new Error(t('Raportuesi nuk e ka ndarë bisedën.'));
    const name = (id: string) => demo.profiles.find((p) => p.id === id)?.full_name ?? t('Përdorues');
    return demo.messages
      .filter((m) => m.conversation_id === r.conversation_id)
      .map((m) => ({ kind: 'message' as const, sender_name: name(m.sender_id), from_reporter: m.sender_id === r.reporter_id, body: m.body, created_at: m.created_at }));
  }
  const { data, error } = await supabase.rpc('admin_report_chat', { report: reportId });
  fail(error);
  return (data ?? []) as ReportChatLine[];
}

export type PosterHistory = { name: string; joined: string; blocked: boolean; posts: number; returned: number; hidden: number; reports: number; reported_posts: number; person_reports?: number };
/** Admins: a poster's record, to judge a report about them. */
export async function adminPosterHistory(userId: string): Promise<PosterHistory | null> {
  if (!supabase) {
    const p = demo.profiles.find((x) => x.id === userId);
    if (!p) return null;
    const mine = demo.items.filter((i) => i.owner_id === userId);
    const reps = demo.reports.filter((r) => !r.reported_user_id && mine.some((i) => i.id === r.item_id));
    return { name: p.full_name, joined: p.created_at, blocked: !!p.is_blocked, posts: mine.length, returned: mine.filter((i) => i.status === 'returned').length, hidden: mine.filter((i) => i.status === 'rejected').length, reports: reps.length, reported_posts: new Set(reps.map((r) => r.item_id)).size, person_reports: demo.reports.filter((r) => r.reported_user_id === userId).length };
  }
  const { data, error } = await supabase.rpc('admin_poster_history', { target: userId });
  fail(error);
  return (data ?? null) as PosterHistory | null;
}

// ---------- Your data (GDPR / Ligji 06/L-082) ----------
/** Everything Foundly holds about the signed-in person, as one JSON document. */
export async function exportMyData(): Promise<unknown> {
  if (!supabase) {
    const me = demo.profiles.find((p) => p.id === DEMO_USER_ID);
    const mine = demo.conversations.filter((c) => c.user_a === me?.id || c.user_b === me?.id);
    return {
      exported_at: new Date().toISOString(),
      account: me,
      posts: demo.items.filter((i) => i.owner_id === me?.id),
      chats: mine.map((c) => ({ conversation_id: c.id, post_id: c.item_id, messages: demo.messages.filter((m) => m.conversation_id === c.id) })),
      verification_answers_sent: demo.claims.filter((x) => x.claimant_id === me?.id),
      help_requests: demo.supportRequests.filter((r) => r.user_id === me?.id),
    };
  }
  const { data, error } = await supabase.rpc('export_my_data');
  if (error && /export_my_data/.test(error.message)) throw setupError(t('Mungon funksioni export_my_data. Ekzekuto migrimin 20261215110000_gdpr.sql në Supabase.'));
  fail(error);
  return data;
}

/** Saves the export as a file (web) or opens the share sheet (phone). */
export async function downloadMyData(): Promise<void> {
  const data = await exportMyData();
  const text = JSON.stringify(data, null, 2);
  const name = `foundly-te-dhenat-e-mia-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  await Share.share({ title: name, message: text });
}

// ---------- Admin ----------
export async function setItemStatus(itemId: number, status: ItemStatus): Promise<void> {
  if (!supabase) {
    const item = demo.items.find((i) => i.id === itemId);
    if (item) item.status = status;
    emit();
    return;
  }
  const { error } = await supabase.from('items').update({ status }).eq('id', itemId);
  if (error && /invalid input value for enum/i.test(error.message)) throw setupError(t('Mungon ndryshimi për postimet. Ekzekuto migrimin 20261215100000_my_posts.sql në Supabase.'));
  changed(error);
}

/** Deletes a post for good: its chats and reports go with it (database cascade), and its photos are removed from storage. */
export async function deleteItem(itemId: number): Promise<void> {
  if (!supabase) {
    demo.items.splice(demo.items.findIndex((i) => i.id === itemId), 1);
    demo.reports.splice(0, demo.reports.length, ...demo.reports.filter((r) => r.item_id !== itemId));
    emit();
    return;
  }
  const { data: item } = await supabase.from('items').select('photos').eq('id', itemId).maybeSingle();
  const { error } = await supabase.from('items').delete().eq('id', itemId);
  changed(error);
  if (item?.photos?.length) await removePhotos(item.photos).catch(() => undefined); // the post is gone either way
}

/** Admin: every post in any status, newest first. */
export async function allItems(): Promise<Item[]> {
  if (!supabase) return [...demo.items].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(withOwner);
  const { data, error } = await supabase.from('items').select(ITEM_SELECT).order('created_at', { ascending: false }).limit(2000);
  fail(error);
  return (data ?? []) as Item[];
}

export async function pendingItems(): Promise<Item[]> {
  if (!supabase) return demo.items.filter((i) => i.status === 'pending').map(withOwner);
  const { data, error } = await supabase.from('items').select(ITEM_SELECT).eq('status', 'pending').order('created_at');
  fail(error);
  return (data ?? []) as Item[];
}

export async function listReports(status: 'open' | 'closed' = 'open'): Promise<Report[]> {
  if (!supabase) {
    return demo.reports
      .filter((r) => r.status === status)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((r) => {
        const it = demo.items.find((i) => i.id === r.item_id);
        const by = demo.profiles.find((p) => p.id === r.reporter_id);
        const who = r.reported_user_id ? demo.profiles.find((p) => p.id === r.reported_user_id) : null;
        return {
          ...r,
          item: it ? { title: it.title, kind: it.kind, status: it.status, photos: it.photos, owner_id: it.owner_id, category: it.category } : null,
          reporter: by ? { full_name: by.full_name } : null,
          reported: who ? { full_name: who.full_name } : null,
        };
      });
  }
  const { data, error } = await supabase
    .from('reports')
    .select('*, item:items(title, kind, status, photos, owner_id, category), reporter:profiles!reports_reporter_id_fkey(full_name), reported:profiles!reports_reported_user_id_fkey(full_name)')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(200);
  fail(error);
  return (data ?? []) as Report[];
}
export const openReports = () => listReports('open');

export async function closeReport(reportId: number): Promise<void> {
  if (!supabase) {
    const r = demo.reports.find((x) => x.id === reportId);
    if (r) r.status = 'closed';
    emit();
    return;
  }
  const { error } = await supabase.from('reports').update({ status: 'closed' }).eq('id', reportId);
  changed(error);
}

/** Closes every open report about one post (after the admin acted on it). */
/** Closes these reports (one decision about one post or one person). */
export async function closeReports(ids: number[]): Promise<void> {
  if (!supabase) {
    demo.reports.forEach((r) => {
      if (ids.includes(r.id)) r.status = 'closed';
    });
    emit();
    return;
  }
  const { error } = await supabase.from('reports').update({ status: 'closed' }).in('id', ids).eq('status', 'open');
  changed(error);
}

export async function closeReportsForItem(itemId: number): Promise<void> {
  if (!supabase) {
    demo.reports.forEach((r) => {
      if (r.item_id === itemId) r.status = 'closed';
    });
    emit();
    return;
  }
  const { error } = await supabase.from('reports').update({ status: 'closed' }).eq('item_id', itemId).eq('status', 'open');
  changed(error);
}

export async function listProfiles(): Promise<Profile[]> {
  if (!supabase) return [...demo.profiles];
  const { data, error } = await supabase.rpc('admin_profiles');
  fail(error);
  return (data ?? []) as Profile[];
}

export async function setBlocked(userId: string, blocked: boolean): Promise<void> {
  if (!supabase) {
    const p = demo.profiles.find((x) => x.id === userId);
    if (p) p.is_blocked = blocked;
    emit();
    return;
  }
  const { error } = await supabase.from('profiles').update({ is_blocked: blocked }).eq('id', userId);
  changed(error);
}

// ---------- My account (Settings) ----------
export async function updateMyProfile(id: string, input: { full_name: string; city: string | null }): Promise<void> {
  const full_name = input.full_name.trim();
  if (full_name.length < 2 || full_name.length > 80) throw new Error(t('Emri duhet të ketë 2 deri në 80 shkronja'));
  if (!supabase) {
    const p = demo.profiles.find((x) => x.id === id);
    if (p) Object.assign(p, { full_name, city: input.city });
    emit();
    return;
  }
  const { error } = await supabase.from('profiles').update({ full_name, city: input.city }).eq('id', id);
  changed(error);
}

export async function myEmail(): Promise<string | null> {
  if (!supabase) return 'arta.krasniqi@shembull.com';
  const { data } = await supabase.auth.getUser();
  return data.user?.email ?? null;
}

/** Checks the current password first, so an open laptop is not enough to take over the account. */
export async function changePassword(current: string, next: string): Promise<void> {
  if (next.length < 8) throw new Error(t('Fjalëkalimi i ri duhet të ketë të paktën 8 shenja'));
  if (!supabase) return;
  const email = await myEmail();
  if (!email) throw new Error(t('Hyr përsëri'));
  const check = await supabase.auth.signInWithPassword({ email, password: current });
  if (check.error) throw new Error(t('Fjalëkalimi i tanishëm është i gabuar'));
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) throw new Error(/same|different/i.test(error.message) ? t('Fjalëkalimi i ri duhet të ndryshojë nga i vjetri') : friendly(error.message));
}

/** Supabase sends a confirmation link to the new address; the email changes once it is opened. */
export async function changeEmail(next: string): Promise<void> {
  const email = next.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(t('Email-i nuk duket i saktë'));
  if (!supabase) return;
  const { error } = await supabase.auth.updateUser({ email });
  if (error) throw new Error(/already|registered|exists/i.test(error.message) ? t('Ky email ka tashmë një llogari') : friendly(error.message));
}

export async function deleteMyAccount(id: string): Promise<void> {
  if (!supabase) {
    demo.profiles.splice(demo.profiles.findIndex((p) => p.id === id), 1);
    demo.items.splice(0, demo.items.length, ...demo.items.filter((i) => i.owner_id !== id));
    emit();
    return;
  }
  const { data, error } = await supabase.rpc('delete_my_account');
  if (error && /delete_my_account/.test(error.message)) throw setupError(t('Mungon funksioni delete_my_account. Ekzekuto migrimin 20261215040000_delete_my_account.sql në Supabase.'));
  changed(error);
  const paths = (data ?? []) as string[];
  if (paths.length) await removePhotos(paths).catch(() => undefined);
}

// ---------- Claim with verification ----------
export const MAX_CLAIM_TRIES = 3;
const missingClaims = (msg: string) => /claims|submit_claim|decide_claim/.test(msg);
const CLAIMS_SQL = 'Mungojnë ndryshimet për verifikimin. Ekzekuto migrimet 20261215060000_claims.sql, 20261215070000_claim_steps.sql, 20261215080000_claim_lost.sql dhe 20261215090000_claim_inbox.sql në Supabase.';

export type ClaimAnswers = { answer: string; where: string; when: string };

/** All answers sent in one chat, newest first (only the two people and admins can read them). */
export async function chatClaims(conversationId: number): Promise<Claim[]> {
  if (!supabase) return demo.claims.filter((c) => c.conversation_id === conversationId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const { data, error } = await supabase.from('claims').select('*').eq('conversation_id', conversationId).order('created_at', { ascending: false });
  if (error && missingClaims(error.message)) return [];
  fail(error);
  return (data ?? []) as Claim[];
}

/**
 * The person who opened the chat sends three separate answers; the post's owner decides.
 * Found post: the finder's question, where and when they lost it. Lost post: the owner's question, where and when they found it.
 */
export async function submitClaim(conversationId: number, me: string, input: ClaimAnswers): Promise<void> {
  const answer = input.answer.trim();
  const where = input.where.trim();
  const when = input.when.trim();
  if (answer.length < 2) throw new Error(t('Përgjigju pyetjes së parë'));
  if (where.length < 2) throw new Error(t('Shkruaj vendin'));
  if (when.length < 2) throw new Error(t('Shkruaj kohën'));
  if (!supabase) {
    const conv = demo.conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error(t('Biseda nuk u gjet'));
    const id = demo.nextClaimId++;
    demo.claims.push({ id, item_id: conv.item_id, conversation_id: conversationId, claimant_id: me, answer, answer_where: where, answer_when: when, status: 'pending', decided_at: null, created_at: new Date().toISOString() });
    conv.last_message_at = conv.b_read_at = nowIso();
    emit();
    // demo: the finder answers after a moment, so the whole flow can be seen
    setTimeout(() => {
      const c = demo.claims.find((x) => x.id === id);
      if (c?.status === 'pending') {
        const kind = demo.items.find((i) => i.id === c.item_id)?.kind;
        c.status = kind === 'lost' || /e kuqe|red/i.test(c.answer) ? 'accepted' : 'rejected';
        c.decided_at = new Date().toISOString();
        if (c.status === 'rejected') {
          c.wrong_parts = ['answer'];
          c.reject_note = 'Ngjyra nuk është ajo.';
        }
        conv.last_message_at = c.decided_at;
        emit();
      }
    }, 4000);
    return;
  }
  const { error } = await supabase.rpc('submit_claim', { conv: conversationId, answer_text: answer, where_text: where, when_text: when });
  if (error && /submit_claim|answer_where|function/i.test(error.message) && /function|column|schema cache/i.test(error.message)) throw setupError(t(CLAIMS_SQL));
  changed(error);
}

/** Every chat stays closed until the post's owner accepts the answers in it. */
export function chatLocked(kind: string | null | undefined, claims: Claim[] | null | undefined): boolean {
  return !!kind && !(claims ?? []).some((c) => c.status === 'accepted');
}

function demoDecided(c: Claim) {
  const conv = demo.conversations.find((x) => x.id === c.conversation_id);
  if (conv) conv.last_message_at = conv.a_read_at = nowIso();
}

/** The post's owner accepts the answers: the chat opens. */
export async function decideClaim(claimId: number, accept: boolean): Promise<void> {
  if (!supabase) {
    const c = demo.claims.find((x) => x.id === claimId);
    if (c) {
      c.status = accept ? 'accepted' : 'rejected';
      c.decided_at = new Date().toISOString();
      if (accept) demo.claims.forEach((o) => o.item_id === c.item_id && o.status === 'pending' && o.id !== c.id && (o.status = 'rejected'));
      demoDecided(c);
    }
    emit();
    return;
  }
  const { error } = await supabase.rpc('decide_claim', { claim: claimId, accept });
  changed(error);
}

/** The answers don't match: which ones, and an optional short note for the sender. */
export async function rejectClaim(claimId: number, parts: ClaimPart[], note: string): Promise<void> {
  const clean = note.trim();
  if (clean.length > 200) throw new Error(t('Shënimi është shumë i gjatë'));
  if (!supabase) {
    const c = demo.claims.find((x) => x.id === claimId);
    if (c) {
      c.status = 'rejected';
      c.decided_at = new Date().toISOString();
      c.wrong_parts = parts;
      c.reject_note = clean || null;
      demoDecided(c);
    }
    emit();
    return;
  }
  const { error } = await supabase.rpc('reject_claim', { claim: claimId, parts, note: clean || null });
  if (error && /reject_claim/.test(error.message)) throw setupError(t(CLAIMS_SQL));
  changed(error);
}

export async function withdrawClaim(claimId: number): Promise<void> {
  if (!supabase) {
    const c = demo.claims.find((x) => x.id === claimId);
    if (c) c.status = 'withdrawn';
    emit();
    return;
  }
  const { error } = await supabase.rpc('withdraw_claim', { claim: claimId });
  changed(error);
}

/** Live: answers arrive or are decided in this chat (or in any of my chats, with null). */
export function watchClaims(conversationId: number | null, onChange: () => void): () => void {
  if (!supabase) return () => {};
  const client = supabase;
  const channel = client
    .channel(`claims-${conversationId ?? 'all'}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'claims', ...(conversationId ? { filter: `conversation_id=eq.${conversationId}` } : {}) }, () => onChange())
    .subscribe();
  return () => {
    client.removeChannel(channel);
  };
}

// ---------- Forgot password ----------
/** Where the reset email's link opens: this site's /reset-password page, or the app (foundly://reset-password) on a phone. */
function resetUrl(): string | undefined {
  if (Platform.OS !== 'web') return Linking.createURL('/reset-password');
  if (typeof window !== 'undefined' && window.location?.origin) return `${window.location.origin}/reset-password`;
  return undefined;
}

/**
 * Sends the reset email. It never says whether an account exists for the address,
 * so nobody can use this form to find out who has an account.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error(t('Shkruaj një email të saktë.'));
  if (!supabase) return;
  const { error } = await supabase.auth.resetPasswordForEmail(clean, { redirectTo: resetUrl() });
  if (error) {
    if (/rate|seconds|too many/i.test(error.message)) throw new Error(t('Prit pak para se ta kërkosh sërish lidhjen.'));
    if (/not found|no user/i.test(error.message)) return; // same answer as for a real account
    throw new Error(friendly(error.message));
  }
}

/** On the reset page: is there a recovery session from the email link? */
export async function hasRecoverySession(): Promise<boolean> {
  if (!supabase) return true;
  const { data } = await supabase.auth.getSession();
  return !!data.session && cameFromRecoveryLink();
}

export async function setNewPassword(password: string): Promise<void> {
  if (password.length < 8) throw new Error(t('Fjalëkalimi duhet të ketë të paktën 8 shkronja.'));
  if (!supabase) return;
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (/same|different/i.test(error.message)) throw new Error(t('Fjalëkalimi i ri duhet të ndryshojë nga i vjetri'));
    if (/session|jwt|expired/i.test(error.message)) throw new Error(t('Lidhja ka skaduar. Kërko një lidhje të re.'));
    throw new Error(friendly(error.message));
  }
}

// ---------- Help requests (Siguria dhe ndihma) ----------
export async function mySupportRequests(userId: string): Promise<SupportRequest[]> {
  if (!supabase) return demo.supportRequests.filter((r) => r.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const { data, error } = await supabase.from('support_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100);
  if (error && /support_requests/.test(error.message)) throw setupError(t('Mungon tabela support_requests. Ekzekuto migrimin 20261215050000_support.sql në Supabase.'));
  fail(error);
  return (data ?? []) as SupportRequest[];
}

export async function sendSupportRequest(userId: string, topic: SupportTopic, message: string): Promise<void> {
  const body = message.trim();
  if (body.length < 5) throw new Error(t('Shkruaj pak më shumë, të paktën 5 shenja.'));
  if (body.length > 2000) throw new Error(t('Mesazhi është shumë i gjatë (deri në 2000 shkronja).'));
  if (!supabase) {
    if (demo.supportRequests.filter((r) => r.user_id === userId && r.status === 'open').length >= 5) throw new Error(t('Ke tashmë 5 kërkesa të hapura. Prit përgjigjen e ekipit.'));
    demo.supportRequests.push({ id: demo.nextSupportId++, user_id: userId, topic, message: body, status: 'open', admin_reply: null, answered_at: null, created_at: new Date().toISOString() });
    emit();
    return;
  }
  const { error } = await supabase.from('support_requests').insert({ user_id: userId, topic, message: body });
  changed(error);
}

/** The person deletes one of their own help requests once it is answered or closed. */
export async function deleteMySupportRequest(id: number): Promise<void> {
  if (!supabase) {
    const i = demo.supportRequests.findIndex((x) => x.id === id && x.status !== 'open');
    if (i >= 0) demo.supportRequests.splice(i, 1);
    emit();
    return;
  }
  const { data, error } = await supabase.from('support_requests').delete().eq('id', id).neq('status', 'open').select('id');
  fail(error);
  if (!data?.length) throw new Error(t('Kërkesa nuk u fshi. Kërkesat e hapura nuk mund të fshihen.'));
  emit();
}

export type OtherContext = 'category' | 'city' | 'city_filter' | 'report_reason' | 'person_reason' | 'help_topic';
/**
 * Saves that someone picked "Tjetër" (a click), or sent a form with it (a submit, with what they typed),
 * so admins can see which options are missing. Never blocks or fails the person's action.
 */
export function trackOther(context: OtherContext, kind: 'click' | 'submit', value?: string | null): void {
  const v = value?.trim().slice(0, 200) || null;
  if (!supabase) {
    demo.otherChoices.push({ context, kind, value: context === 'help_topic' ? null : v, created_at: new Date().toISOString() });
    return;
  }
  void supabase.rpc('log_other_choice', { p_context: context, p_kind: kind, p_value: v }).then(
    () => undefined,
    () => undefined,
  );
}

export type OtherSummary = {
  totals: { context: OtherContext; clicks: number; submits: number; clicks_30: number; submits_30: number; people: number }[];
  top: { context: OtherContext; value: string; n: number; last_at: string }[];
};
/** Admins: how often "Tjetër" is picked, and what people typed. */
export async function adminOtherSummary(): Promise<OtherSummary> {
  if (!supabase) {
    const rows = demo.otherChoices;
    const contexts = [...new Set(rows.map((r) => r.context))].sort();
    const recent = (r: { created_at: string }) => Date.now() - new Date(r.created_at).getTime() < 30 * 864e5;
    const totals = contexts.map((c) => {
      const mine = rows.filter((r) => r.context === c);
      return { context: c, clicks: mine.filter((r) => r.kind === 'click').length, submits: mine.filter((r) => r.kind === 'submit').length, clicks_30: mine.filter((r) => r.kind === 'click' && recent(r)).length, submits_30: mine.filter((r) => r.kind === 'submit' && recent(r)).length, people: 1 };
    });
    const top: OtherSummary['top'] = [];
    contexts.forEach((c) => {
      const counts = new Map<string, { value: string; n: number; last_at: string }>();
      rows.filter((r) => r.context === c && r.kind === 'submit' && r.value).forEach((r) => {
        const k = r.value!.toLowerCase();
        const e = counts.get(k) ?? { value: r.value!, n: 0, last_at: r.created_at };
        e.n++;
        if (r.created_at > e.last_at) e.last_at = r.created_at;
        counts.set(k, e);
      });
      [...counts.values()].sort((a, b) => b.n - a.n).slice(0, 15).forEach((e) => top.push({ context: c, ...e }));
    });
    return { totals, top };
  }
  const { data, error } = await supabase.rpc('admin_other_summary');
  fail(error);
  return (data ?? { totals: [], top: [] }) as OtherSummary;
}

export async function adminSupportRequests(): Promise<SupportRequest[]> {
  if (!supabase) {
    return [...demo.supportRequests]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((r) => ({ ...r, user: { full_name: demo.profiles.find((p) => p.id === r.user_id)?.full_name ?? '' } }));
  }
  const { data, error } = await supabase.from('support_requests').select('*, user:profiles(full_name)').order('created_at', { ascending: false }).limit(1000);
  if (error && /support_requests/.test(error.message)) throw setupError(t('Mungon tabela support_requests. Ekzekuto migrimin 20261215050000_support.sql në Supabase.'));
  fail(error);
  return (data ?? []) as SupportRequest[];
}

export async function answerSupportRequest(id: number, reply: string): Promise<void> {
  const text = reply.trim();
  if (!text) throw new Error(t('Shkruaj përgjigjen.'));
  if (!supabase) {
    const r = demo.supportRequests.find((x) => x.id === id);
    if (r) Object.assign(r, { admin_reply: text, status: 'answered', answered_at: new Date().toISOString() });
    emit();
    return;
  }
  const { error } = await supabase.from('support_requests').update({ admin_reply: text, status: 'answered' }).eq('id', id);
  changed(error);
}

export async function setSupportStatus(id: number, status: SupportRequest['status']): Promise<void> {
  if (!supabase) {
    const r = demo.supportRequests.find((x) => x.id === id);
    if (r) r.status = status;
    emit();
    return;
  }
  const { error } = await supabase.from('support_requests').update({ status }).eq('id', id);
  changed(error);
}

// ---------- Admin: accounts ----------
const demoEmail = (name: string) =>
  `${name.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, '.') || 'perdorues'}@shembull.com`;

export async function adminUsers(): Promise<AdminUser[]> {
  if (!supabase) {
    return [...demo.profiles]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((p) => ({ ...p, email: (p as AdminUser).email ?? demoEmail(p.full_name), last_sign_in_at: (p as AdminUser).last_sign_in_at ?? null }));
  }
  const { data, error } = await supabase.rpc('admin_users');
  if (error && /admin_users/.test(error.message)) throw setupError(t('Mungon funksioni admin_users. Ekzekuto migrimin 20261215030000_admin_users.sql në Supabase.'));
  fail(error);
  return (data ?? []) as AdminUser[];
}

export async function adminCreateUser(input: AdminUserInput & { email: string; password: string }): Promise<void> {
  if (!supabase) {
    const email = input.email.trim().toLowerCase();
    if ((demo.profiles as AdminUser[]).some((p) => (p.email ?? demoEmail(p.full_name)) === email)) throw new Error(t('Ky email ka tashmë një llogari'));
    demo.profiles.push({
      id: `u-${Date.now()}`,
      full_name: input.full_name.trim(),
      city: input.city,
      role: input.role,
      is_blocked: false,
      created_at: new Date().toISOString(),
      email,
      last_sign_in_at: null,
    } as AdminUser);
    emit();
    return;
  }
  const { data, error } = await supabase.functions.invoke('admin-create-user', { body: input });
  if (error) {
    // the function's own message, e.g. "Ky email ka tashmë një llogari"
    const ctx = (error as { context?: Response }).context;
    let msg = '';
    try {
      msg = ((await ctx?.json()) as { error?: string } | undefined)?.error ?? '';
    } catch {
      /* not JSON */
    }
    if (!msg && (ctx?.status === 404 || /Failed to send|fetch/i.test(error.message))) {
      msg = 'Funksioni admin-create-user nuk është vendosur ende në Supabase (Edge Functions).';
    }
    throw new Error(msg ? friendly(msg) : friendly(error.message));
  }
  emit();
  if ((data as { warning?: string })?.warning) throw new Error((data as { warning: string }).warning);
}

export async function adminUpdateUser(id: string, input: AdminUserInput): Promise<void> {
  if (!supabase) {
    const p = demo.profiles.find((x) => x.id === id);
    if (p) Object.assign(p, { full_name: input.full_name.trim(), city: input.city, role: input.role, is_blocked: input.role === 'admin' ? false : p.is_blocked });
    emit();
    return;
  }
  const { error } = await supabase.rpc('admin_update_user', { target: id, new_name: input.full_name, new_city: input.city ?? '', new_role: input.role });
  changed(error);
}

/** Deletes the account with everything it posted; then clears its photos from storage. */
export async function adminDeleteUser(id: string): Promise<void> {
  if (!supabase) {
    demo.profiles.splice(demo.profiles.findIndex((p) => p.id === id), 1);
    const gone = new Set(demo.items.filter((i) => i.owner_id === id).map((i) => i.id));
    demo.items.splice(0, demo.items.length, ...demo.items.filter((i) => !gone.has(i.id)));
    demo.reports.splice(0, demo.reports.length, ...demo.reports.filter((r) => !gone.has(r.item_id) && r.reporter_id !== id));
    emit();
    return;
  }
  const { data, error } = await supabase.rpc('admin_delete_user', { target: id });
  changed(error);
  const paths = (data ?? []) as string[];
  if (paths.length) await removePhotos(paths).catch(() => undefined);
}

export async function adminStats(): Promise<AdminStats> {
  if (!supabase) {
    return {
      pending: demo.items.filter((i) => i.status === 'pending').length,
      openReports: demo.reports.filter((r) => r.status === 'open').length,
      live: demo.items.filter((i) => i.status === 'approved').length,
      returned: demo.items.filter((i) => i.status === 'returned').length,
    };
  }
  const count = async (table: 'items' | 'reports', col: string, val: string) => {
    const { count: n, error } = await supabase!.from(table).select('id', { count: 'exact', head: true }).eq(col, val);
    fail(error);
    return n ?? 0;
  };
  const [pending, openR, live, returned] = await Promise.all([
    count('items', 'status', 'pending'),
    count('reports', 'status', 'open'),
    count('items', 'status', 'approved'),
    count('items', 'status', 'returned'),
  ]);
  return { pending, openReports: openR, live, returned };
}

// ---------- Chat ----------
// Tells chat lists and unread badges to refresh (a chat was read or a message was sent).
const chatListeners = new Set<() => void>();
export function onChatChange(fn: () => void): () => void {
  chatListeners.add(fn);
  return () => {
    chatListeners.delete(fn);
  };
}
function chatChanged() {
  chatListeners.forEach((fn) => fn());
}
const nowIso = () => new Date().toISOString();

function demoSummary(c: (typeof demo.conversations)[number], me: string): ConversationSummary {
  const item = demo.items.find((i) => i.id === c.item_id);
  const otherId = c.user_a === me ? c.user_b : c.user_a;
  const other = demo.profiles.find((p) => p.id === otherId);
  const msgs = demo.messages.filter((m) => m.conversation_id === c.id);
  const last = msgs[msgs.length - 1];
  const readAt = c.user_a === me ? c.a_read_at : c.b_read_at;
  const claim = demo.claims.filter((x) => x.conversation_id === c.id && x.status !== 'withdrawn').sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const owner = c.user_a === me;
  const claimNew = !!claim && (owner ? claim.status === 'pending' && claim.created_at > readAt : claim.status !== 'pending' && (claim.decided_at ?? '') > readAt);
  return {
    id: c.id,
    item_id: c.item_id,
    item_title: item?.title ?? t('Postim i fshehur'),
    item_kind: item?.kind ?? null,
    i_am_owner: c.user_a === me,
    other_id: otherId,
    other_name: other?.full_name ?? t('Përdorues'),
    last_body: last?.body ?? null,
    last_sender: last?.sender_id ?? null,
    last_at: c.last_message_at,
    unread: msgs.filter((m) => m.sender_id !== me && m.created_at > readAt).length + (claimNew ? 1 : 0),
    claim_status: (claim?.status as ConversationSummary['claim_status']) ?? null,
    other_read_at: c.user_a === me ? c.b_read_at : c.a_read_at,
    other_delivered_at: c.user_a === me ? c.b_delivered_at : c.a_delivered_at,
  };
}

/** The signed-in user's chats, newest first. */
export async function listConversations(me: string): Promise<ConversationSummary[]> {
  if (!supabase) {
    return demo.conversations
      .filter((c) => c.user_a === me || c.user_b === me)
      .map((c) => demoSummary(c, me))
      .filter((c) => c.last_body !== null || !!c.claim_status || !c.i_am_owner)
      .sort((a, b) => b.last_at.localeCompare(a.last_at));
  }
  const { data, error } = await supabase.rpc('my_conversations');
  fail(error);
  return (data ?? []) as ConversationSummary[];
}

/** Opens the chat about a post with its owner (reuses an existing one). Returns the chat id. */
export async function startConversation(itemId: number, me: string): Promise<number> {
  if (!supabase) {
    const item = demo.items.find((i) => i.id === itemId);
    if (!item) throw new Error(t('Postimi nuk u gjet.'));
    if (item.owner_id === me) throw new Error(t('Ky është postimi yt.'));
    const found = demo.conversations.find((c) => c.item_id === itemId && c.user_b === me);
    if (found) return found.id;
    const id = demo.nextConversationId++;
    demo.conversations.push({ id, item_id: itemId, user_a: item.owner_id, user_b: me, a_read_at: nowIso(), b_read_at: nowIso(), a_delivered_at: nowIso(), b_delivered_at: nowIso(), last_message_at: nowIso() });
    emit();
    return id;
  }
  const { data, error } = await supabase.rpc('start_conversation', { p_item_id: itemId });
  changed(error);
  return data as number;
}

export async function getConversation(id: number, me: string): Promise<ConversationSummary | null> {
  const all = await listConversations(me);
  return all.find((c) => c.id === id) ?? null;
}

export async function listMessages(conversationId: number): Promise<Message[]> {
  if (!supabase) return demo.messages.filter((m) => m.conversation_id === conversationId);
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(500);
  fail(error);
  return (data ?? []) as Message[];
}

export async function sendMessage(conversationId: number, me: string, body: string): Promise<Message> {
  const text = cleanText(body.trim());
  if (!text) throw new Error(t('Shkruaj një mesazh.'));
  if (text.length > 2000) throw new Error(t('Mesazhi është shumë i gjatë (deri në 2000 shkronja).'));
  if (!supabase) {
    const conv = demo.conversations.find((x) => x.id === conversationId);
    const it = conv && demo.items.find((i) => i.id === conv.item_id);
    if (chatLocked(it?.kind, demo.claims.filter((x) => x.conversation_id === conversationId))) throw new Error(t('Biseda hapet pasi të konfirmohen përgjigjet'));
    const m: Message = { id: demo.nextMessageId++, conversation_id: conversationId, sender_id: me, body: text, created_at: nowIso() };
    demo.messages.push(m);
    const c = demo.conversations.find((x) => x.id === conversationId);
    if (c) {
      c.last_message_at = m.created_at;
      if (c.user_a === me) c.a_read_at = m.created_at;
      else c.b_read_at = m.created_at;
      demoReply(c, me);
    }
    emit();
    return m;
  }
  const { data, error } = await supabase.from('messages').insert({ conversation_id: conversationId, sender_id: me, body: text }).select().single();
  fail(error);
  chatChanged();
  return data as Message;
}

export async function markRead(conversationId: number, me: string): Promise<void> {
  if (!supabase) {
    const c = demo.conversations.find((x) => x.id === conversationId);
    if (!c) return;
    const before = c.user_a === me ? c.a_read_at : c.b_read_at;
    const lastMsg = demo.messages.filter((m) => m.conversation_id === conversationId).pop()?.created_at ?? '';
    const lastClaim = demo.claims
      .filter((x) => x.conversation_id === conversationId)
      .map((x) => (x.decided_at && x.decided_at > x.created_at ? x.decided_at : x.created_at))
      .sort()
      .pop() ?? '';
    const last = lastMsg > lastClaim ? lastMsg : lastClaim;
    if (!last || last <= before) return; // nothing new: no re-render loop
    if (c.user_a === me) c.a_read_at = c.a_delivered_at = nowIso();
    else c.b_read_at = c.b_delivered_at = nowIso();
    emit();
    return;
  }
  const { error } = await supabase.rpc('mark_conversation_read', { p_conversation_id: conversationId });
  fail(error);
  chatChanged();
}

/**
 * Calls `onMessage` for every new message the user may see (row-level security filters them),
 * optionally only for one chat. Returns a function that stops listening.
 */
export function watchMessages(onMessage: (m: Message) => void, conversationId?: number): () => void {
  if (!supabase) return () => {};
  const client = supabase;
  const channel = client
    .channel(`messages-${conversationId ?? 'all'}-${Math.random().toString(36).slice(2)}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', ...(conversationId ? { filter: `conversation_id=eq.${conversationId}` } : {}) },
      (payload) => onMessage(payload.new as Message),
    )
    .subscribe();
  return () => {
    client.removeChannel(channel);
  };
}

// ---------- Chat: typing and read receipts ----------
type TypingListener = (userId: string) => void;
const demoTyping = new Map<number, Set<TypingListener>>();

const DEMO_REPLIES = [
  'Faleminderit! Po e shoh tani 🙂',
  'Në rregull. Kur të përshtatet të takohemi?',
  'Mund të ma përshkruash edhe pak? 👍',
  'Po, mund të takohemi sot pasdite te qendra.',
];

/** Demo only: the other person reads your message, types for a moment and answers. */
function demoReply(c: (typeof demo.conversations)[number], me: string) {
  const other = c.user_a === me ? c.user_b : c.user_a;
  setTimeout(() => {
    if (c.user_a === other) c.a_delivered_at = nowIso();
    else c.b_delivered_at = nowIso();
    emit();
  }, 700);
  setTimeout(() => {
    if (c.user_a === other) c.a_read_at = c.a_delivered_at = nowIso();
    else c.b_read_at = c.b_delivered_at = nowIso();
    emit();
  }, 2000);
  setTimeout(() => demoTyping.get(c.id)?.forEach((fn) => fn(other)), 2500);
  setTimeout(() => demoTyping.get(c.id)?.forEach((fn) => fn(other)), 4000);
  setTimeout(() => {
    const reply = DEMO_REPLIES[demo.nextMessageId % DEMO_REPLIES.length]!;
    demo.messages.push({ id: demo.nextMessageId++, conversation_id: c.id, sender_id: other, body: reply, created_at: nowIso() });
    c.last_message_at = nowIso();
    if (c.user_a === other) c.a_read_at = c.a_delivered_at = nowIso();
    else c.b_read_at = c.b_delivered_at = nowIso();
    emit();
  }, 5200);
}

/**
 * "Po shkruan…": tells the other person you are typing (call `typing()` on each key, it sends at most every 2 s)
 * and calls `onTyping` when they are. Uses Supabase Realtime broadcast; nothing is stored.
 */
export function typingChannel(conversationId: number, me: string, onTyping: TypingListener) {
  if (!supabase) {
    const set = demoTyping.get(conversationId) ?? new Set<TypingListener>();
    set.add(onTyping);
    demoTyping.set(conversationId, set);
    return { typing: () => {}, stop: () => set.delete(onTyping) };
  }
  const client = supabase;
  // private: only the two people in the chat may listen or send (database rule on realtime.messages)
  const channel = client.channel(`typing:${conversationId}`, { config: { private: true, broadcast: { self: false } } });
  channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
    const id = (payload as { user_id?: string })?.user_id;
    if (id && id !== me) onTyping(id);
  });
  channel.subscribe();
  let last = 0;
  return {
    typing() {
      const t = Date.now();
      if (t - last < 2000) return;
      last = t;
      channel.send({ type: 'broadcast', event: 'typing', payload: { user_id: me } });
    },
    stop() {
      client.removeChannel(channel);
    },
  };
}

/** Calls `onChange` when the chat row changes (e.g. the other person read it). */
export function watchConversation(conversationId: number, onChange: () => void): () => void {
  if (!supabase) return () => {};
  const client = supabase;
  const channel = client
    .channel(`conversation-${conversationId}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations', filter: `id=eq.${conversationId}` }, () => onChange())
    .subscribe();
  return () => {
    client.removeChannel(channel);
  };
}

/** Everything up to now has reached this person's app ("Dorëzuar" for the sender). Quiet if the SQL isn't installed yet. */
export async function markDelivered(me: string): Promise<void> {
  if (!supabase) {
    let changed = false;
    for (const c of demo.conversations) {
      const mine = c.user_a === me ? 'a_delivered_at' : c.user_b === me ? 'b_delivered_at' : null;
      if (mine && c[mine] < c.last_message_at) {
        c[mine] = nowIso();
        changed = true;
      }
    }
    if (changed) emit();
    return;
  }
  await supabase.rpc('mark_delivered');
}

export type TickState = 'sent' | 'delivered' | 'read';

/** Where my message stands for the other person. */
export function tickState(createdAt: string, c: { other_read_at?: string | null; other_delivered_at?: string | null }): TickState {
  if (c.other_read_at && c.other_read_at >= createdAt) return 'read';
  if (c.other_delivered_at && c.other_delivered_at >= createdAt) return 'delivered';
  return 'sent';
}
