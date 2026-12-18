# Tolgee

[Tolgee](https://tolgee.io) is a localization platform for web and mobile apps. It keeps your app's translation keys with their text in every language, screenshots and history, gives translators an editor with translation memory and machine translation, and lets you translate inside your running app with its SDKs. This template self-hosts it on PostgreSQL, Redis and S3 storage.

## What gets deployed

- **tolgee** (`tolgee/tolgee`) on port `8080`, public, with Tolgee's `/actuator/health` check. It migrates its database on every start and keeps nothing on disk: the image's built-in PostgreSQL is turned off, and `TOLGEE_AUTHENTICATION_JWT_SECRET` is generated at install so sign-ins survive deploys. `TOLGEE_FRONT_END_URL` follows the service's public domain, and telemetry is off.
- **postgres** (PostgreSQL) with the `tolgee` database, for projects, keys, translations, users and history.
- **redis** (Redis), for Tolgee's cache, rate limits and the live updates the editor shows.
- **s3** (RustFS), private, with a `tolgee` bucket for screenshots, uploaded images and avatars. Tolgee serves the files itself, so the bucket needs no public address.

## First sign-in

You choose the admin email and password when you install. Open your Tolgee address from the tolgee service in the Ployz dashboard and sign in with them; Tolgee starts you with a demo project. Tolgee keeps its own accounts, so there's no Ployz login in front of it: its SDKs, CLI and API reach it with API keys.

Sign-up is closed. Invite people from a project's **Members** → **Invite user**, as a link to send yourself or, once email is set up, by email. The official image is free for up to 10 user accounts, every enabled account counted; more need a paid license key. If you change the admin password in Tolgee, it stays changed: Tolgee sets it from `TOLGEE_AUTHENTICATION_INITIAL_PASSWORD` only until it has been changed in the app.

## Email

Tolgee emails invitations, password resets and notifications. The template sets no mail server, so until you add one, **Forgot your password?** shows an error and sends nothing; Tolgee logs only that SMTP isn't set up, never a reset link. To turn email on, add `TOLGEE_SMTP_HOST`, `TOLGEE_SMTP_PORT`, `TOLGEE_SMTP_USERNAME`, `TOLGEE_SMTP_PASSWORD` (Sealed), `TOLGEE_SMTP_AUTH` = `true` and `TOLGEE_SMTP_FROM` to the tolgee service and deploy.

## License

Tolgee's platform is Apache 2.0. Enterprise features such as tasks, granular permissions, glossaries, branching, webhooks and SSO ship in the same image under Tolgee's own license and stay off without a paid license key. The official image is free, also for commercial use, for up to 10 user accounts.

## Links

- [Tolgee documentation](https://docs.tolgee.io)
- [Self-hosting configuration reference](https://docs.tolgee.io/platform/self_hosting/configuration)
- [Tolgee on GitHub](https://github.com/tolgee/tolgee-platform)
