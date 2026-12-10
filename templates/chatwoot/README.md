# Chatwoot

Chatwoot is an open-source customer support platform: a live-chat widget for your website and one shared inbox for website chat, email, WhatsApp, Facebook, Instagram, Telegram and SMS, with assignments, canned replies, a help center and reports. This template runs it with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **chatwoot** (`chatwoot/chatwoot`) on port `3000`, public, with the `/health` check. Each deploy first runs `rails db:chatwoot_prepare`, which creates or migrates the database, before the new version starts. It keeps no volume.
- **chatwoot-worker** (`chatwoot/chatwoot`) runs Sidekiq for background work such as sending replies to channels, email and webhooks. Its check is Sidekiq's own health server on port `7433`. It logs only errors (see [Email](#email)). It keeps no volume.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for conversations, contacts and settings. It includes the pgvector extension Chatwoot needs.
- **redis** (`redis:8`) for Sidekiq's queue and live updates in the dashboard.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `chatwoot` bucket for attachments and avatars. It's public because Chatwoot sends browsers and channels signed links straight to files; every request needs the store's keys or a signed link.

## Install

In the Ployz dashboard, choose **Create**, pick Chatwoot from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first deploy prepares the database before Chatwoot starts, which takes a minute or two.

## First sign-in

Open your Chatwoot address from the chatwoot service in the Ployz dashboard. Chatwoot opens on its setup form: enter your name, company name, work email and a password, then choose **Finish Setup**. That account is the super admin and owns the first account, so do this right after the deploy. Sign in with it, and Chatwoot asks once for your role, website, timezone, industry and company size. Sign-ups are off; invite agents from **Settings** → **Agents**.

Chatwoot keeps its own accounts, so there's no Ployz login in front of it. Your website's chat widget and Chatwoot's API use the same address.

## Email

The template doesn't set up email, so invites and password resets aren't sent. To send them, add `SMTP_ADDRESS`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD`, `SMTP_AUTHENTICATION=login`, `SMTP_ENABLE_STARTTLS_AUTO=true` and `MAILER_SENDER_EMAIL` on both the chatwoot and chatwoot-worker services, then deploy. Set it up before you invite agents: an invited agent sets their password from the email.

When a mail job fails, Sidekiq logs the whole job, password-reset and invite links included. So the chatwoot-worker service sets `LOG_LEVEL=error`, and failed mail leaves no link in its logs. Once mail is set up and sending, you can set it back to `info` for more detail.

## License

Chatwoot is open source under the [MIT license](https://github.com/chatwoot/chatwoot/blob/develop/LICENSE). A few enterprise features, such as Captain AI, SLA policies, custom roles, audit logs and SAML sign-in, need a paid self-hosted license from Chatwoot.

## Links

- [Chatwoot self-hosting docs](https://developers.chatwoot.com/self-hosted)
- [Chatwoot on GitHub](https://github.com/chatwoot/chatwoot)
