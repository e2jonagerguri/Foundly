# Email templates (Supabase Auth)

Built from the React Email files in `/emails` with `npm run emails:build`. Don't edit these HTML files by hand: change `/emails` and build again. Preview while editing: `npm run emails:dev` (http://localhost:3001).

Each file holds the Albanian and the English email. Supabase sends English when the account's `user_metadata.lang` is `"en"` (the app saves it at sign-up and whenever the language changes), Albanian otherwise.

## Where each file goes

Supabase Dashboard → Authentication → Emails → Templates. For each one: paste the subject from `subjects.md` into **Subject**, and the whole file into **Message body** (the `<>` Source view), then **Save**.

| File | Supabase template |
|---|---|
| confirmation.html | Confirm sign up |
| recovery.html | Reset password |
| email_change.html | Change email address |
| magic_link.html | Magic link |
| invite.html | Invite user |
| reauthentication.html | Reauthentication |
| password_changed.html | Security notifications → Password changed (turn it on) |
| email_changed.html | Security notifications → Email address changed (turn it on) |

The logo loads from `{{ .SiteURL }}/assets/email-logo.png`, so it follows the Site URL set in Authentication → URL Configuration (it will switch to gjejsendin.com when that becomes the Site URL).
