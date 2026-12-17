# Vikunja

Vikunja is an open-source to-do and project app. Tasks live in projects, and each project opens as a list, a Gantt chart, a table or a kanban board, with due dates, reminders, labels, assignees, comments, attachments, sharing, CalDAV and a REST API. This template self-hosts Vikunja on PostgreSQL, with Redis as its cache and attachments in S3.

## What gets deployed

- **vikunja** (`vikunja/vikunja:2`) on port `3456`, public, serving the web app and the API, with Vikunja's `/health` check, which passes once the database and Redis answer. It keeps nothing on disk.
- **postgres** (PostgreSQL) for projects, tasks, comments and users.
- **redis** (Redis) as Vikunja's shared cache.
- **s3** (SeaweedFS), private, with a `vikunja` bucket for attachments, avatars and project backgrounds. Vikunja serves the files itself, so the bucket needs no public address.

## First sign-in

Open your Vikunja address from the vikunja service in the Ployz dashboard and choose **Create account** under the sign-in form. Vikunja keeps its own accounts, so there's no Ployz login in front of it. Every account is equal: there's no admin to claim, and each one owns the projects it creates.

## Closing sign-up

Anyone with the address can make an account while sign-up is open. Once you and your team have accounts, set `VIKUNJA_SERVICE_ENABLEREGISTRATION` to `false` on the vikunja service and deploy. To add someone later, set it back to `true` for as long as they need to sign up. Projects stay private to their owner unless they share them.

## Email

The template doesn't set up email. Without it, Vikunja activates new accounts straight away and sends nothing: **Forgot your password?** reports a link was sent but none is, reminders show only in the app, and no reset link is written to the logs. To send mail, set the `VIKUNJA_MAILER_*` variables (the password as a Sealed variable) on the vikunja service and deploy; see [Vikunja's mailer options](https://vikunja.io/docs/config-options/#mailer).

## API

Create a token under **Settings** → **API Tokens** and send it as `Authorization: Bearer <token>` to `https://<your address>/api/v1/…`, for example `GET /api/v1/projects`. The API reference is at `https://<your address>/api/v1/docs`.

## Links

- [Vikunja documentation](https://vikunja.io/docs)
- [Vikunja on GitHub](https://github.com/go-vikunja/vikunja)
