# Twenty

Twenty is an open-source CRM: companies, people and opportunities in fast table and kanban views, custom objects and fields you add in the browser, notes, tasks, files, workflows and a REST and GraphQL API. This template runs the Twenty server and its background worker with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **twenty** (`twentycrm/twenty`) on port `3000`, public, with the `/healthz` health check. It serves the web app and API and upgrades the database when you deploy a new version.
- **worker** (`twentycrm/twenty`) runs background jobs from the Redis queue: workflows, email and calendar sync, imports, webhooks and scheduled tasks. Its health check asks Redis whether its queue worker is connected.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for records, settings and users.
- **redis** (`redis:8`) for Twenty's cache and job queue.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `twenty` bucket for attachments and avatars.

Neither twenty nor worker keeps a volume, so both can move between servers. The template generates `APP_SECRET` and `ENCRYPTION_KEY` at install; keep them, because Twenty encrypts stored secrets such as connected-account tokens with them.

## Install

In the Ployz dashboard, choose **Create**, pick Twenty from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first start sets up the database and takes a couple of minutes.

## First sign-in

Open your Twenty address from the twenty service in the Ployz dashboard and choose **Continue with Email**. Enter your email and a password, name your workspace and fill in your profile, then skip **Invite your team** or add teammates. Do this right after the deploy, because the first person to sign up creates the workspace and becomes its admin. Anyone else who signs up is turned away; invite people with the link under **Settings → Members → Invite**, or approve your email domain there.

Twenty keeps its own accounts, so there's no Ployz login in front of it. Its API takes API keys you create under **Settings → Developers**.

## Email

The template doesn't set up email, so invite and password reset emails aren't sent. To send them, add `EMAIL_DRIVER=SMTP`, `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, a Sealed `EMAIL_SMTP_PASSWORD`, `EMAIL_FROM_ADDRESS` and `EMAIL_FROM_NAME` to both the twenty and worker services, then deploy.

Without SMTP, Twenty writes each email, password reset links included, to its log. The template sets `LOG_LEVELS=error,warn` so those links never reach your logs; once email works you can set `LOG_LEVELS=log,error,warn` on both services for fuller logs.

## Links

- [Twenty documentation](https://docs.twenty.com)
- [Self-hosting Twenty](https://docs.twenty.com/developers/self-hosting/docker-compose)
- [Twenty on GitHub](https://github.com/twentyhq/twenty)
