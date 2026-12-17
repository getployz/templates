# Lightdash

Lightdash is open-source BI built on dbt: it turns your dbt models into tables anyone can explore, and uses the dimensions and metrics in your dbt YAML for charts, dashboards and scheduled deliveries. This template runs Lightdash with its scheduler worker, PostgreSQL, an S3 store and a headless Chromium.

## What gets deployed

- **lightdash** (`lightdash/lightdash`): the web app on port `8080`, with Lightdash's own sign-in. It migrates its database on start.
- **lightdash-scheduler**: Lightdash's background worker. It compiles your dbt project, and runs scheduled deliveries, alerts and exports.
- **lightdash-browser** (`ghcr.io/browserless/chromium`): a private headless Chromium that renders charts and dashboards as images for deliveries and exports.
- **lightdash-postgres** with its volume: accounts, projects, charts and dashboards.
- **lightdash-s3** with its volume: a private S3 store for query results and exported files. Lightdash streams downloads to people itself.

## Server

Lightdash publishes its image for x86 (amd64) only, so deploy it on an x86 Server, not an Arm one.

## First run

Open the address on the lightdash service. Lightdash opens on its sign-up form, and the first account becomes the organization's admin, so create it right away. Then connect your project: your warehouse's connection details, and your dbt project's repository with an access token that can read it. Once Lightdash compiles the project, your dbt models appear under **New** → **Chart**.

Lightdash keeps its own accounts instead of the Ployz login. After the first account, people join only through an invite from **Settings** → **Users & groups**.

## Email

The template doesn't set up email, so Lightdash sends none: a password reset sends no link, and invites give you a link to share yourself. To send email, add `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, a Sealed `EMAIL_SMTP_PASSWORD`, `EMAIL_SMTP_SENDER_EMAIL` and `EMAIL_SMTP_SENDER_NAME` on both the lightdash and lightdash-scheduler services, plus `EMAIL_SMTP_SECURE=false` for a STARTTLS server on port 587.

## Links

- [Lightdash](https://www.lightdash.com)
- [Self-hosting docs](https://docs.lightdash.com/self-host/self-host-lightdash)
- [Source](https://github.com/lightdash/lightdash)
