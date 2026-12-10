# Directus

Directus is a headless CMS and no-code data studio: you model collections in the browser, your team edits content with roles and permissions, and sites and apps read it through instant REST and GraphQL APIs. This template runs it with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **directus** (`directus/directus`) on port `8055`, public, with the `/server/ping` health check. It keeps no volume, so it can move between servers.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for collections, items, users and settings.
- **redis** (`redis:8`) for Directus's data cache and rate limiter.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `directus` bucket for uploaded files and installed extensions.

## Install

In the Ployz dashboard, choose **Create**, pick Directus from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your Directus address from the directus service in the Ployz dashboard. Directus opens on its setup form: enter your name, email and a password, accept the license, then pick **I'm using Core plan** or paste a license key and choose **Launch Directus**. Do this right after the deploy, because whoever finishes the form first becomes the admin. Invite everyone else from **User Directory**.

Directus keeps its own accounts, so there's no Ployz login in front of it. Sites and apps call its API with their own tokens, and collections you open to the public are readable without signing in.

## License

Directus is source-available under the [Monospace Sustainable Core License](https://directus.io/license). Without a license key it runs the free Core tier: 3 user seats, 25 collections and 5 Flows. Organizations under $5M in annual revenue and 50 employees can get a free key with no limits through the [Open Innovation Grant](https://directus.com/oig).

## Email

The template doesn't set up email, so password resets and invites aren't sent. To send them, add `EMAIL_TRANSPORT=smtp`, `EMAIL_FROM`, `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER` and a Sealed `EMAIL_SMTP_PASSWORD` on the directus service, then deploy.

## Links

- [Directus documentation](https://directus.io/docs)
- [Directus on GitHub](https://github.com/directus/directus)
