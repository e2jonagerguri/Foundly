# Email subjects for Supabase

Paste each subject into the Subject field of its template.

## Confirm sign up (confirmation.html)

```
{{ if eq .Data.lang "en" }}Confirm your email{{ else }}Konfirmo email-in tënd{{ end }}
```

## Reset password (recovery.html)

```
{{ if eq .Data.lang "en" }}Reset your password{{ else }}Ndrysho fjalëkalimin{{ end }}
```

## Change email address (email_change.html)

```
{{ if eq .Data.lang "en" }}Confirm your new email{{ else }}Konfirmo email-in e ri{{ end }}
```

## Magic link (magic_link.html)

```
{{ if eq .Data.lang "en" }}Your sign-in link{{ else }}Lidhja për të hyrë{{ end }}
```

## Invite user (invite.html)

```
{{ if eq .Data.lang "en" }}You're invited to Foundly{{ else }}Je ftuar në GjejSendin{{ end }}
```

## Reauthentication (reauthentication.html)

```
{{ if eq .Data.lang "en" }}Your verification code{{ else }}Kodi yt i verifikimit{{ end }}
```

## Security → Password changed (password_changed.html)

```
{{ if eq .Data.lang "en" }}Your password was changed{{ else }}Fjalëkalimi u ndryshua{{ end }}
```

## Security → Email address changed (email_changed.html)

```
{{ if eq .Data.lang "en" }}Your account email was changed{{ else }}Email-i i llogarisë u ndryshua{{ end }}
```
