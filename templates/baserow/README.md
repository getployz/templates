# Baserow

Baserow is an open source no-code database, a self-hosted alternative to Airtable. You build databases of tables with typed fields, work on them as grids, galleries and forms in real time, and build applications, dashboards and automations on top. Every table gets a REST API. This template runs Baserow on PostgreSQL, Redis and S3 storage.

## What gets deployed

- **baserow** (`baserow/baserow:3.0.1`, the all-in-one image) on port `80`, public, checked with Baserow's own backend health check. It serves the web app, the API and real-time updates, runs Baserow's background workers, and upgrades the database each time it starts.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for workspaces, databases, tables, rows and users.
- **redis** (`redis:8.2`) for Baserow's job queue, cache and real-time updates.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `baserow` bucket for uploaded files, thumbnails and exports. It has a public address because Baserow links browsers straight to each file. Anyone with a file's link can read it, as in a standard Baserow install, but nobody can list the bucket without the store's generated keys.

The baserow service keeps no volume, so it can move between servers. The template generates `SECRET_KEY`, `BASEROW_JWT_SIGNING_KEY` and `BASEROW_ENCRYPTION_KEY`; keep all three.

## Install

In the Ployz dashboard, choose **Create**, pick Baserow from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first start sets up the database and takes a few minutes.

## First sign-in

Open the baserow service's address, which opens on **Create account**. The first account becomes Baserow's admin, so create yours right after the deploy. Sign-ups stay open after that: turn off **Allow creating new accounts** under your name → **Admin tools** → **Settings** if you don't want anyone with the address to sign up, and invite your team to your workspace instead. Baserow keeps its own accounts, so there's no Ployz login in front of it.

## Email

The template points Baserow's mail at an address with no mail server, so invitations, notifications and password-reset emails fail instead of being written to the logs, where Baserow puts them when it has no mail settings. To send email, set `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, a Sealed `EMAIL_SMTP_PASSWORD`, `FROM_EMAIL`, and `EMAIL_SMTP_USE_TLS=true` (or `EMAIL_SMTP_USE_SSL=true` on port 465) on the baserow service and deploy.

## License

Baserow's core is open source under the MIT license. Premium and Enterprise features need a paid license from Baserow.

## Links

- [Baserow installation documentation](https://baserow.io/docs/installation/install-with-docker)
- [Baserow configuration reference](https://baserow.io/docs/installation/configuration)
- [Baserow on GitHub](https://github.com/baserow/baserow)
