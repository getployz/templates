# Infisical

Infisical is an open-source secrets manager, a self-hosted alternative to Doppler, HashiCorp Vault and AWS Secrets Manager. It keeps your API keys, database passwords and environment variables in one place, per project and environment, with version history and access control. Developers pull secrets with the Infisical CLI, and apps, CI pipelines and Kubernetes read them with machine identities and SDKs. This template runs Infisical the way its Docker Compose guide does, with PostgreSQL and Redis, behind your Server's HTTPS.

## What gets deployed

- **infisical** (`infisical/infisical`) on port `8080`, public, with Infisical's own `/api/status` health check. It runs its database migrations each time it starts and keeps nothing on disk, so it can move between Servers.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for your projects, users and encrypted secrets.
- **redis** (`redis:8.2`) for Infisical's cache and background jobs.

`SITE_URL` follows the infisical service's public address.

## Keep your encryption key

The template generates `ENCRYPTION_KEY` and `AUTH_SECRET` at install and keeps them Sealed on the infisical service. Infisical encrypts every secret you store with `ENCRYPTION_KEY`. **If that key is lost or changed, every stored secret becomes unreadable, and a database backup alone can't bring them back.** `AUTH_SECRET` only signs sign-in tokens; changing it signs everyone out but loses no data.

- Deploys and updates never change either value; Ployz generates them once per install.
- Don't delete or edit `ENCRYPTION_KEY`. Infisical won't start with a different key unless you rotate it properly.
- Don't remove the infisical service to reinstall it: a new install generates a new key, and your old database can't be read with it.
- Keep Ployz backups of the postgres volume, so you can restore your secrets on this install.
- The dashboard can't show a Sealed value. To hold your own copy of the key, rotate it once: in **Server Console** → **Encryption**, choose **Generate New Key** and store the key Infisical shows, then set it as `ENCRYPTION_KEY` on the infisical service and deploy, as [Infisical's key rotation guide](https://infisical.com/docs/self-hosting/guides/rotating-the-encryption-key) describes. Once the new key shows as **Active**, take a fresh backup of the postgres volume and keep it with that key: backups from before the rotation still need the old one.

## Install

In the Ployz dashboard, choose **Create**, pick Infisical from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first start creates the database tables and takes a minute or two.

## First sign-in

Open your Infisical address from the infisical service in the dashboard. Infisical opens on **Create your Super Admin account**: the first account created there becomes the instance admin, so do it right after the deploy. Then name your organization. Setup asks **Who can create accounts?**; keep **Invite-only**, so only people you invite can join, then **Finish setup**. To change it later, choose **Server Console** at the top of Infisical, then **General** → **Allow User Signups**.

Infisical keeps its own accounts, and its CLI, SDKs and integrations must reach the API at your public address, so there's no Ployz login in front of it. Turn on two-factor login with an authenticator app under **Personal Settings** → **Authentication**.

## Reading secrets

- **CLI:** `infisical login --domain https://<your Infisical address>`, then `infisical init` in your project folder and `infisical run -- <your command>`.
- **CI and apps:** create a machine identity under **Access Control** → **Machine Identities** → **Create**; it comes with **Universal Auth**, where you copy the client ID and choose **Add Client Secret**. Add it to your project under the project's **Access Control** → **Machine Identities**, then in CI set `INFISICAL_API_URL=https://<your Infisical address>/api`, get a token with `infisical login --method=universal-auth --client-id=<id> --client-secret=<secret> --plain --silent`, and run `infisical run --token <token> --projectId <project id> --env dev -- <your command>`. SDKs take the same address, client ID and secret.

## Email

The template doesn't set up email. Invites still work: Infisical shows each invite link for you to send yourself. Password reset emails aren't sent. To send mail, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, a Sealed `SMTP_PASSWORD` and `SMTP_FROM_ADDRESS` to the infisical service, then deploy.

Without SMTP, Infisical writes each email it would have sent, password reset tokens and sign-up codes included, to its logs at info level. The template sets `PINO_LOG_LEVEL=warn`, so those never reach the logs and errors still do. Once SMTP is set up, you can set it to `info`.

## Updates

Infisical publishes only full version tags and `latest`, so the template pins a release. To update, set the infisical service's **Container image** to a newer `infisical/infisical:vX.Y.Z` tag and deploy; Infisical migrates its database when it starts. Read the release notes first and keep a backup of the postgres volume.

## Links

- [Infisical self-hosting docs](https://infisical.com/docs/self-hosting/overview)
- [Infisical Docker Compose guide](https://infisical.com/docs/self-hosting/deployment-options/docker-compose)
- [Infisical CLI](https://infisical.com/docs/cli/overview)
- [Infisical on GitHub](https://github.com/Infisical/infisical)
