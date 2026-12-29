# Foundly

Lost & found app for Kosovo – one codebase for the **website**, **Android** and **iPhone** (Expo + React Native), with **Supabase** for accounts, database and photos.

## What works today

- Login / sign-up (Albanian UI)
- Home feed with search, city filter and Lost / Found tabs
- Post an item as the **owner** ("E kam humbur") or the **finder** ("E kam gjetur"): where the item is now, a verification question for the owner, hide personal details
- Item details, share, report a post, owner can mark an item as returned
- Profile with your posts and their status (pending / active / rejected / returned)
- **Admin panel** (`/admin`, best on a computer): stats, approve / reject new posts, handle reports, block / unblock users

Chat ("Mesazhet") and photo upload are next – the database tables for chat already exist.

## Roles

| Role | How you get it | Can do |
|---|---|---|
| `user` | Anyone who signs up | Post, search, report, manage own posts |
| `admin` | Set manually in Supabase (SQL below) | Everything above + approve/reject, reports, block users |

These rules are enforced **in the database** (Row Level Security + triggers), not only in the app – so nobody can make themselves admin or approve their own post, even with a modified app.

## Demo mode

Without Supabase keys the app runs with sample data in memory. Any email logs you in; an email containing `admin` opens the admin panel.

## Setup

```bash
npm install
cp .env.example .env      # then paste your Supabase URL and anon key
npx expo start            # press w for web, or scan the QR code with Expo Go
```

### Supabase (one time)

1. Create a project at supabase.com (region: EU Central / Frankfurt).
2. SQL Editor → paste and run `supabase/migrations/20261210000000_init.sql`.
3. Project Settings → API → copy **Project URL** and **anon public key** into `.env`.
4. Sign up in the app with your own email, then make yourself admin in the SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR@EMAIL.COM');
```

## Put the website online (Vercel)

1. vercel.com → Add New → Project → import this GitHub repo.
2. Environment Variables: add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (the publishable key).
3. Deploy. Build settings come from `vercel.json`.
4. In Supabase → Authentication → URL Configuration, set **Site URL** to your Vercel address.

## Useful commands

```bash
npm run typecheck              # TypeScript
npx eslint src                 # lint
npx expo export --platform web # build the website into dist/ (deploy to Vercel/Netlify)
```

## Project layout

```
src/app/            screens (Expo Router – every file is a page)
  (tabs)/           home, post, messages, profile
  item/[id].tsx     item details
  admin/            admin panel (dashboard, reports, users)
src/components/     buttons, cards, form fields…
src/lib/            Supabase client, data functions, auth, demo data
src/theme.ts        colors and sizes (same as the Figma file)
supabase/migrations database schema + security rules
```

Design: Figma file "Foundly – App Designs".

## License

© 2026 Erjona Gerguri. **All rights reserved.** This code is public to view only: copying, changing, publishing or running it (as a website, app or service) is not allowed without written permission. See [LICENSE](LICENSE).
