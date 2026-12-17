# Teable

Teable is a no-code database with a spreadsheet interface, an open-source Airtable alternative built on PostgreSQL. You build bases of tables with typed fields, look at them as grids, kanbans, galleries, calendars and forms, edit them with your team in real time, and reach every table through a REST API. This template runs **Teable Community**, the AGPL edition, with attachments in S3 storage.

## What gets deployed

- **teable** (`ghcr.io/teableio/teable-community`, a dated release build) on port `3000`, public, with Teable's own `/health` check, which also checks the database. Its pre-deploy step runs Teable's database migrations before each new version starts. It keeps nothing on disk.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for spaces, bases, tables, records and users.
- **redis** (`redis:8.2`) for Teable's cache, job queues and real-time collaboration.
- **s3** (SeaweedFS) for attachments and thumbnails, in the `teable-private` bucket, and public images such as avatars, in `teable-public`. It has a public address because browsers upload to it and open files from it through signed links.

## Install

In the Ployz dashboard, choose **Create**, pick Teable from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your Teable address from the teable service in the Ployz dashboard; it opens on the sign-up page. The first account becomes Teable's instance admin, so sign up right after the deploy. Teable doesn't ask you to confirm the email. Then create a space and a project, add fields and rows, and upload a file to an attachment field.

Teable keeps its own accounts, so there's no Ployz login in front of it: shared views and forms open for people without an account, and scripts call the API with personal access tokens. Turn off **Allow creating new accounts** under **System Admin** → **Instance settings** once your team has joined.

## Email

The template doesn't set up email. Until you add an SMTP server under **System Admin** → **Instance settings** → **Email config**, Teable sends no invitations or password-reset emails. The teable service runs with `LOG_LEVEL=warn`, because at the info level Teable logs each unsent email, reset links included.

## Updates

Teable has no version line to follow, only dated release builds, so the image is pinned to one. To update, set the teable service's image to a newer `release.` tag of `ghcr.io/teableio/teable-community` and deploy; the pre-deploy step migrates the database first.

## Links

- [Teable self-hosting docs](https://help.teable.ai/en/deploy/docker-compose)
- [Environment variables](https://help.teable.ai/en/deploy/env)
- [Teable on GitHub](https://github.com/teableio/teable)
