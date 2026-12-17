# Budibase

Budibase is an open-source low-code builder for internal tools. You design screens from tables, forms and charts, bind them to Budibase's built-in database or to PostgreSQL, MySQL, REST APIs and more, add automations, and publish apps your team signs in to.

## What gets deployed

This is Budibase's own split deployment, the one its Docker Compose file runs, with SeaweedFS in place of MinIO.

- **budibase** (`budibase/proxy`) on port `10000`, public. Budibase's nginx routes the builder and apps to the app server, `/api/global` and `/api/system` to the worker, and files to the S3 store. Ployz checks its `/health`.
- **apps** (`budibase/apps`) on `4002`, the app server: the builder, published apps, datasources and automations. Checked at `/health`.
- **worker** (`budibase/worker`) on `4003`: users, sign-in, settings and email. Checked at `/health`.
- **couchdb** (`budibase/database`), Budibase's CouchDB build with its SQL search service, for users, apps and built-in tables, on a 10 GB volume. Checked at `/_up`.
- **redis** (`redis:8.2`) for sessions, locks and job queues.
- **s3** (SeaweedFS) for uploads and published app files. It has no address of its own; browsers reach files through the budibase proxy, with signed links.

The apps, worker and budibase services keep nothing on disk. The template generates the CouchDB password, the S3 keys and Budibase's `JWT_SECRET`, `API_ENCRYPTION_KEY` and `INTERNAL_API_KEY`.

## Install

In the Ployz dashboard, choose **Create**, pick Budibase from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your Budibase address from the budibase service in the Ployz dashboard. Budibase opens on **Create an admin user**: enter your email and a password of at least 12 characters. The first person to open the address becomes the admin, so do it right after the deploy.

Budibase keeps its own accounts, so there's no Ployz login in front of it. Your team signs in to the apps you publish, and public apps and webhooks open for people without an account.

## Email

The template doesn't set up email. Until you add an SMTP server under **Settings** → **Email**, Budibase sends no invitations or password-reset emails. Invites still work: pick **Generate passwords for each user** under **Invite users**, and Budibase shows a password for each new user.

## Not included

Budibase's AI agents and AI columns need its LiteLLM proxy, which upstream runs as an extra service with its own PostgreSQL. This template leaves it out.

## Links

- [Budibase self-hosting docs](https://docs.budibase.com/docs/docker-compose)
- [Budibase on GitHub](https://github.com/Budibase/budibase)
