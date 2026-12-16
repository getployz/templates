# Outline

Outline is a source-available team wiki and knowledge base, a self-hosted alternative to Notion and Confluence. Documents live in collections, nest inside each other and are edited by several people at once, with search, comments, history and public sharing. This template runs Outline on PostgreSQL, Redis and S3 storage.

## What gets deployed

- **outline** (`outlinewiki/outline:1.13`) on port `3000`, public, with Outline's own `/_health` check. It serves the app, the API and real-time editing, runs Outline's background jobs, and upgrades the database each time it starts.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for workspaces, users, collections, documents and their history.
- **redis** (`redis:8.2`) for Outline's job queue, cache and the real-time editing it shares between processes.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with an `attachments` bucket for images, files and imports. It has a public address because browsers upload attachments straight to it with a short-lived signed form, and load them through signed links.

The outline service keeps no volume, so it can move between servers. The template generates `SECRET_KEY`, which encrypts saved secrets such as integration tokens, and `UTILS_SECRET`; keep both.

## Install

In the Ployz dashboard, choose **Create**, pick Outline from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Outline usually needs a sign-in provider such as Google, Slack or OpenID Connect before anyone can use it. This template sets none up, so Outline opens on its own **Create workspace** form instead: enter a workspace name, your name and your email, and Outline creates the workspace with you as its admin and signs you in. Do this right after the deploy, because whoever finishes the form first becomes the admin.

Then add a passkey under **Settings** → **Passkeys**, so you can sign in again with **Continue with Passkey** from another browser or after your session ends. Outline keeps its own accounts, so there's no Ployz login in front of it.

To let your team sign in with Google, Microsoft, Slack, or an identity provider such as the Keycloak or authentik templates, add that provider's variables from Outline's [hosting docs](https://docs.getoutline.com/s/hosting) to the outline service and deploy.

## Email and your team

The template doesn't set up email, so Outline sends no invites or notifications and doesn't log them. Invited teammates sign in by email or through a sign-in provider, so set one of them up before you invite anyone. For email, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM_EMAIL` to the outline service (plus `SMTP_SECURE=false` for a server on port 587 that uses STARTTLS), deploy, and check that **Email** is on under **Settings** → **Authentication**.

## License

Outline is under the Business Source License 1.1: you can run it for your own team at no cost, but not offer it to others as a hosted document service. Each release becomes Apache 2.0 four years after it ships.

## Links

- [Outline hosting documentation](https://docs.getoutline.com/s/hosting)
- [Outline on GitHub](https://github.com/outline/outline)
