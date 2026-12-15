// Supabase Edge Function: an admin creates a new account (email + password) from the admin panel.
// Creating accounts needs the auth admin API and the secret key, which must never be in the app,
// so it runs here. The function checks by itself that the caller is a signed-in, unblocked admin.
//
// Deploy: Supabase dashboard -> Edge Functions -> Deploy a new function -> name "admin-create-user",
// paste this file, and turn OFF "Verify JWT" (this code verifies the caller itself).
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// The secret key: older projects expose SUPABASE_SERVICE_ROLE_KEY, newer ones SUPABASE_SECRET_KEYS (JSON).
function secretKey(): string | undefined {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
    return keys.default ?? Object.values(keys)[0];
  } catch {
    return undefined;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Vetëm POST' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const key = secretKey();
  if (!url || !key) return json({ error: 'Funksionit i mungon çelësi sekret i Supabase' }, 500);
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // Who is calling?
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return json({ error: 'Hyr përsëri si admin' }, 401);
  const { data: me } = await admin.from('profiles').select('role, is_blocked').eq('id', caller.user.id).maybeSingle();
  if (!me || me.role !== 'admin' || me.is_blocked) return json({ error: 'Vetëm adminët mund të shtojnë përdorues' }, 403);

  // What to create
  let body: { email?: string; password?: string; full_name?: string; city?: string | null; role?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Kërkesë e pavlefshme' }, 400);
  }
  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  const fullName = (body.full_name ?? '').trim();
  const city = (body.city ?? '').trim() || null;
  const role = body.role === 'admin' ? 'admin' : 'user';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Email-i nuk duket i saktë' }, 400);
  if (password.length < 8) return json({ error: 'Fjalëkalimi duhet të ketë të paktën 8 shenja' }, 400);
  if (fullName.length < 2 || fullName.length > 80) return json({ error: 'Emri duhet të ketë 2 deri në 80 shkronja' }, 400);

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // the admin vouches for it; the person can sign in right away
    user_metadata: { full_name: fullName, city },
  });
  if (error || !data.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? '');
    return json({ error: taken ? 'Ky email ka tashmë një llogari' : (error?.message ?? 'Llogaria nuk u krijua') }, taken ? 409 : 400);
  }

  // The sign-up trigger always creates role "user"; promote only if asked.
  if (role === 'admin') {
    const { error: upErr } = await admin.from('profiles').update({ role: 'admin' }).eq('id', data.user.id);
    if (upErr) return json({ id: data.user.id, warning: 'Llogaria u krijua, por roli admin nuk u vendos' }, 200);
  }
  return json({ id: data.user.id });
});
