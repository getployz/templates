# Unleash

Unleash is a feature flag service: wrap new code in a flag, then decide who gets it, roll it out gradually or switch it off without a deploy. This template self-hosts the open-source edition on PostgreSQL.

## What gets deployed

- **unleash** (`unleashorg/unleash-server:8`) on port `4242`, public. Its health check is Unleash's `/health`. It keeps no files, so it has no volume.
- **postgres** (PostgreSQL) for flags, strategies, users, API tokens and metrics.

## Install inputs

- **Admin password** (Sealed): the password of the `admin` account, created on the first deploy. Change it in Unleash afterwards; editing the variable later does nothing.

## First sign-in

Open your Unleash address from the unleash service in the Ployz dashboard and sign in as `admin` with the password you chose. Unleash keeps its own accounts, and SDKs call the same address with API tokens, so there's no Ployz login in front of it.

## Connect an app

Create an API token under **Admin settings** → **API access** and give an [Unleash SDK](https://docs.getunleash.io/reference/sdks) your Unleash address plus `/api` with the token. Backend apps use a **Backend** token; browser and mobile apps use a **Frontend** token.

## Email

The template doesn't set up email, so Unleash sends no invites or password resets. It shows each invite and reset link in the app for you to pass on, and doesn't write them to its logs. To send mail, set `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD` (Sealed) and `EMAIL_SENDER` on the unleash service and deploy.

## Links

- [Unleash documentation](https://docs.getunleash.io)
- [Unleash on GitHub](https://github.com/Unleash/unleash)
- [Open-source and Enterprise compared](https://docs.getunleash.io/support/oss-comparison)
