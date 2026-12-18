# Pocket ID

[Pocket ID](https://pocket-id.org) is a simple OpenID Connect provider that signs people in with passkeys instead of passwords. Point your self-hosted apps' "Sign in with OIDC" setting at it, and you and your users sign in to all of them with one passkey.

## What gets deployed

- **pocket-id** (`pocketid/pocket-id:v3`), public on port `1411`, checked at `/healthz`. `APP_URL` is the service's https address, which passkeys are tied to. `ENCRYPTION_KEY`, which protects Pocket ID's signing keys, is generated at install and sealed. Uploads such as logos and profile pictures are kept in the database (`FILE_BACKEND=database`), so the service has no volume.
- **postgres** (`postgres()`), with its own volume, holding users, passkeys, OIDC clients and settings.

## First run

Open the pocket-id service's address. Pocket ID opens on **Set up Pocket ID**: the first person to fill it in becomes the admin, so do it right after the deploy. Add your passkey when asked, then add your apps as OIDC clients under **Administration**.

## Email

Pocket ID sends no email until you enter an SMTP server under its **Configuration** → **Email** in the app. Until then, login codes by email are off, and no codes are written to the logs.

## Links

- Docs: https://pocket-id.org/docs
- Source: https://github.com/pocket-id/pocket-id
