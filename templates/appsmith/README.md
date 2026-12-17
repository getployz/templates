# Appsmith

Appsmith is an open source low-code builder for internal tools: admin panels, dashboards and forms on your databases and APIs. This template runs the Community Edition with its data in MongoDB and its sessions and cache in Redis.

## What gets deployed

- **appsmith** (`appsmith/appsmith-ce:v2.8.1`), public on port `80` with Appsmith's `/api/v1/health` health check. The one image runs Appsmith's Java server, its real-time server and the editor.
- **mongodb** (`mongodb()`, a one-member replica set, which Appsmith requires): apps, pages, queries, datasources and users.
- **redis** (`redis()`): sessions and cache.
- **appsmith-stacks**, a 5 GB volume on the appsmith service: settings you change under **Admin settings**, repositories of apps connected to Git, logs, and the small embedded PostgreSQL that holds Appsmith's sample data.

The template generates `APPSMITH_ENCRYPTION_PASSWORD` and `APPSMITH_ENCRYPTION_SALT`, which encrypt the credentials of your datasources, and sets `APPSMITH_BASE_URL` to your address so invitation and password-reset links point at it.

## First sign-in

Open the address shown on the **appsmith** service in the Ployz dashboard. Appsmith opens on its welcome form, and the first account you create becomes the instance's admin. Open sign-up stays on until you turn off **Allow all users to signup** under **Admin settings** → **Authentication** → **Form login**.

## Connecting a Ployz database

A Ployz database's generated password is Sealed and never shown, and Appsmith needs it typed into the datasource form. Add the database with **Create** → **Database**, and before its first deploy replace `POSTGRES_PASSWORD` on its **Variables** with a Sealed, Exported value you choose. In Appsmith, use the database's private address (such as `postgres`) as the host.

## Email

Appsmith sends no email until you set up SMTP under **Admin settings** → **Email**. Until then, invitations and password-reset emails aren't sent. **Admin settings** → **Account recovery** generates a one-time link that lets an invited person, or one who forgot their password, set a password.

## Links

- [Appsmith docs](https://docs.appsmith.com)
- [Self-hosting with Docker](https://docs.appsmith.com/getting-started/setup/installation-guides/docker)
- [Source](https://github.com/appsmithorg/appsmith)
