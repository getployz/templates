# ToolJet

ToolJet is a low-code builder for internal tools: admin panels, dashboards and forms on your databases and APIs, with its own built-in database. This template runs the **Community Edition** with PostgreSQL, PostgREST and Redis.

## What gets deployed

- **tooljet** (`tooljet/tooljet-ce`, an LTS release) on port `3000`, public, with ToolJet's `/api/health` check. On each start it creates its databases if they're missing and runs its migrations; the first start takes about two minutes. It keeps nothing on disk. ToolJet publishes this image for x86 (amd64) only, so it needs an x86 Server with at least 4 GB of memory, not an Arm one.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) holding ToolJet's own data in `tooljet`, ToolJet Database's tables in `tooljet_db`, and the sample database ToolJet's sample data source reads.
- **postgrest** (`postgrest/postgrest:v12.2.12`), private, serving ToolJet Database to the ToolJet server, which signs each request with PostgREST's generated JWT secret.
- **redis** (`redis:8.2`) for ToolJet's cache and job queues.

The template generates `LOCKBOX_MASTER_KEY`, which encrypts saved data source credentials, `SECRET_KEY_BASE` and `MFA_MASTER_SECRET`, and sets `TOOLJET_HOST` to your address.

## Install

In the Ployz dashboard, choose **Create**, pick ToolJet from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your ToolJet address from the tooljet service in the Ployz dashboard. ToolJet opens on **Set up your admin account**; the first person to fill it in becomes the admin, so do it right after the deploy. After that, sign-up is closed and people join by invitation from **Workspace settings** → **Users**. ToolJet keeps its own accounts, so there's no Ployz login in front of it.

## Email

The template doesn't set up email. Without SMTP, ToolJet sends no invitations or password-reset emails and doesn't write them to its log. Share invitations with **Copy link** next to the invited user. The Community Edition has no email settings page; it reads SMTP from the tooljet service's variables `SMTP_DOMAIN`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` (Sealed) and `DEFAULT_FROM_EMAIL`.

## Updates

ToolJet publishes only full release tags, so the image is pinned to one LTS release. To update, set the tooljet service's image to a newer `-lts` tag of `tooljet/tooljet-ce` and deploy; ToolJet migrates the database when it starts.

## Links

- [ToolJet Docker docs](https://docs.tooljet.com/docs/setup/docker)
- [Environment variables](https://docs.tooljet.com/docs/setup/env-vars)
- [ToolJet on GitHub](https://github.com/ToolJet/ToolJet)
