import { demo, emit } from './demo-store';
import { supabase } from './supabase';
import type { AdminStats, Item, ItemKind, ItemStatus, NewItem, Profile, Report } from './types';

const ITEM_SELECT = '*, owner:profiles(full_name)';

function withOwner(item: Item): Item {
  const p = demo.profiles.find((x) => x.id === item.owner_id);
  return { ...item, owner: p ? { full_name: p.full_name } : null };
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

// ---------- Public feed ----------
export async function listItems(filter: { kind?: ItemKind; city?: string; q?: string } = {}): Promise<Item[]> {
  const q = filter.q?.trim().toLowerCase();
  if (!supabase) {
    return demo.items
      .filter((i) => i.status === 'approved' || i.status === 'returned')
      .filter((i) => !filter.kind || i.kind === filter.kind)
      .filter((i) => !filter.city || i.city === filter.city)
      .filter((i) => !q || i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(withOwner);
  }
  let query = supabase.from('items').select(ITEM_SELECT).in('status', ['approved', 'returned']).order('created_at', { ascending: false }).limit(50);
  if (filter.kind) query = query.eq('kind', filter.kind);
  if (filter.city) query = query.eq('city', filter.city);
  if (q) query = query.ilike('title', `%${q}%`);
  const { data, error } = await query;
  fail(error);
  return (data ?? []) as Item[];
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
    demo.items.push({ ...input, id: demo.nextItemId++, owner_id: userId, photos: [], status: 'pending', created_at: new Date().toISOString() });
    emit();
    return;
  }
  const { error } = await supabase.from('items').insert({ ...input, owner_id: userId });
  fail(error);
}

export async function markReturned(itemId: number): Promise<void> {
  await setItemStatus(itemId, 'returned');
}

export async function reportItem(itemId: number, reporterId: string, reason: string, comment?: string): Promise<void> {
  if (!supabase) {
    demo.reports.push({ id: demo.reports.length + 1, item_id: itemId, reporter_id: reporterId, reason, comment: comment ?? null, status: 'open', created_at: new Date().toISOString() });
    emit();
    return;
  }
  const { error } = await supabase.from('reports').insert({ item_id: itemId, reporter_id: reporterId, reason, comment });
  fail(error);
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
  fail(error);
}

export async function deleteItem(itemId: number): Promise<void> {
  if (!supabase) {
    demo.items.splice(demo.items.findIndex((i) => i.id === itemId), 1);
    demo.reports.forEach((r) => { if (r.item_id === itemId) r.status = 'closed'; });
    emit();
    return;
  }
  const { error } = await supabase.from('items').delete().eq('id', itemId);
  fail(error);
}

export async function pendingItems(): Promise<Item[]> {
  if (!supabase) return demo.items.filter((i) => i.status === 'pending').map(withOwner);
  const { data, error } = await supabase.from('items').select(ITEM_SELECT).eq('status', 'pending').order('created_at');
  fail(error);
  return (data ?? []) as Item[];
}

export async function openReports(): Promise<Report[]> {
  if (!supabase) {
    return demo.reports
      .filter((r) => r.status === 'open')
      .map((r) => {
        const it = demo.items.find((i) => i.id === r.item_id);
        return { ...r, item: it ? { title: it.title, kind: it.kind } : null };
      });
  }
  const { data, error } = await supabase.from('reports').select('*, item:items(title, kind)').eq('status', 'open').order('created_at', { ascending: false });
  fail(error);
  return (data ?? []) as Report[];
}

export async function closeReport(reportId: number): Promise<void> {
  if (!supabase) {
    const r = demo.reports.find((x) => x.id === reportId);
    if (r) r.status = 'closed';
    emit();
    return;
  }
  const { error } = await supabase.from('reports').update({ status: 'closed' }).eq('id', reportId);
  fail(error);
}

export async function listProfiles(): Promise<Profile[]> {
  if (!supabase) return [...demo.profiles];
  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200);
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
  fail(error);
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
