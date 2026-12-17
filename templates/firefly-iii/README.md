# Firefly III

Firefly III is an open-source personal finance manager: accounts, transactions, budgets, bills and subscriptions, piggy banks, recurring transactions, rules and reports. This template self-hosts Firefly III on PostgreSQL.

## What gets deployed

- **firefly-iii** (`fireflyiii/core:version-6`, Firefly III's official image on its 6.x line) on port `8080`, public. Every start upgrades the database. Ployz checks Firefly III's own `/health`, which answers only once the database does. The service also runs `firefly-iii:cron` in the background, five minutes after each start and then every hour, so recurring transactions, auto-budgets and bill warnings happen without a separate cron job.
- **firefly-iii-upload**, a 2 GB volume at `/var/www/html/storage/upload` for transaction attachments.
- **postgres** (PostgreSQL) for everything else: accounts, transactions, users, settings, sign-in sessions and the API's signing keys, which Firefly III keeps encrypted in the database so API tokens survive a redeploy.

The template generates `APP_KEY`, which encrypts attachments and saved secrets; keep it. Firefly III trusts `X-Forwarded-*` headers only from your Servers' private network (`10.210.0.0/16`, `fdcd::/16`), where HTTPS ends. A cluster enrolled on another private network needs its range added to `TRUSTED_PROXIES` on the firefly-iii service.

## Install

In the Ployz dashboard, choose **Create**, pick Firefly III from the templates, and under **Customize** check the **Time zone** (`UTC` unless you change it, such as `Europe/Berlin`). It decides when each day starts for recurring transactions and reports. Then **Stage template** and **Deploy**.

## First sign-in

Open your Firefly III address from the firefly-iii service in the Ployz dashboard. A new install opens on **Register a new account**: the first account you register is the owner. Register right after the deploy, since anyone with the address could take that place first. Firefly III closes registration behind it (**Single user mode**, under **System settings** → **Firefly III configuration** in the profile menu).

Firefly III keeps its own accounts, and its API and phone apps use its own tokens, so there's no Ployz login in front of it.

## Email

The template doesn't set up email: `MAIL_MAILER` is `array`, which drops every message, so **Forgot your password?** sends nothing and no reset link is written to the logs. To send mail, set `MAIL_MAILER` to `smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (Sealed), `MAIL_ENCRYPTION`, `MAIL_FROM` and `SITE_OWNER` on the firefly-iii service and deploy.

## Links

- [Firefly III documentation](https://docs.firefly-iii.org)
- [Firefly III on GitHub](https://github.com/firefly-iii/firefly-iii)
- [Firefly III Data Importer](https://docs.firefly-iii.org/how-to/data-importer/installation/docker/)
