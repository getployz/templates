# Healthchecks

Healthchecks monitors cron jobs, backups and other scheduled tasks. Each job pings its own URL when it runs, and Healthchecks alerts you when a ping is late or a job reports a failure. This template runs the official image with PostgreSQL, signs you in with your Ployz account, and leaves the ping URLs, the API and badges open to your jobs.

## What gets deployed

- **healthchecks** (`healthchecks/healthchecks:v5.1`) on port `8000` with your domain and https, checked on `/health`. One container runs the web app, the alert sender and the monthly reports, as upstream's image does. It has no volume, and it migrates its database on every start.
- **postgres** (`postgres()`): accounts, projects, checks, the ping log and integrations, on the `healthchecks-postgres-data` volume.

`SECRET_KEY` and the database password are generated at install, and `SITE_ROOT` follows the service's public address.

## Login

The public address has the Ployz login on it. Choose **Continue with Ployz**, and Healthchecks signs you in by your Ployz email through its `REMOTE_USER_HEADER` setting, making your account and a first project on the first visit. Its own password login and sign-up are off. Each member of your Ployz organization gets their own Healthchecks account; share a project under its **Settings** → **Team Access**.

These paths stay open without a login, because jobs and tools call them:

- `/ping/*`: pings from your jobs.
- `/api/*`: the management API, which needs a project's API key.
- `/badge/*` and `/b/*`: status badges.

Ployz removes the user header from visitors, but Healthchecks also trusts it from your servers' private network, so any service on your servers could reach its private address and send it. Run only services you trust there.

## Email

No mail server is set up, so Healthchecks sends no email. Your first project starts with an email integration to your address, which shows **Ready to deliver** but fails, and Healthchecks stops at a failing integration, so the integrations after it send nothing either. Remove it under **Integrations** and use another integration for alerts (Slack, ntfy, Microsoft Teams, Mattermost, webhooks and more; Discord, Telegram and Pushover need their own app keys on the service first). Also turn off monthly reports under **Account Settings** → **Email Reports**: Healthchecks runs its report sender in the same container, and when a report can't be sent the container exits and Ployz restarts it, on the 1st of each month. To send mail, add `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, a Sealed `EMAIL_HOST_PASSWORD` and `DEFAULT_FROM_EMAIL` to the healthchecks service and deploy. See [Healthchecks' configuration docs](https://healthchecks.io/docs/self_hosted_configuration/).

## Links

- [Healthchecks on GitHub](https://github.com/healthchecks/healthchecks)
- [Self-hosting docs](https://healthchecks.io/docs/self_hosted/)
- [Configuration reference](https://healthchecks.io/docs/self_hosted_configuration/)
