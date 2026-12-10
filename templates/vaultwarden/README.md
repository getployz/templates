# Vaultwarden

Vaultwarden is a lightweight server for Bitwarden, the open-source password manager. The official Bitwarden apps, browser extensions and web vault work with it. This template runs it with PostgreSQL.

## What gets deployed

- **vaultwarden** (`vaultwarden/server:1.37.5`) exposed on port `80` with the `/alive` healthcheck.
- **vaultwarden-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for vault data, wired over private networking.
- **vaultwarden-data** persistent volume (1 GB) for attachments, Sends and the server's signing key, and **vaultwarden-postgres-data** for the database.

## Install

In the Ployz dashboard, choose **Create**, pick Vaultwarden from the templates, then **Stage template** and **Deploy**.

## First run

Open your Vaultwarden address from the service in the Ployz dashboard. It shows the Bitwarden web vault. Choose **Create account** and pick a strong master password: it encrypts your vault on your device, so nobody can reset it for you.

Then sign in from the Bitwarden apps and browser extensions: on the sign-in screen, choose **self-hosted** and enter your Vaultwarden address.

Vaultwarden keeps its own login instead of the Ployz login, because the Bitwarden apps sign in with each user's own account and master password.

## Signups and the admin page

Anyone who opens the address can create an account until you turn signups off. Once your family or team has signed up, set `SIGNUPS_ALLOWED` to `false` in the vaultwarden service's Variables and deploy. Vaultwarden sends no email until you set up SMTP, so to add someone later, invite them to your organization in the web vault and send them your address; they can then create an account with the invited email.

The admin page at `/admin` is off. To turn it on, add an `ADMIN_TOKEN` variable to the vaultwarden service, ticked **Sealed**, with a long random value you keep a copy of, then deploy.

## Install via CLI

```bash
ployz template install vaultwarden
ployz deploy
```
