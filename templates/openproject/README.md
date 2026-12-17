# OpenProject

OpenProject is open-source project management: work packages with Gantt charts, Scrum and Kanban boards, a team planner, time and cost tracking, a wiki, meetings and documents. This template runs OpenProject Community 18 as a web service and a background worker on PostgreSQL, with attachments in an S3 store.

## What gets deployed

- **openproject** (`openproject/openproject:18-slim`) exposed on port `8080`, with its own sign-in. Before it starts, each deploy runs OpenProject's seeder, which migrates and seeds the database.
- **worker** on the same image, running OpenProject's background jobs (emails, notifications, exports, scheduled jobs).
- **hocuspocus** (`openproject/hocuspocus:18`) exposed on port `1234`, the WebSocket server that keeps documents in sync while several people edit them. It accepts only tokens OpenProject signed with their shared generated secret.
- **postgres** (PostgreSQL 18) with the `openproject` database.
- **memcached** as OpenProject's cache.
- **s3** (SeaweedFS) with the `openproject` bucket for attachments, on a public address because OpenProject sends browsers to signed download links.

The openproject and worker services keep nothing on disk.

## First sign-in

Open the address on the openproject service once the deploy finishes; the first deploy sets up the database, which takes a few minutes. Sign in as `admin` with the password `admin`. OpenProject makes you choose a new password straight away. Until someone does, anyone with the address could, so do it right after the first deploy.

OpenProject keeps its own accounts, roles and API keys, so there's no Ployz login in front of it.

## Email

The template doesn't set up email, so OpenProject sends none. Add your SMTP server under **Administration** → **Emails and notifications** → **Email notifications** and send a test email.

## Links

- [OpenProject documentation](https://www.openproject.org/docs/)
- [OpenProject source](https://github.com/opf/openproject)
