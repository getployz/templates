# Weblate

[Weblate](https://weblate.org) is a libre, web-based translation platform tied to version control. It reads the translation files in your Git repository, lets translators work on them in the browser with translation memory, machine translation and quality checks, and commits their work back. This template self-hosts it on PostgreSQL and Redis.

## What gets deployed

- **weblate** (`weblate/weblate`) on port `8080`, public, with Weblate's `/healthz/` check. One container runs the web app and its Celery background workers, which size themselves to the memory they see. It keeps repository checkouts, uploaded files and SSH keys on the `data` volume at `/app/data`, and migrates its database on every start. `WEBLATE_SECRET_KEY` is generated at install, `WEBLATE_SITE_DOMAIN` follows the service's public domain, and Weblate trusts Ployz's proxy for https and each visitor's address.
- **postgres** (PostgreSQL) with the `weblate` database, for projects, strings, translations, users and history.
- **redis** (Redis), for the cache and the queue the background workers read.

## First sign-in

You choose the admin email and password when you install. Open your Weblate address from the weblate service in the Ployz dashboard, choose **Sign in**, and sign in as `admin` (or with that email) and the password. Weblate keeps its own accounts, so there's no Ployz login in front of it: Git hooks, the API and widgets need to reach it directly.

Weblate sets the `admin` password from the `WEBLATE_ADMIN_PASSWORD` variable on every start. To change it, change that variable in the dashboard and deploy, or delete the variable to manage the password in Weblate from then on.

Sign-up is closed (`WEBLATE_REGISTRATION_OPEN` = `0`), so only people you add under **Administration** → **Users** can join. Set it to `1` to let anyone sign up.

## Email

Weblate emails invitations, sign-up confirmations, password resets and notifications. The template sets no mail server, so until you add one, Weblate drops these messages with an error in its logs and in **Administration** → **Performance report**; it never writes the links themselves to the logs. To turn email on, add `WEBLATE_EMAIL_HOST`, `WEBLATE_EMAIL_PORT`, `WEBLATE_EMAIL_HOST_USER` and `WEBLATE_EMAIL_HOST_PASSWORD` (Sealed) to the weblate service and deploy. Mail goes out from the admin email you chose; set `WEBLATE_SERVER_EMAIL` and `WEBLATE_DEFAULT_FROM_EMAIL` to use another address.

## Links

- [Weblate documentation](https://docs.weblate.org)
- [Docker configuration reference](https://docs.weblate.org/en/latest/admin/install/docker.html)
- [Weblate on GitHub](https://github.com/WeblateOrg/weblate)
