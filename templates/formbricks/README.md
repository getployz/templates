# Formbricks

Formbricks is an open-source survey and experience management platform: link surveys, website and in-app surveys, NPS and feedback forms, built in a visual editor, with every response kept on your server. This template self-hosts Formbricks 6.3 with the services its own Docker Compose file runs.

## What gets deployed

- **formbricks** (`ghcr.io/formbricks/formbricks:6.3`), public on port `3000`, with Formbricks' `/health/ready` check. A pre-deploy step runs Formbricks' database migrations and prepares SpiceDB's permission schema before each new version starts. `BETTER_AUTH_SECRET`, `ENCRYPTION_KEY` and `CRON_SECRET` are generated at install and sealed.
- **postgres**: PostgreSQL from the shared `postgres()` block, on the VectorChord build, which carries the pgvector extension Formbricks' migrations create. It holds three databases: `formbricks` for the app, `hub` for Hub's feedback records, and `spicedb` for permissions.
- **redis**: Valkey-compatible Redis from the shared `redis()` block, for caching, rate limits and background jobs.
- **s3**: SeaweedFS from the shared `seaweedfs()` block, with a `formbricks` bucket for uploaded files. It has its own public address, because respondents' browsers upload files straight to it with a signed link. Nothing in it is readable without one.
- **spicedb** (`authzed/spicedb`): Formbricks 6's permission service, private, with a generated pre-shared key. Its pre-deploy step migrates its datastore.
- **hub** (`ghcr.io/formbricks/hub:0.15`): Formbricks Hub, which stores responses as feedback records, private on port `8080`. Its pre-deploy step runs Hub's migrations.
- **hub-worker**: Hub's background worker on the same image, for Hub webhooks and enrichments.
- **cube** (`ghcr.io/formbricks/cube`): the Cube analytics API behind dashboards, private on port `4000`. It reads Hub's feedback records with Formbricks' own model, from the `cube-config` config.

AuthZed and Formbricks' Cube build publish only full version tags, so the template pins the ones Formbricks 6.3's Compose file uses.

## First run

Open the formbricks service's address once the deploy finishes. Formbricks opens on its setup page: create the first account, which becomes the owner of your organization, then name the organization and your first workspace. Do it right after the deploy, since until then anyone with the address can. Formbricks keeps its own accounts, so there's no Ployz login in front of it, and respondents answer surveys without one.

## Email

The template doesn't set up email, so sign-up skips email verification and **Forgot password** is off (`EMAIL_VERIFICATION_DISABLED` and `PASSWORD_RESET_DISABLED` are `1`). To send invitations and notifications, set `MAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and a Sealed `SMTP_PASSWORD` on the formbricks service and deploy.

## Links

- [Formbricks self-hosting docs](https://formbricks.com/docs/self-hosting/overview)
- [Configuration reference](https://formbricks.com/docs/self-hosting/configuration/environment-variables)
- [Formbricks on GitHub](https://github.com/formbricks/formbricks)
