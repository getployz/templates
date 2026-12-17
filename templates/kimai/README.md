# Kimai

Kimai is an open-source time tracker for freelancers and teams: customers, projects and activities, a timer and timesheets, rates and budgets, reports, exports and invoices made from tracked time. This template self-hosts Kimai on MySQL.

## What gets deployed

- **kimai** (`kimai/kimai2:2`, Kimai's official image on its 2.x line) on port `8001`, public. Every start upgrades the database and, on the first one, creates your admin account. Ployz checks Kimai's sign-in page with `curl`, keeping one cookie so the check doesn't add a session row every 10 seconds.
- **kimai-data**, a 1 GB volume at `/opt/kimai/var/data` for generated invoices and uploaded invoice templates. Sessions live in MySQL and the cache is rebuilt at start.
- **mysql** (MySQL) for customers, projects, timesheets, users and settings.

The template generates `APP_SECRET`; keep it. Kimai trusts `X-Forwarded-*` headers only from your Servers' private network (`10.210.0.0/16`, `fdcd::/16`), where HTTPS ends, so it builds https links and sees each visitor's own address. A cluster enrolled on another private network needs its range added to `TRUSTED_PROXIES` on the kimai service.

## Install

In the Ployz dashboard, choose **Create**, pick Kimai from the templates, and under **Customize** enter:

- **Admin email**: the email you sign in with.
- **Admin password**: at least 8 characters.

Then **Stage template** and **Deploy**.

## First sign-in

Open your Kimai address from the kimai service in the Ployz dashboard and sign in with the admin email (or the username `admin`) and the password you chose, then step through the welcome wizard. The install values are used only while there's no `admin` user, so change your email or password later in Kimai, under your name → **Edit** and **Password**.

Kimai keeps its own accounts, so there's no Ployz login in front of it. Sign-up is off; add people under **System** → **Users**.

## Email

The template doesn't set up email: Kimai's null mailer drops every message. Kimai switches password reset off while `TRUSTED_HOSTS` is unset, so **I forgot my password** shows an error; clear **Forgot password** under **System** → **Settings** → **Authentication** to hide the link, and reset passwords for people under **System** → **Users**. To send mail, set `MAILER_URL` (Sealed), `MAILER_FROM` and `TRUSTED_HOSTS` on the kimai service and deploy. Kimai then refuses every host name not in `TRUSTED_HOSTS`, so list `127.0.0.1` for Ployz's health check beside your domain: `127.0.0.1|kimai.example.com`.

## Links

- [Kimai documentation](https://www.kimai.org/documentation/)
- [Kimai Docker documentation](https://www.kimai.org/documentation/docker.html)
- [Kimai on GitHub](https://github.com/kimai/kimai)
